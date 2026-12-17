insert into public.asrar_subscription_plans
  (id,title,description,price,duration_days,is_active,sort_order)
values
  ('a1111111-1111-4111-8111-111111111111','یک‌ماهه','اشتراک یک‌ماهه؛ دسترسی به محاسبه‌ها',220000,30,true,1),
  ('a2222222-2222-4222-8222-222222222222','سه‌ماهه','اشتراک سه‌ماهه؛ دسترسی به محاسبه‌ها',620000,90,true,2),
  ('a3333333-3333-4333-8333-333333333333','شش‌ماهه','اشتراک شش‌ماهه؛ دسترسی به محاسبه‌ها',1200000,180,true,3),
  ('a4444444-4444-4444-8444-444444444444','یک‌ساله','اشتراک یک‌ساله؛ دسترسی به محاسبه‌ها',1800000,365,true,4)
on conflict (id) do update set
  title=excluded.title,
  description=excluded.description,
  price=excluded.price,
  duration_days=excluded.duration_days,
  is_active=true,
  sort_order=excluded.sort_order,
  updated_at=now();

create or replace function public.asrar_set_subscription_receipt(
  p_request_id uuid,
  p_payment_reference text,
  p_receipt_path text
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_uid uuid := auth.uid();
  v_count integer;
begin
  if v_uid is null or p_request_id is null or p_receipt_path is null then
    return false;
  end if;
  if p_receipt_path !~ (
    '^' || v_uid::text || '/' || p_request_id::text ||
    '/[A-Za-z0-9][A-Za-z0-9._-]{0,180}$'
  ) then
    return false;
  end if;
  update public.asrar_subscription_requests
     set payment_reference = left(coalesce(p_payment_reference,''),200),
         receipt_url = p_receipt_path,
         updated_at = now()
   where id = p_request_id
     and user_id = v_uid
     and status = 'pending'
     and coalesce(receipt_url,'') = '';
  get diagnostics v_count = row_count;
  return v_count = 1;
end;
$function$;

revoke all on function public.asrar_set_subscription_receipt(uuid,text,text) from public, anon;
grant execute on function public.asrar_set_subscription_receipt(uuid,text,text) to authenticated;

create or replace function public.asrar_review_subscription(
  p_request_id uuid,
  p_decision text,
  p_admin_note text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_req public.asrar_subscription_requests%rowtype;
  v_days integer;
  v_base timestamptz;
  v_start timestamptz;
  v_expiry timestamptz;
  v_note text := left(coalesce(p_admin_note,''),1000);
begin
  if auth.uid() is null
     or (auth.jwt() -> 'app_metadata' ->> 'role') is distinct from 'admin' then
    return jsonb_build_object('ok',false,'error','forbidden');
  end if;
  if p_decision not in ('approved','rejected') then
    return jsonb_build_object('ok',false,'error','decision');
  end if;
  select * into v_req
    from public.asrar_subscription_requests
   where id = p_request_id
   for update;
  if not found or v_req.status <> 'pending' then
    return jsonb_build_object('ok',false,'error','state');
  end if;
  if p_decision = 'rejected' then
    update public.asrar_subscription_requests
       set status='rejected', admin_note=v_note, updated_at=now()
     where id=v_req.id;
    return jsonb_build_object('ok',true,'status','rejected');
  end if;
  if coalesce(v_req.receipt_url,'') = '' then
    return jsonb_build_object('ok',false,'error','receipt');
  end if;
  select p.duration_days into v_days
    from public.asrar_subscription_plans p
   where p.id=v_req.plan_id;
  if v_days is null or v_days <= 0 then
    return jsonb_build_object('ok',false,'error','plan');
  end if;
  perform pg_advisory_xact_lock(hashtextextended(v_req.user_id::text,0));
  select max(s.expires_at) into v_base
    from public.asrar_user_subscriptions s
   where s.user_id=v_req.user_id
     and s.status='active'
     and s.expires_at > now();
  v_start := coalesce(v_base,now());
  v_expiry := v_start + make_interval(days => v_days);
  insert into public.asrar_user_subscriptions
    (user_id,request_id,plan_title,starts_at,expires_at,status)
  values
    (v_req.user_id,v_req.id,v_req.plan_title,v_start,v_expiry,'active');
  update public.asrar_subscription_requests
     set status='approved', admin_note=v_note, updated_at=now()
   where id=v_req.id;
  return jsonb_build_object(
    'ok',true,
    'status','approved',
    'starts_at',v_start,
    'expires_at',v_expiry
  );
end;
$function$;

revoke all on function public.asrar_review_subscription(uuid,text,text) from public, anon;
grant execute on function public.asrar_review_subscription(uuid,text,text) to authenticated;

drop policy if exists asrar_receipts_subscription_owner_delete_unattached on storage.objects;
create policy asrar_receipts_subscription_owner_delete_unattached
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'asrar-receipts'
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and exists (
    select 1
      from public.asrar_subscription_requests r
     where r.id::text = (storage.foldername(name))[2]
       and r.user_id = (select auth.uid())
       and coalesce(r.receipt_url,'') = ''
  )
);

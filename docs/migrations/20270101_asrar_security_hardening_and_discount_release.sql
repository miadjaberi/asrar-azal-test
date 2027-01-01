-- Asrar Azal test — security hardening and discount usage release
-- Project ref: pgpjlqpelxbunmxodgdj
-- Apply only after reviewing docs/rollback/SUPABASE_PRE_HARDENING_20270101.sql.
-- This migration does not read or modify user rows except for adding a nullable-safe
-- one-time release flag (default false). Aggregate pre-check: 0 discounted orders.

-- A0. Prevent future public-schema objects from inheriting anonymous grants.
-- PUBLIC function EXECUTE is global in PostgreSQL, so this one default is revoked globally
-- for objects created by postgres; Storage-owned objects are not changed.
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE ALL ON TABLES FROM anon;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE ALL ON SEQUENCES FROM anon;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE EXECUTE ON FUNCTIONS FROM anon;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres
  REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;

-- A. Restrict anon table grants to read-only access on tables with explicit public SELECT policies.
REVOKE ALL PRIVILEGES ON TABLE
 public.asrar_coin_ledger,
 public.asrar_coin_packages,
 public.asrar_coin_purchase_requests,
 public.asrar_coin_wallets,
 public.asrar_discount_codes,
 public.asrar_modal_costs,
 public.asrar_orders,
 public.asrar_payment_settings,
 public.asrar_products,
 public.asrar_subscription_plans,
 public.asrar_subscription_requests,
 public.asrar_support_messages,
 public.asrar_support_threads,
 public.asrar_user_subscriptions,
 public.site_content
FROM anon;

-- The OTP table is server-only; its identity sequence must not be callable by anon either.
REVOKE ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public FROM anon;

GRANT SELECT ON TABLE
 public.asrar_coin_packages,
 public.asrar_modal_costs,
 public.asrar_payment_settings,
 public.asrar_products,
 public.asrar_subscription_plans,
 public.site_content
TO anon;

-- B. Remove API EXECUTE from unused legacy coin RPCs; retain owner/service_role access.
REVOKE ALL ON FUNCTION public.asrar_admin_adjust_coins(uuid,bigint,text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.asrar_admin_review_coin_purchase(uuid,text,text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.asrar_create_coin_purchase_request(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.asrar_set_coin_purchase_receipt(uuid,text,text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.asrar_spend_coins(text,uuid) FROM PUBLIC, anon, authenticated;

-- Trigger-only functions are not client RPC endpoints.
REVOKE ALL ON FUNCTION public.asrar_guard_customer_order_update() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.asrar_set_subscription_snapshot() FROM PUBLIC, anon, authenticated;

-- C. A subscription receipt path is accepted only if the exact private Storage object exists.
CREATE OR REPLACE FUNCTION public.asrar_set_subscription_receipt(p_request_id uuid, p_payment_reference text, p_receipt_path text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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

  if not exists (
    select 1 from storage.objects o
    where o.bucket_id = 'asrar-receipts'
      and o.name = p_receipt_path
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

-- D. Re-check the exact object and owner/request path at approval time.
-- Also reject NULL decisions explicitly (NULL must never fall through to approval).
CREATE OR REPLACE FUNCTION public.asrar_review_subscription(p_request_id uuid, p_decision text, p_admin_note text DEFAULT ''::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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

  if p_decision is null or p_decision not in ('approved','rejected') then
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

  if not exists (
    select 1 from storage.objects o
     where o.bucket_id = 'asrar-receipts'
       and o.name = v_req.receipt_url
       and split_part(o.name,'/',1) = v_req.user_id::text
       and split_part(o.name,'/',2) = v_req.id::text
  ) then
    return jsonb_build_object('ok',false,'error','receipt_file');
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

-- E. Make role assignment reject a NULL role explicitly before touching auth.users.
CREATE OR REPLACE FUNCTION public.asrar_admin_set_user_role(p_user_id uuid, p_role text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
begin
  if auth.uid() is null or (auth.jwt() -> 'app_metadata' ->> 'role') IS DISTINCT FROM 'admin' then
    raise exception 'admin_required' using errcode = '42501';
  end if;
  if p_user_id is null or p_role is null or p_role not in ('user','admin') then
    raise exception 'invalid_role_assignment' using errcode = '22023';
  end if;
  if p_user_id = auth.uid() then
    raise exception 'self_role_change_not_allowed' using errcode = '42501';
  end if;

  update auth.users
  set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || jsonb_build_object('role',p_role)
  where id = p_user_id;
  if not found then
    raise exception 'user_not_found' using errcode = 'P0002';
  end if;

  update public.profiles
  set role = p_role, updated_at = now()
  where id = p_user_id;

  return jsonb_build_object('ok',true,'user_id',p_user_id,'role',p_role,'requires_relogin',true);
end;
$function$;

-- F. Release a discount-code use exactly once when an order first becomes terminal.
ALTER TABLE public.asrar_orders
  ADD COLUMN IF NOT EXISTS discount_use_released boolean NOT NULL DEFAULT false;

CREATE OR REPLACE FUNCTION public.asrar_release_discount_use()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
begin
  if new.status in ('rejected','cancelled')
     and old.status not in ('rejected','cancelled')
     and not old.discount_use_released
     and nullif(btrim(old.discount_code),'') is not null then
    update public.asrar_discount_codes
       set used_count = greatest(used_count - 1, 0)
     where upper(code) = upper(btrim(old.discount_code));

    update public.asrar_orders
       set discount_use_released = true
     where id = old.id
       and discount_use_released = false;
  end if;
  return new;
end;
$function$;

REVOKE ALL ON FUNCTION public.asrar_release_discount_use() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS asrar_release_discount_use_after_order_update ON public.asrar_orders;
CREATE TRIGGER asrar_release_discount_use_after_order_update
AFTER UPDATE OF status ON public.asrar_orders
FOR EACH ROW
EXECUTE FUNCTION public.asrar_release_discount_use();

COMMENT ON COLUMN public.asrar_orders.discount_use_released IS
  'True after this order has released its discount-code usage once due to rejection or cancellation.';

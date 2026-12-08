create or replace function public.asrar_set_coin_purchase_receipt(
  p_request_id uuid,
  p_payment_reference text,
  p_receipt_path text
)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $function$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'authentication_required' using errcode = '28000';
  end if;

  if p_receipt_path is null
     or p_receipt_path not like v_uid::text || '/' || p_request_id::text || '/%' then
    raise exception 'invalid_receipt_path' using errcode = '22023';
  end if;

  if not exists (
    select 1 from storage.objects o
    where o.bucket_id = 'asrar-receipts'
      and o.name = p_receipt_path
  ) then
    raise exception 'receipt_file_not_found' using errcode = 'P0002';
  end if;

  update public.asrar_coin_purchase_requests
  set payment_reference = left(coalesce(p_payment_reference, ''), 200),
      receipt_path = p_receipt_path,
      updated_at = now()
  where id = p_request_id
    and user_id = v_uid
    and status = 'pending'
    and coalesce(receipt_path, '') = '';

  return found;
end;
$function$;

create or replace function public.asrar_admin_review_coin_purchase(
  p_request_id uuid,
  p_decision text,
  p_note text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $function$
declare
  v_req public.asrar_coin_purchase_requests%rowtype;
  v_balance bigint;
  v_credit bigint;
  v_admin uuid := auth.uid();
begin
  if v_admin is null or (auth.jwt() -> 'app_metadata' ->> 'role') <> 'admin' then
    raise exception 'admin_required' using errcode = '42501';
  end if;
  if p_decision not in ('approved','rejected') then
    raise exception 'invalid_decision' using errcode = '22023';
  end if;

  select * into v_req
  from public.asrar_coin_purchase_requests
  where id = p_request_id
  for update;

  if not found then
    raise exception 'purchase_request_not_found' using errcode = 'P0002';
  end if;
  if v_req.status <> 'pending' then
    raise exception 'purchase_request_already_reviewed' using errcode = '55000';
  end if;

  if p_decision = 'approved' then
    if nullif(btrim(v_req.receipt_path), '') is null
       or split_part(v_req.receipt_path, '/', 1) <> v_req.user_id::text
       or split_part(v_req.receipt_path, '/', 2) <> v_req.id::text
       or not exists (
         select 1 from storage.objects o
         where o.bucket_id = 'asrar-receipts'
           and o.name = v_req.receipt_path
       ) then
      raise exception 'valid_receipt_required_before_approval' using errcode = '23514';
    end if;

    insert into public.asrar_coin_wallets(user_id)
    values (v_req.user_id)
    on conflict (user_id) do nothing;

    select balance into v_balance
    from public.asrar_coin_wallets
    where user_id = v_req.user_id
    for update;

    v_credit := v_req.coins + v_req.bonus_coins;

    update public.asrar_coin_wallets
    set balance = balance + v_credit, updated_at = now()
    where user_id = v_req.user_id
    returning balance into v_balance;

    insert into public.asrar_coin_ledger(
      user_id, amount, balance_after, entry_type, reference_type,
      reference_id, idempotency_key, description, created_by
    ) values (
      v_req.user_id, v_credit, v_balance, 'purchase', 'coin_purchase',
      v_req.id, 'coin-request:' || v_req.id::text,
      'خرید بسته سکه: ' || v_req.package_title, v_admin
    );
  end if;

  update public.asrar_coin_purchase_requests
  set status = p_decision,
      admin_note = left(coalesce(p_note, ''), 1000),
      reviewed_by = v_admin,
      reviewed_at = now(),
      updated_at = now()
  where id = v_req.id;

  return jsonb_build_object(
    'ok', true,
    'status', p_decision,
    'credited', case when p_decision = 'approved' then v_req.coins + v_req.bonus_coins else 0 end,
    'balance', case when p_decision = 'approved' then v_balance else null end
  );
end;
$function$;

create or replace function public.asrar_guard_customer_order_update()
returns trigger
language plpgsql
set search_path = public
as $function$
begin
  if (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin' then
    if new.status = 'approved' and old.status is distinct from 'approved' then
      if nullif(btrim(new.receipt_url), '') is null
         or split_part(new.receipt_url, '/', 1) <> old.user_id::text
         or split_part(new.receipt_url, '/', 2) <> old.id::text
         or not exists (
           select 1 from storage.objects o
           where o.bucket_id = 'asrar-receipts'
             and o.name = new.receipt_url
         ) then
        raise exception 'valid_payment_receipt_required_before_order_approval';
      end if;
    end if;

    if old.stock_reserved and old.status not in ('rejected','cancelled') and new.status in ('rejected','cancelled') then
      new.stock_reserved := false;
    end if;
    new.updated_at := now();
    return new;
  end if;

  if new.id is distinct from old.id
     or new.order_number is distinct from old.order_number
     or new.user_id is distinct from old.user_id
     or new.product_id is distinct from old.product_id
     or new.product_title is distinct from old.product_title
     or new.unit_price is distinct from old.unit_price
     or new.quantity is distinct from old.quantity
     or new.stock_reserved is distinct from old.stock_reserved
     or new.total_amount is distinct from old.total_amount
     or new.discount_code is distinct from old.discount_code
     or new.discount_amount is distinct from old.discount_amount
     or new.customer_name is distinct from old.customer_name
     or new.customer_phone is distinct from old.customer_phone
     or new.shipping_address is distinct from old.shipping_address
     or new.notes is distinct from old.notes
     or new.status is distinct from old.status
     or new.payment_method is distinct from old.payment_method
     or new.admin_note is distinct from old.admin_note
     or new.created_at is distinct from old.created_at
     or new.payment_status not in ('unpaid','pending') then
    raise exception 'Customers may only attach a payment receipt to their own order';
  end if;

  if new.receipt_url is distinct from old.receipt_url then
    if nullif(btrim(old.receipt_url), '') is not null
       or nullif(btrim(new.receipt_url), '') is null
       or split_part(new.receipt_url, '/', 1) <> old.user_id::text
       or split_part(new.receipt_url, '/', 2) <> old.id::text
       or not exists (
         select 1 from storage.objects o
         where o.bucket_id = 'asrar-receipts'
           and o.name = new.receipt_url
       ) then
      raise exception 'valid_payment_receipt_required';
    end if;
  end if;

  new.updated_at := now();
  return new;
end;
$function$;

drop policy if exists asrar_receipts_owner_delete_unattached on storage.objects;
create policy asrar_receipts_owner_delete_unattached
on storage.objects
for delete to authenticated
using (
  bucket_id = 'asrar-receipts'
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and (
    exists (
      select 1 from public.asrar_coin_purchase_requests r
      where r.id::text = (storage.foldername(name))[2]
        and r.user_id = (select auth.uid())
        and coalesce(r.receipt_path, '') = ''
    )
    or exists (
      select 1 from public.asrar_orders o
      where o.id::text = (storage.foldername(name))[2]
        and o.user_id = (select auth.uid())
        and coalesce(o.receipt_url, '') = ''
    )
  )
);
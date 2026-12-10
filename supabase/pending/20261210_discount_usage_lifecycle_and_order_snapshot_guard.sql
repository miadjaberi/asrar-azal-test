-- PENDING DATABASE CHANGE — DO NOT APPLY TO THE CURRENT SHARED PROJECT.
-- The current Asrar-e Azal test site and production site both use Supabase project
-- pgpjlqpelxbunmxodgdj. Applying this file now would change production behavior.
-- Move this file into supabase/migrations only after a separate test Supabase
-- project has been provisioned and the test site is confirmed to use that project.

begin;

-- Normalize discount codes so the order snapshot lookup is unambiguous and
-- case-insensitive. Stop rather than silently merging any pre-existing duplicates.
do $$
begin
  if exists (
    select 1
    from public.asrar_discount_codes
    group by upper(btrim(code))
    having count(*) > 1
  ) then
    raise exception 'Duplicate discount codes exist after case normalization; reconcile them before applying this migration.';
  end if;
end
$$;

update public.asrar_discount_codes
set code = upper(btrim(code))
where code is distinct from upper(btrim(code));

create unique index if not exists asrar_discount_codes_code_upper_key
  on public.asrar_discount_codes (upper(code));

create or replace function public.asrar_normalize_discount_code()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $function$
begin
  new.code := upper(btrim(coalesce(new.code, '')));
  if new.code = '' then
    raise exception 'discount_code_required';
  end if;
  return new;
end;
$function$;

drop trigger if exists asrar_normalize_discount_code_before_write
  on public.asrar_discount_codes;

create trigger asrar_normalize_discount_code_before_write
before insert or update of code
on public.asrar_discount_codes
for each row
execute function public.asrar_normalize_discount_code();

-- Keep the exact normalized code in the order snapshot. The discount row is
-- locked before used_count is incremented, preserving the existing max_uses
-- concurrency protection.
create or replace function public.asrar_set_order_snapshot()
returns trigger
language plpgsql
security definer
set search_path = public
as $function$
declare
  p public.asrar_products%rowtype;
  d public.asrar_discount_codes%rowtype;
  base_amount numeric(14,2);
begin
  select * into p
  from public.asrar_products
  where id = new.product_id and is_active = true;

  if not found then
    raise exception 'محصول در دسترس نیست';
  end if;

  if p.stock < new.quantity then
    raise exception 'موجودی محصول کافی نیست';
  end if;

  new.product_title := p.title;
  new.status := 'new';
  new.payment_status := 'unpaid';
  new.stock_reserved := true;
  new.admin_note := '';
  new.receipt_url := '';
  new.payment_method := '';
  new.created_at := now();
  new.discount_code := upper(btrim(coalesce(new.discount_code, '')));
  new.unit_price := case
    when p.sale_price is not null and p.sale_price > 0 then p.sale_price
    else p.price
  end;

  base_amount := new.unit_price * new.quantity;
  new.discount_amount := 0;

  if nullif(trim(new.discount_code), '') is not null then
    select * into d
    from public.asrar_discount_codes
    where upper(code) = upper(trim(new.discount_code))
      and is_active = true
      and (starts_at is null or starts_at <= now())
      and (expires_at is null or expires_at > now())
      and (max_uses is null or used_count < max_uses)
    for update;

    if not found then
      raise exception 'کد تخفیف نامعتبر یا منقضی شده است';
    end if;

    if d.discount_type = 'percent' then
      new.discount_amount := least(
        base_amount,
        round(base_amount * d.discount_value / 100, 2)
      );
    else
      new.discount_amount := least(base_amount, d.discount_value);
    end if;

    update public.asrar_discount_codes
    set used_count = used_count + 1
    where id = d.id;
  end if;

  new.total_amount := greatest(0, base_amount - new.discount_amount);
  new.updated_at := now();
  return new;
end;
$function$;

-- Stock restoration and discount-use release are part of the same transaction.
-- The status-transition guard makes the decrement happen once only; repeated
-- edits to an already rejected/cancelled order do not decrement again.
create or replace function public.asrar_restore_product_stock()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $function$
begin
  if old.stock_reserved and not new.stock_reserved then
    update public.asrar_products
    set stock = stock + old.quantity,
        updated_at = now()
    where id = old.product_id;
  end if;

  if old.status not in ('rejected', 'cancelled', 'completed')
     and new.status in ('rejected', 'cancelled')
     and nullif(btrim(old.discount_code), '') is not null then
    update public.asrar_discount_codes
    set used_count = greatest(used_count - 1, 0)
    where code = upper(btrim(old.discount_code));
  end if;

  return new;
end;
$function$;

-- Protect the immutable order snapshot from admin-side edits. Admins may update
-- workflow status, payment status, and admin_note; product/price/discount/
-- customer/shipping/receipt snapshots cannot be rewritten.
create or replace function public.asrar_guard_customer_order_update()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $function$
begin
  if (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin' then
    if new.id is distinct from old.id
       or new.order_number is distinct from old.order_number
       or new.user_id is distinct from old.user_id
       or new.product_id is distinct from old.product_id
       or new.product_title is distinct from old.product_title
       or new.unit_price is distinct from old.unit_price
       or new.quantity is distinct from old.quantity
       or new.total_amount is distinct from old.total_amount
       or new.discount_code is distinct from old.discount_code
       or new.discount_amount is distinct from old.discount_amount
       or new.customer_name is distinct from old.customer_name
       or new.customer_phone is distinct from old.customer_phone
       or new.shipping_address is distinct from old.shipping_address
       or new.notes is distinct from old.notes
       or new.payment_method is distinct from old.payment_method
       or new.receipt_url is distinct from old.receipt_url
       or new.created_at is distinct from old.created_at then
      raise exception 'order_snapshot_fields_are_immutable';
    end if;

    if new.payment_status not in ('unpaid', 'pending', 'paid', 'rejected') then
      raise exception 'invalid_order_payment_status';
    end if;

    if old.status = 'completed' and new.status is distinct from 'completed' then
      raise exception 'completed_order_cannot_be_reopened_or_cancelled';
    end if;

    if old.status in ('rejected', 'cancelled')
       and new.status not in ('rejected', 'cancelled') then
      raise exception 'terminal_order_cannot_be_reopened';
    end if;

    if new.stock_reserved is distinct from old.stock_reserved
       and not (
         old.stock_reserved
         and old.status not in ('rejected', 'cancelled')
         and new.status in ('rejected', 'cancelled')
         and new.stock_reserved = false
       ) then
      raise exception 'order_stock_reservation_is_managed_by_status';
    end if;

    if new.status = 'approved' and old.status is distinct from 'approved' then
      if nullif(btrim(new.receipt_url), '') is null
         or split_part(new.receipt_url, '/', 1) <> old.user_id::text
         or split_part(new.receipt_url, '/', 2) <> old.id::text
         or not exists (
           select 1
           from storage.objects o
           where o.bucket_id = 'asrar-receipts'
             and o.name = new.receipt_url
         ) then
        raise exception 'valid_payment_receipt_required_before_order_approval';
      end if;
    end if;

    if old.stock_reserved
       and old.status not in ('rejected', 'cancelled')
       and new.status in ('rejected', 'cancelled') then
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
     or new.payment_status not in ('unpaid', 'pending') then
    raise exception 'Customers may only attach a payment receipt to their own order';
  end if;

  if new.receipt_url is distinct from old.receipt_url then
    if nullif(btrim(old.receipt_url), '') is not null
       or nullif(btrim(new.receipt_url), '') is null
       or split_part(new.receipt_url, '/', 1) <> old.user_id::text
       or split_part(new.receipt_url, '/', 2) <> old.id::text
       or not exists (
         select 1
         from storage.objects o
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

commit;

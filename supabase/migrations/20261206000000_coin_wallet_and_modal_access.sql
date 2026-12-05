-- Asrar Azal: coin wallet, immutable ledger, coin packages and secure modal charging.
-- Existing subscription tables are intentionally retained for historical safety but are no longer used.

create table if not exists public.asrar_coin_wallets (
  user_id uuid primary key references auth.users(id) on delete cascade,
  balance bigint not null default 0 check (balance >= 0),
  updated_at timestamptz not null default now()
);

create table if not exists public.asrar_coin_ledger (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  amount bigint not null check (amount <> 0),
  balance_after bigint not null check (balance_after >= 0),
  entry_type text not null check (entry_type in ('purchase','spend','refund','admin_adjustment','bonus')),
  reference_type text not null default '',
  reference_id uuid,
  idempotency_key text unique,
  description text not null default '',
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.asrar_coin_packages (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  coins bigint not null check (coins > 0),
  bonus_coins bigint not null default 0 check (bonus_coins >= 0),
  price numeric(14,2) not null check (price >= 0),
  currency text not null default 'IRT',
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.asrar_coin_purchase_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  package_id uuid not null references public.asrar_coin_packages(id) on delete restrict,
  package_title text not null,
  coins bigint not null check (coins > 0),
  bonus_coins bigint not null default 0 check (bonus_coins >= 0),
  amount numeric(14,2) not null check (amount >= 0),
  currency text not null default 'IRT',
  payment_reference text not null default '',
  receipt_path text not null default '',
  status text not null default 'pending' check (status in ('pending','approved','rejected','cancelled')),
  admin_note text not null default '',
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.asrar_modal_costs (
  modal_key text primary key,
  title text not null default '',
  coin_cost bigint not null default 0 check (coin_cost >= 0),
  is_active boolean not null default true,
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);

create index if not exists asrar_coin_ledger_user_created_idx
  on public.asrar_coin_ledger(user_id, created_at desc);
create index if not exists asrar_coin_requests_status_created_idx
  on public.asrar_coin_purchase_requests(status, created_at desc);
create index if not exists asrar_coin_requests_user_created_idx
  on public.asrar_coin_purchase_requests(user_id, created_at desc);

alter table public.asrar_coin_wallets enable row level security;
alter table public.asrar_coin_ledger enable row level security;
alter table public.asrar_coin_packages enable row level security;
alter table public.asrar_coin_purchase_requests enable row level security;
alter table public.asrar_modal_costs enable row level security;

drop policy if exists asrar_wallet_read_self_admin on public.asrar_coin_wallets;
create policy asrar_wallet_read_self_admin on public.asrar_coin_wallets
  for select to authenticated
  using (user_id = auth.uid() or (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists asrar_ledger_read_self_admin on public.asrar_coin_ledger;
create policy asrar_ledger_read_self_admin on public.asrar_coin_ledger
  for select to authenticated
  using (user_id = auth.uid() or (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists asrar_coin_packages_public_read on public.asrar_coin_packages;
create policy asrar_coin_packages_public_read on public.asrar_coin_packages
  for select to anon, authenticated
  using (is_active = true or (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists asrar_coin_packages_admin_write on public.asrar_coin_packages;
create policy asrar_coin_packages_admin_write on public.asrar_coin_packages
  for all to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists asrar_coin_requests_read_self_admin on public.asrar_coin_purchase_requests;
create policy asrar_coin_requests_read_self_admin on public.asrar_coin_purchase_requests
  for select to authenticated
  using (user_id = auth.uid() or (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists asrar_modal_costs_public_read on public.asrar_modal_costs;
create policy asrar_modal_costs_public_read on public.asrar_modal_costs
  for select to anon, authenticated
  using (is_active = true or (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists asrar_modal_costs_admin_write on public.asrar_modal_costs;
create policy asrar_modal_costs_admin_write on public.asrar_modal_costs
  for all to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

grant select on public.asrar_coin_wallets to authenticated;
grant select on public.asrar_coin_ledger to authenticated;
grant select on public.asrar_coin_packages to anon, authenticated;
grant select on public.asrar_coin_purchase_requests to authenticated;
grant select on public.asrar_modal_costs to anon, authenticated;
grant insert, update, delete on public.asrar_coin_packages to authenticated;
grant insert, update, delete on public.asrar_modal_costs to authenticated;

create or replace function public.asrar_ensure_coin_wallet()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  insert into public.asrar_coin_wallets(user_id) values (new.id)
  on conflict (user_id) do nothing;
  return new;
end;
$$;

revoke all on function public.asrar_ensure_coin_wallet() from public, anon, authenticated;
drop trigger if exists trg_asrar_ensure_coin_wallet on public.profiles;
create trigger trg_asrar_ensure_coin_wallet
  after insert on public.profiles
  for each row execute function public.asrar_ensure_coin_wallet();

insert into public.asrar_coin_wallets(user_id)
select id from public.profiles
on conflict (user_id) do nothing;

create or replace function public.asrar_spend_coins(
  p_modal_key text,
  p_request_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_cost bigint;
  v_balance bigint;
  v_request uuid := coalesce(p_request_id, gen_random_uuid());
  v_key text;
  v_existing bigint;
begin
  if v_uid is null then
    raise exception 'authentication_required' using errcode = '28000';
  end if;

  insert into public.asrar_coin_wallets(user_id) values (v_uid)
  on conflict (user_id) do nothing;

  select balance into v_balance
  from public.asrar_coin_wallets where user_id = v_uid for update;

  if (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin' then
    return jsonb_build_object('ok', true, 'charged', 0, 'balance', v_balance, 'admin_bypass', true);
  end if;

  select coin_cost into v_cost
  from public.asrar_modal_costs
  where modal_key = p_modal_key and is_active = true;

  if not found then
    raise exception 'modal_not_available' using errcode = 'P0002';
  end if;

  v_key := 'modal:' || v_uid::text || ':' || v_request::text;
  select balance_after into v_existing
  from public.asrar_coin_ledger where idempotency_key = v_key;

  if found then
    return jsonb_build_object('ok', true, 'charged', 0, 'balance', v_existing, 'duplicate', true);
  end if;

  if v_cost = 0 then
    return jsonb_build_object('ok', true, 'charged', 0, 'balance', v_balance);
  end if;

  if v_balance < v_cost then
    return jsonb_build_object('ok', false, 'code', 'insufficient_coins', 'required', v_cost, 'balance', v_balance);
  end if;

  update public.asrar_coin_wallets
  set balance = balance - v_cost, updated_at = now()
  where user_id = v_uid
  returning balance into v_balance;

  insert into public.asrar_coin_ledger(
    user_id, amount, balance_after, entry_type, reference_type,
    reference_id, idempotency_key, description, created_by
  ) values (
    v_uid, -v_cost, v_balance, 'spend', 'modal', v_request,
    v_key, 'استفاده از ابزار: ' || coalesce(p_modal_key, ''), v_uid
  );

  return jsonb_build_object('ok', true, 'charged', v_cost, 'balance', v_balance);
end;
$$;

create or replace function public.asrar_create_coin_purchase_request(
  p_package_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_pkg public.asrar_coin_packages%rowtype;
  v_req public.asrar_coin_purchase_requests%rowtype;
begin
  if v_uid is null then
    raise exception 'authentication_required' using errcode = '28000';
  end if;

  select * into v_pkg from public.asrar_coin_packages
  where id = p_package_id and is_active = true;

  if not found then
    raise exception 'coin_package_not_available' using errcode = 'P0002';
  end if;

  insert into public.asrar_coin_purchase_requests(
    user_id, package_id, package_title, coins, bonus_coins, amount, currency
  ) values (
    v_uid, v_pkg.id, v_pkg.title, v_pkg.coins, v_pkg.bonus_coins, v_pkg.price, v_pkg.currency
  ) returning * into v_req;

  return jsonb_build_object(
    'id', v_req.id, 'package_title', v_req.package_title,
    'coins', v_req.coins, 'bonus_coins', v_req.bonus_coins,
    'amount', v_req.amount, 'currency', v_req.currency, 'status', v_req.status
  );
end;
$$;

create or replace function public.asrar_set_coin_purchase_receipt(
  p_request_id uuid,
  p_payment_reference text,
  p_receipt_path text
)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'authentication_required' using errcode = '28000';
  end if;
  if p_receipt_path is null or p_receipt_path not like v_uid::text || '/' || p_request_id::text || '/%' then
    raise exception 'invalid_receipt_path' using errcode = '22023';
  end if;

  update public.asrar_coin_purchase_requests
  set payment_reference = left(coalesce(p_payment_reference, ''), 200),
      receipt_path = p_receipt_path,
      updated_at = now()
  where id = p_request_id and user_id = v_uid and status = 'pending';

  return found;
end;
$$;

create or replace function public.asrar_admin_review_coin_purchase(
  p_request_id uuid,
  p_decision text,
  p_note text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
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

  select * into v_req from public.asrar_coin_purchase_requests
  where id = p_request_id for update;

  if not found then
    raise exception 'purchase_request_not_found' using errcode = 'P0002';
  end if;
  if v_req.status <> 'pending' then
    raise exception 'purchase_request_already_reviewed' using errcode = '55000';
  end if;

  if p_decision = 'approved' then
    if v_req.receipt_path = '' then
      raise exception 'receipt_required_before_approval' using errcode = '23514';
    end if;

    insert into public.asrar_coin_wallets(user_id) values (v_req.user_id)
    on conflict (user_id) do nothing;

    select balance into v_balance from public.asrar_coin_wallets
    where user_id = v_req.user_id for update;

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
    'ok', true, 'status', p_decision,
    'credited', case when p_decision = 'approved' then v_req.coins + v_req.bonus_coins else 0 end,
    'balance', case when p_decision = 'approved' then v_balance else null end
  );
end;
$$;

create or replace function public.asrar_admin_adjust_coins(
  p_user_id uuid,
  p_delta bigint,
  p_reason text
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_balance bigint;
  v_admin uuid := auth.uid();
begin
  if v_admin is null or (auth.jwt() -> 'app_metadata' ->> 'role') <> 'admin' then
    raise exception 'admin_required' using errcode = '42501';
  end if;
  if p_user_id is null or p_delta = 0 or length(trim(coalesce(p_reason,''))) < 2 then
    raise exception 'invalid_adjustment' using errcode = '22023';
  end if;

  insert into public.asrar_coin_wallets(user_id) values (p_user_id)
  on conflict (user_id) do nothing;

  select balance into v_balance from public.asrar_coin_wallets
  where user_id = p_user_id for update;

  if v_balance + p_delta < 0 then
    raise exception 'insufficient_wallet_balance' using errcode = '23514';
  end if;

  update public.asrar_coin_wallets
  set balance = balance + p_delta, updated_at = now()
  where user_id = p_user_id
  returning balance into v_balance;

  insert into public.asrar_coin_ledger(
    user_id, amount, balance_after, entry_type, reference_type,
    idempotency_key, description, created_by
  ) values (
    p_user_id, p_delta, v_balance, 'admin_adjustment', 'admin',
    'admin:' || gen_random_uuid()::text, left(p_reason, 1000), v_admin
  );

  return jsonb_build_object('ok', true, 'balance', v_balance);
end;
$$;

revoke all on function public.asrar_spend_coins(text, uuid) from public, anon;
revoke all on function public.asrar_create_coin_purchase_request(uuid) from public, anon;
revoke all on function public.asrar_set_coin_purchase_receipt(uuid, text, text) from public, anon;
revoke all on function public.asrar_admin_review_coin_purchase(uuid, text, text) from public, anon;
revoke all on function public.asrar_admin_adjust_coins(uuid, bigint, text) from public, anon;

grant execute on function public.asrar_spend_coins(text, uuid) to authenticated;
grant execute on function public.asrar_create_coin_purchase_request(uuid) to authenticated;
grant execute on function public.asrar_set_coin_purchase_receipt(uuid, text, text) to authenticated;
grant execute on function public.asrar_admin_review_coin_purchase(uuid, text, text) to authenticated;
grant execute on function public.asrar_admin_adjust_coins(uuid, bigint, text) to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'asrar-receipts', 'asrar-receipts', false, 5242880,
  array['image/jpeg','image/png','image/webp','application/pdf']
)
on conflict (id) do update
set public = false,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists asrar_receipts_owner_or_admin_read on storage.objects;
create policy asrar_receipts_owner_or_admin_read on storage.objects
  for select to authenticated
  using (
    bucket_id = 'asrar-receipts'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
    )
  );

drop policy if exists asrar_receipts_owner_insert on storage.objects;
create policy asrar_receipts_owner_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'asrar-receipts'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists asrar_receipts_admin_update on storage.objects;
create policy asrar_receipts_admin_update on storage.objects
  for update to authenticated
  using (bucket_id = 'asrar-receipts' and (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check (bucket_id = 'asrar-receipts' and (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists asrar_receipts_admin_delete on storage.objects;
create policy asrar_receipts_admin_delete on storage.objects
  for delete to authenticated
  using (bucket_id = 'asrar-receipts' and (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

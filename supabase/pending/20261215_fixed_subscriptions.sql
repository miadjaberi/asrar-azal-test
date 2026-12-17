-- اشتراک ثابت به‌جای سکه، فقط بعد از خواندن این هشدار اجرا شود.
-- این پروژه با سایت اصلی مشترک است. این فایل جدول سکه را پاک نمی‌کند
-- تا سایت اصلی نشکند. فقط جدول اشتراک اضافه می‌کند.
-- قیمت‌ها را قبل از اجرا عوض کنید.

create table if not exists public.asrar_plans (
  id text primary key,
  title text not null,
  months integer not null check (months in (1,3,6,12)),
  price numeric(12,2) not null check (price >= 0),
  sort_order integer not null default 0,
  is_active boolean not null default true
);

insert into public.asrar_plans (id, title, months, price, sort_order) values
  ('m1','یک‌ماهه',1,220000,1),
  ('m3','سه‌ماهه',3,620000,2),
  ('m6','شش‌ماهه',6,1200000,3),
  ('m12','یک‌ساله',12,1800000,4)
on conflict (id) do update set title=excluded.title, months=excluded.months, price=excluded.price, sort_order=excluded.sort_order;

create table if not exists public.asrar_subscriptions (
  user_id uuid primary key references auth.users(id) on delete cascade,
  plan_id text,
  plan_title text,
  active_until timestamptz,
  updated_at timestamptz not null default now()
);

create table if not exists public.asrar_subscription_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  plan_id text not null,
  plan_title text not null,
  months integer not null,
  amount numeric(12,2) not null,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  payment_reference text,
  receipt_path text,
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);

alter table public.asrar_plans enable row level security;
alter table public.asrar_subscriptions enable row level security;
alter table public.asrar_subscription_requests enable row level security;

grant select on public.asrar_plans to anon, authenticated;
grant select on public.asrar_subscriptions to authenticated;
grant select, insert on public.asrar_subscription_requests to authenticated;

drop policy if exists "read plans" on public.asrar_plans;
create policy "read plans" on public.asrar_plans for select to anon, authenticated using (true);
drop policy if exists "read own sub" on public.asrar_subscriptions;
create policy "read own sub" on public.asrar_subscriptions for select to authenticated
  using (user_id = auth.uid() or (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
drop policy if exists "read own sub requests" on public.asrar_subscription_requests;
create policy "read own sub requests" on public.asrar_subscription_requests for select to authenticated
  using (user_id = auth.uid() or (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

create or replace function public.asrar_create_subscription_request(p_plan_id text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare pl public.asrar_plans%rowtype; rid uuid;
begin
  if auth.uid() is null then return jsonb_build_object('ok', false); end if;
  select * into pl from public.asrar_plans where id = p_plan_id and is_active;
  if not found then return jsonb_build_object('ok', false, 'error', 'plan'); end if;
  insert into public.asrar_subscription_requests (user_id, plan_id, plan_title, months, amount)
  values (auth.uid(), pl.id, pl.title, pl.months, pl.price) returning id into rid;
  return jsonb_build_object('ok', true, 'id', rid);
end $$;

create or replace function public.asrar_set_subscription_receipt(p_request_id uuid, p_payment_reference text, p_receipt_path text)
returns boolean language plpgsql security definer set search_path = public as $$
declare n int;
begin
  update public.asrar_subscription_requests
  set payment_reference = left(coalesce(p_payment_reference,''), 200), receipt_path = p_receipt_path
  where id = p_request_id and user_id = auth.uid() and status = 'pending' and receipt_path is null
    and p_receipt_path like auth.uid()::text || '/sub/' || p_request_id::text || '/%';
  get diagnostics n = row_count;
  return n = 1;
end $$;

create or replace function public.asrar_review_subscription(p_request_id uuid, p_decision text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare req public.asrar_subscription_requests%rowtype; base timestamptz; until timestamptz;
begin
  if (auth.jwt() -> 'app_metadata' ->> 'role') is distinct from 'admin' then
    return jsonb_build_object('ok', false, 'error', 'forbidden');
  end if;
  select * into req from public.asrar_subscription_requests where id = p_request_id for update;
  if not found or req.status <> 'pending' then return jsonb_build_object('ok', false, 'error', 'state'); end if;
  if p_decision = 'rejected' then
    update public.asrar_subscription_requests set status='rejected', reviewed_at=now() where id=req.id;
    return jsonb_build_object('ok', true);
  end if;
  if p_decision <> 'approved' or req.receipt_path is null then
    return jsonb_build_object('ok', false, 'error', 'receipt');
  end if;
  select active_until into base from public.asrar_subscriptions where user_id = req.user_id;
  if base is null or base < now() then base = now(); end if;
  until = base + make_interval(months => req.months);
  insert into public.asrar_subscriptions (user_id, plan_id, plan_title, active_until, updated_at)
  values (req.user_id, req.plan_id, req.plan_title, until, now())
  on conflict (user_id) do update set plan_id=excluded.plan_id, plan_title=excluded.plan_title, active_until=excluded.active_until, updated_at=now();
  update public.asrar_subscription_requests set status='approved', reviewed_at=now() where id=req.id;
  return jsonb_build_object('ok', true, 'active_until', until);
end $$;

revoke all on function public.asrar_create_subscription_request(text) from public;
revoke all on function public.asrar_set_subscription_receipt(uuid, text, text) from public;
revoke all on function public.asrar_review_subscription(uuid, text) from public;
grant execute on function public.asrar_create_subscription_request(text) to authenticated;
grant execute on function public.asrar_set_subscription_receipt(uuid, text, text) to authenticated;
grant execute on function public.asrar_review_subscription(uuid, text) to authenticated;

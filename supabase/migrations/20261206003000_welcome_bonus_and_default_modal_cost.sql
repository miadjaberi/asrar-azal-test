create or replace function public.asrar_ensure_coin_wallet()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare v_balance bigint;
begin
  insert into public.asrar_coin_wallets(user_id,balance)
  values (new.id,10)
  on conflict (user_id) do nothing
  returning balance into v_balance;
  if found then
    insert into public.asrar_coin_ledger(
      user_id,amount,balance_after,entry_type,reference_type,
      reference_id,idempotency_key,description,created_by
    ) values (
      new.id,10,v_balance,'bonus','welcome',null,
      'welcome:'||new.id::text,'هدیه خوش‌آمدگویی ثبت‌نام',new.id
    ) on conflict (idempotency_key) do nothing;
  end if;
  return new;
end;
$$;
update public.asrar_modal_costs set coin_cost=1, updated_at=now() where is_active=true;
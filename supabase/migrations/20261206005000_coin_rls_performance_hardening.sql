-- Tighten coin-related RLS policy evaluation and avoid broad FOR ALL policies on read paths.
drop policy if exists asrar_wallet_read_self_admin on public.asrar_coin_wallets;
create policy asrar_wallet_read_self_admin on public.asrar_coin_wallets
  for select to authenticated
  using (user_id = (select auth.uid()) or ((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists asrar_ledger_read_self_admin on public.asrar_coin_ledger;
create policy asrar_ledger_read_self_admin on public.asrar_coin_ledger
  for select to authenticated
  using (user_id = (select auth.uid()) or ((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists asrar_coin_packages_public_read on public.asrar_coin_packages;
create policy asrar_coin_packages_public_read on public.asrar_coin_packages
  for select to anon, authenticated
  using (is_active = true or ((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists asrar_coin_packages_admin_write on public.asrar_coin_packages;
create policy asrar_coin_packages_admin_insert on public.asrar_coin_packages
  for insert to authenticated
  with check (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');
create policy asrar_coin_packages_admin_update on public.asrar_coin_packages
  for update to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
  with check (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');
create policy asrar_coin_packages_admin_delete on public.asrar_coin_packages
  for delete to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists asrar_coin_requests_read_self_admin on public.asrar_coin_purchase_requests;
create policy asrar_coin_requests_read_self_admin on public.asrar_coin_purchase_requests
  for select to authenticated
  using (user_id = (select auth.uid()) or ((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists asrar_modal_costs_public_read on public.asrar_modal_costs;
create policy asrar_modal_costs_public_read on public.asrar_modal_costs
  for select to anon, authenticated
  using (is_active = true or ((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists asrar_modal_costs_admin_write on public.asrar_modal_costs;
create policy asrar_modal_costs_admin_insert on public.asrar_modal_costs
  for insert to authenticated
  with check (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');
create policy asrar_modal_costs_admin_update on public.asrar_modal_costs
  for update to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
  with check (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');
create policy asrar_modal_costs_admin_delete on public.asrar_modal_costs
  for delete to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists asrar_receipts_owner_or_admin_read on storage.objects;
create policy asrar_receipts_owner_or_admin_read on storage.objects
  for select to authenticated
  using (
    bucket_id = 'asrar-receipts'
    and (
      (storage.foldername(name))[1] = (select auth.uid())::text
      or ((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin'
    )
  );

drop policy if exists asrar_receipts_owner_insert on storage.objects;
create policy asrar_receipts_owner_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'asrar-receipts'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists asrar_receipts_admin_update on storage.objects;
create policy asrar_receipts_admin_update on storage.objects
  for update to authenticated
  using (bucket_id = 'asrar-receipts' and ((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
  with check (bucket_id = 'asrar-receipts' and ((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists asrar_receipts_admin_delete on storage.objects;
create policy asrar_receipts_admin_delete on storage.objects
  for delete to authenticated
  using (bucket_id = 'asrar-receipts' and ((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

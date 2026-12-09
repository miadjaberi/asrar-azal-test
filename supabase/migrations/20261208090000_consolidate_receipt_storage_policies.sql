drop policy if exists asrar_receipt_admin_delete on storage.objects;
drop policy if exists asrar_receipt_admin_read on storage.objects;
drop policy if exists asrar_receipt_owner_insert on storage.objects;
drop policy if exists asrar_receipt_owner_read on storage.objects;
drop policy if exists asrar_receipts_admin_delete on storage.objects;
drop policy if exists asrar_receipts_admin_update on storage.objects;
drop policy if exists asrar_receipts_owner_insert on storage.objects;
drop policy if exists asrar_receipts_owner_or_admin_read on storage.objects;

create policy asrar_receipts_owner_upload
on storage.objects
for insert to authenticated
with check (
  bucket_id = 'asrar-receipts'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

create policy asrar_receipts_owner_admin_read
on storage.objects
for select to authenticated
using (
  bucket_id = 'asrar-receipts'
  and (
    (storage.foldername(name))[1] = (select auth.uid())::text
    or (select auth.jwt()) -> 'app_metadata' ->> 'role' = 'admin'
  )
);

create policy asrar_receipts_owner_delete_unattached
on storage.objects
for delete to authenticated
using (
  bucket_id = 'asrar-receipts'
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and exists (
    select 1
    from public.asrar_coin_purchase_requests r
    where r.id::text = (storage.foldername(name))[2]
      and r.user_id = (select auth.uid())
      and r.status = 'pending'
      and r.receipt_path is null
  )
);

create policy asrar_receipts_admin_delete
on storage.objects
for delete to authenticated
using (
  bucket_id = 'asrar-receipts'
  and (select auth.jwt()) -> 'app_metadata' ->> 'role' = 'admin'
);
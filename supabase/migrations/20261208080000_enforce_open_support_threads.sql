drop policy if exists asrar_threads_owner_insert on public.asrar_support_threads;

drop policy if exists asrar_messages_admin_insert on public.asrar_support_messages;
create policy asrar_messages_admin_insert
on public.asrar_support_messages
for insert to authenticated
with check (
  (select auth.jwt()) -> 'app_metadata' ->> 'role' = 'admin'
  and sender_id = (select auth.uid())
  and is_admin = true
  and exists (
    select 1 from public.asrar_support_threads t
    where t.id = thread_id and t.status <> 'closed'
  )
);

drop policy if exists asrar_messages_owner_insert on public.asrar_support_messages;
create policy asrar_messages_owner_insert
on public.asrar_support_messages
for insert to authenticated
with check (
  sender_id = (select auth.uid())
  and is_admin = false
  and exists (
    select 1 from public.asrar_support_threads t
    where t.id = thread_id
      and t.user_id = (select auth.uid())
      and t.status <> 'closed'
  )
);
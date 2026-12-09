create table if not exists public.asrar_notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_role text not null check (recipient_role in ('admin','user')),
  recipient_id uuid null references auth.users(id) on delete cascade,
  thread_id uuid not null references public.asrar_support_threads(id) on delete cascade,
  message_id uuid not null unique references public.asrar_support_messages(id) on delete cascade,
  title text not null,
  body text not null default '',
  read_at timestamptz null,
  created_at timestamptz not null default now(),
  constraint asrar_notifications_recipient_check check (
    (recipient_role = 'admin' and recipient_id is null) or
    (recipient_role = 'user' and recipient_id is not null)
  )
);
create index if not exists asrar_notifications_user_unread_idx on public.asrar_notifications(recipient_id, created_at desc) where recipient_role='user' and read_at is null;
create index if not exists asrar_notifications_admin_unread_idx on public.asrar_notifications(created_at desc) where recipient_role='admin' and read_at is null;
alter table public.asrar_notifications enable row level security;
revoke all on public.asrar_notifications from anon, authenticated;
grant select on public.asrar_notifications to authenticated;
grant update(read_at) on public.asrar_notifications to authenticated;
drop policy if exists asrar_notifications_recipient_read on public.asrar_notifications;
create policy asrar_notifications_recipient_read on public.asrar_notifications for select to authenticated using (
 (recipient_role='admin' and (auth.jwt()->'app_metadata'->>'role')='admin')
 or (recipient_role='user' and recipient_id=(select auth.uid()))
);
drop policy if exists asrar_notifications_recipient_mark_read on public.asrar_notifications;
create policy asrar_notifications_recipient_mark_read on public.asrar_notifications for update to authenticated using (
 (recipient_role='admin' and (auth.jwt()->'app_metadata'->>'role')='admin')
 or (recipient_role='user' and recipient_id=(select auth.uid()))
) with check (
 (recipient_role='admin' and (auth.jwt()->'app_metadata'->>'role')='admin')
 or (recipient_role='user' and recipient_id=(select auth.uid()))
);
create or replace function public.asrar_create_support_notification() returns trigger language plpgsql security definer set search_path=public as $$
declare target_user uuid;
begin
 select user_id into target_user from public.asrar_support_threads where id=new.thread_id;
 if target_user is null then return new; end if;
 if new.is_admin then
  insert into public.asrar_notifications(recipient_role,recipient_id,thread_id,message_id,title,body)
  values('user',target_user,new.thread_id,new.id,'پاسخ جدید مدیریت',left(new.body,240));
 else
  insert into public.asrar_notifications(recipient_role,recipient_id,thread_id,message_id,title,body)
  values('admin',null,new.thread_id,new.id,'درخواست جدید کاربر',left(new.body,240));
 end if;
 return new;
end; $$;
drop trigger if exists asrar_support_message_notification on public.asrar_support_messages;
create trigger asrar_support_message_notification after insert on public.asrar_support_messages for each row execute function public.asrar_create_support_notification();
comment on table public.asrar_notifications is 'Private in-app notifications generated automatically for user/admin support messages.';

-- Add typed commerce notifications to the existing private notification stream.
-- Existing support notifications remain intact; no rows are deleted or rewritten.
alter table public.asrar_notifications
  alter column thread_id drop not null,
  alter column message_id drop not null;

alter table public.asrar_notifications
  add column if not exists notification_type text not null default 'message',
  add column if not exists related_id uuid null;

alter table public.asrar_notifications
  drop constraint if exists asrar_notifications_type_check;
alter table public.asrar_notifications
  add constraint asrar_notifications_type_check
  check (notification_type in (
    'message',
    'subscription_request',
    'subscription_receipt',
    'subscription_status',
    'product_order',
    'product_receipt',
    'product_order_status'
  ));

create index if not exists asrar_notifications_admin_unread_type_idx
  on public.asrar_notifications(notification_type, created_at desc)
  where recipient_role='admin' and read_at is null;
create index if not exists asrar_notifications_user_unread_type_idx
  on public.asrar_notifications(recipient_id, notification_type, created_at desc)
  where recipient_role='user' and read_at is null;

create or replace function public.asrar_notify_order_events()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.asrar_notifications
      (recipient_role, recipient_id, notification_type, related_id, title, body)
    values
      ('admin', null, 'product_order', new.id,
       'سفارش جدید محصول',
       left(coalesce(new.product_title, 'محصول') || ' · ' || coalesce(new.order_number, ''), 240));
    return new;
  end if;

  if new.receipt_url is distinct from old.receipt_url
     and coalesce(new.receipt_url, '') <> '' then
    insert into public.asrar_notifications
      (recipient_role, recipient_id, notification_type, related_id, title, body)
    values
      ('admin', null, 'product_receipt', new.id,
       'رسید سفارش محصول دریافت شد',
       left(coalesce(new.product_title, 'محصول') || ' · ' || coalesce(new.order_number, ''), 240));
  end if;

  if new.status is distinct from old.status
     or new.payment_status is distinct from old.payment_status then
    insert into public.asrar_notifications
      (recipient_role, recipient_id, notification_type, related_id, title, body)
    values
      ('user', new.user_id, 'product_order_status', new.id,
       'وضعیت سفارش شما به‌روزرسانی شد',
       left(coalesce(new.product_title, 'سفارش محصول') || ' · ' ||
         coalesce(new.status, '') || ' / ' || coalesce(new.payment_status, ''), 240));
  end if;
  return new;
end;
$$;

revoke execute on function public.asrar_notify_order_events() from public, anon, authenticated;
drop trigger if exists asrar_order_notification_events on public.asrar_orders;
create trigger asrar_order_notification_events
  after insert or update of receipt_url, status, payment_status
  on public.asrar_orders
  for each row execute function public.asrar_notify_order_events();

create or replace function public.asrar_notify_subscription_events()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.asrar_notifications
      (recipient_role, recipient_id, notification_type, related_id, title, body)
    values
      ('admin', null, 'subscription_request', new.id,
       'درخواست خرید اشتراک جدید',
       left(coalesce(new.plan_title, 'اشتراک') || ' · ' ||
         coalesce(new.amount::text, '0') || ' تومان', 240));
    return new;
  end if;

  if new.receipt_url is distinct from old.receipt_url
     and coalesce(new.receipt_url, '') <> '' then
    insert into public.asrar_notifications
      (recipient_role, recipient_id, notification_type, related_id, title, body)
    values
      ('admin', null, 'subscription_receipt', new.id,
       'فیش خرید اشتراک دریافت شد',
       left(coalesce(new.plan_title, 'اشتراک') || ' · ' ||
         coalesce(new.amount::text, '0') || ' تومان', 240));
  end if;

  if new.status is distinct from old.status then
    insert into public.asrar_notifications
      (recipient_role, recipient_id, notification_type, related_id, title, body)
    values
      ('user', new.user_id, 'subscription_status', new.id,
       'وضعیت درخواست اشتراک شما تغییر کرد',
       left(coalesce(new.plan_title, 'اشتراک') || ' · ' || coalesce(new.status, ''), 240));
  end if;
  return new;
end;
$$;

revoke execute on function public.asrar_notify_subscription_events() from public, anon, authenticated;
drop trigger if exists asrar_subscription_notification_events on public.asrar_subscription_requests;
create trigger asrar_subscription_notification_events
  after insert or update of receipt_url, status
  on public.asrar_subscription_requests
  for each row execute function public.asrar_notify_subscription_events();

-- Keep the existing support-message notification trigger and data model.
-- This replacement only tags those existing messages so the UI can route them safely.
create or replace function public.asrar_create_support_notification()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare target_user uuid;
begin
  select user_id into target_user
  from public.asrar_support_threads
  where id = new.thread_id;

  if target_user is null then
    return new;
  end if;

  if new.is_admin then
    insert into public.asrar_notifications
      (recipient_role, recipient_id, thread_id, message_id, notification_type, related_id, title, body)
    values
      ('user', target_user, new.thread_id, new.id, 'message', new.thread_id,
       'پاسخ جدید مدیریت', left(new.body, 240));
  else
    insert into public.asrar_notifications
      (recipient_role, recipient_id, thread_id, message_id, notification_type, related_id, title, body)
    values
      ('admin', null, new.thread_id, new.id, 'message', new.thread_id,
       'درخواست جدید کاربر', left(new.body, 240));
  end if;
  return new;
end;
$$;
revoke execute on function public.asrar_create_support_notification() from public, anon, authenticated;

comment on column public.asrar_notifications.notification_type is
  'Typed notification event used for role-safe navigation in the Asrar Azal app.';
comment on column public.asrar_notifications.related_id is
  'ID of the related order, subscription request, or support thread; interpreted with notification_type.';

-- Source-controlled schema for the independent Asrar Telegram administrator OTP challenge table.
-- The service-role Edge Function is the only intended reader/writer; RLS is enabled
-- with no anon/authenticated policies so browser clients cannot inspect OTP records.
create table if not exists public.asrar_telegram_otp (
  id bigint generated always as identity primary key,
  chat_id bigint not null,
  challenge_id uuid not null unique,
  otp_hash text not null,
  expires_at timestamptz not null,
  attempts integer not null default 0 check (attempts >= 0),
  used_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists asrar_telegram_otp_chat_created_idx
  on public.asrar_telegram_otp (chat_id, created_at desc);
create index if not exists asrar_telegram_otp_expiry_idx
  on public.asrar_telegram_otp (expires_at);
alter table public.asrar_telegram_otp enable row level security;

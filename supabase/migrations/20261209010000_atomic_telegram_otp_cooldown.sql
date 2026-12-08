-- Atomically enforce Telegram OTP resend cooldown and create the challenge.
create or replace function public.asrar_issue_telegram_otp(
  p_chat_id bigint, p_challenge_id uuid, p_otp_hash text, p_expires_at timestamptz
)
returns boolean language plpgsql security definer
set search_path = public, pg_temp
as $function$
begin
  if p_chat_id is null or p_chat_id <= 0 or p_challenge_id is null
     or p_otp_hash is null or length(p_otp_hash) <> 64
     or p_expires_at is null or p_expires_at <= now()
     or p_expires_at > now() + interval '6 minutes' then
    raise exception 'invalid_otp_issue_parameters';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(p_chat_id::text, 0));
  if exists (select 1 from public.asrar_telegram_otp
    where chat_id = p_chat_id and created_at >= now() - interval '45 seconds') then
    return false;
  end if;
  insert into public.asrar_telegram_otp(chat_id, challenge_id, otp_hash, expires_at)
  values (p_chat_id, p_challenge_id, p_otp_hash, p_expires_at);
  return true;
end;
$function$;
revoke all on function public.asrar_issue_telegram_otp(bigint, uuid, text, timestamptz) from public, anon, authenticated;
grant execute on function public.asrar_issue_telegram_otp(bigint, uuid, text, timestamptz) to service_role;

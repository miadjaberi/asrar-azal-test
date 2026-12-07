create or replace function public.asrar_claim_telegram_otp_attempt(
  p_chat_id bigint,
  p_challenge_id uuid,
  p_max_attempts integer
)
returns table (id bigint, attempts integer, otp_hash text)
language sql
security definer
set search_path = public, pg_temp
as $$
  update public.asrar_telegram_otp as otp
     set attempts = otp.attempts + 1
   where otp.chat_id = p_chat_id
     and otp.challenge_id = p_challenge_id
     and otp.used_at is null
     and otp.expires_at > now()
     and otp.attempts < p_max_attempts
  returning otp.id, otp.attempts, otp.otp_hash;
$$;

revoke all on function public.asrar_claim_telegram_otp_attempt(bigint, uuid, integer) from public;
revoke all on function public.asrar_claim_telegram_otp_attempt(bigint, uuid, integer) from anon;
revoke all on function public.asrar_claim_telegram_otp_attempt(bigint, uuid, integer) from authenticated;
grant execute on function public.asrar_claim_telegram_otp_attempt(bigint, uuid, integer) to service_role;

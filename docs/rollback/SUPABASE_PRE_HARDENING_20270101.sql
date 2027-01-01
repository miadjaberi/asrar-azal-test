-- ROLLBACK SNAPSHOT — Asrar Azal Supabase before security hardening
-- Project: pgpjlqpelxbunmxodgdj
-- Captured: 2027-01-01
-- Read-only snapshot. This file is a rollback aid, not a migration.
-- Current aggregate baseline: orders=3; discounted orders=0; terminal discounted orders=0;
-- discount used_count total=0; subscription requests with receipts=6; matching Storage objects=6.
-- The 15 tables below had ALL table privileges granted to anon.
-- RLS policies were separately inspected; public SELECT policies exist only on:
-- asrar_coin_packages, asrar_modal_costs, asrar_payment_settings, asrar_products,
-- asrar_subscription_plans, site_content.
-- Existing trigger functions had explicit anon/authenticated EXECUTE grants.

-- 0) Restore pre-change default privileges for objects created by postgres.
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  GRANT ALL ON TABLES TO anon;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  GRANT USAGE, SELECT, UPDATE ON SEQUENCES TO anon;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  GRANT EXECUTE ON FUNCTIONS TO anon;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres
  GRANT EXECUTE ON FUNCTIONS TO PUBLIC;

-- Restore the one existing anonymous sequence grant (OTP identity sequence).
GRANT USAGE ON SEQUENCE public.asrar_telegram_otp_id_seq TO anon;

-- 1) Restore the pre-change anon table grants (emergency rollback only).
GRANT ALL PRIVILEGES ON TABLE
 public.asrar_coin_ledger,
 public.asrar_coin_packages,
 public.asrar_coin_purchase_requests,
 public.asrar_coin_wallets,
 public.asrar_discount_codes,
 public.asrar_modal_costs,
 public.asrar_orders,
 public.asrar_payment_settings,
 public.asrar_products,
 public.asrar_subscription_plans,
 public.asrar_subscription_requests,
 public.asrar_support_messages,
 public.asrar_support_threads,
 public.asrar_user_subscriptions,
 public.site_content
TO anon;

-- 2) Restore the original trigger-function grants.
GRANT EXECUTE ON FUNCTION public.asrar_guard_customer_order_update() TO PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.asrar_set_subscription_snapshot() TO PUBLIC, anon, authenticated;

-- 3) Restore EXECUTE grants for the legacy coin RPCs if a rollback explicitly requires it.
GRANT EXECUTE ON FUNCTION public.asrar_admin_adjust_coins(uuid,bigint,text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.asrar_admin_review_coin_purchase(uuid,text,text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.asrar_create_coin_purchase_request(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.asrar_set_coin_purchase_receipt(uuid,text,text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.asrar_spend_coins(text,uuid) TO authenticated;

-- 4) Original asrar_set_subscription_receipt definition.
CREATE OR REPLACE FUNCTION public.asrar_set_subscription_receipt(p_request_id uuid, p_payment_reference text, p_receipt_path text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_uid uuid := auth.uid();
  v_count integer;
begin
  if v_uid is null or p_request_id is null or p_receipt_path is null then
    return false;
  end if;

  if p_receipt_path !~ (
    '^' || v_uid::text || '/' || p_request_id::text ||
    '/[A-Za-z0-9][A-Za-z0-9._-]{0,180}$'
  ) then
    return false;
  end if;

  update public.asrar_subscription_requests
     set payment_reference = left(coalesce(p_payment_reference,''),200),
         receipt_url = p_receipt_path,
         updated_at = now()
   where id = p_request_id
     and user_id = v_uid
     and status = 'pending'
     and coalesce(receipt_url,'') = '';

  get diagnostics v_count = row_count;
  return v_count = 1;
end;
$function$;

-- 5) Original asrar_review_subscription definition.
CREATE OR REPLACE FUNCTION public.asrar_review_subscription(p_request_id uuid, p_decision text, p_admin_note text DEFAULT ''::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_req public.asrar_subscription_requests%rowtype;
  v_days integer;
  v_base timestamptz;
  v_start timestamptz;
  v_expiry timestamptz;
  v_note text := left(coalesce(p_admin_note,''),1000);
begin
  if auth.uid() is null
     or (auth.jwt() -> 'app_metadata' ->> 'role') is distinct from 'admin' then
    return jsonb_build_object('ok',false,'error','forbidden');
  end if;

  if p_decision not in ('approved','rejected') then
    return jsonb_build_object('ok',false,'error','decision');
  end if;

  select * into v_req
    from public.asrar_subscription_requests
   where id = p_request_id
   for update;

  if not found or v_req.status <> 'pending' then
    return jsonb_build_object('ok',false,'error','state');
  end if;

  if p_decision = 'rejected' then
    update public.asrar_subscription_requests
       set status='rejected', admin_note=v_note, updated_at=now()
     where id=v_req.id;
    return jsonb_build_object('ok',true,'status','rejected');
  end if;

  if coalesce(v_req.receipt_url,'') = '' then
    return jsonb_build_object('ok',false,'error','receipt');
  end if;

  select p.duration_days into v_days
    from public.asrar_subscription_plans p
   where p.id=v_req.plan_id;

  if v_days is null or v_days <= 0 then
    return jsonb_build_object('ok',false,'error','plan');
  end if;

  perform pg_advisory_xact_lock(hashtextextended(v_req.user_id::text,0));

  select max(s.expires_at) into v_base
    from public.asrar_user_subscriptions s
   where s.user_id=v_req.user_id
     and s.status='active'
     and s.expires_at > now();

  v_start := coalesce(v_base,now());
  v_expiry := v_start + make_interval(days => v_days);

  insert into public.asrar_user_subscriptions
    (user_id,request_id,plan_title,starts_at,expires_at,status)
  values
    (v_req.user_id,v_req.id,v_req.plan_title,v_start,v_expiry,'active');

  update public.asrar_subscription_requests
     set status='approved', admin_note=v_note, updated_at=now()
   where id=v_req.id;

  return jsonb_build_object(
    'ok',true,
    'status','approved',
    'starts_at',v_start,
    'expires_at',v_expiry
  );
end;
$function$;

-- 6) Original asrar_admin_set_user_role definition.
CREATE OR REPLACE FUNCTION public.asrar_admin_set_user_role(p_user_id uuid, p_role text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
begin
  if auth.uid() is null or (auth.jwt() -> 'app_metadata' ->> 'role') IS DISTINCT FROM 'admin' then
    raise exception 'admin_required' using errcode = '42501';
  end if;
  if p_user_id is null or p_role not in ('user','admin') then
    raise exception 'invalid_role_assignment' using errcode = '22023';
  end if;
  if p_user_id = auth.uid() then
    raise exception 'self_role_change_not_allowed' using errcode = '42501';
  end if;

  update auth.users
  set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || jsonb_build_object('role',p_role)
  where id = p_user_id;
  if not found then
    raise exception 'user_not_found' using errcode = 'P0002';
  end if;

  update public.profiles
  set role = p_role, updated_at = now()
  where id = p_user_id;

  return jsonb_build_object('ok',true,'user_id',p_user_id,'role',p_role,'requires_relogin',true);
end;
$function$;

-- 7) The new discount-use flag is intentionally retained during rollback
-- if any future cancellation has set it. Drop only the trigger/function;
-- do not drop the column blindly because it may contain one-time release history.
-- DROP TRIGGER IF EXISTS asrar_release_discount_use_after_order_update ON public.asrar_orders;
-- DROP FUNCTION IF EXISTS public.asrar_release_discount_use();

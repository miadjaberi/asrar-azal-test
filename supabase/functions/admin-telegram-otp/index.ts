import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const U = Deno.env.get("SUPABASE_URL") ?? "";
const S = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const A = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
const B = (Deno.env.get("TELEGRAM_BOT_TOKEN") ?? "").trim();
const C = (Deno.env.get("TELEGRAM_ADMIN_CHAT_ID") ?? "").trim();
const ALLOWED_ORIGIN = "https://miadjaberi.github.io";
const TTL = 300_000;
const MAX_ATTEMPTS = 5;
const ADMIN_EMAIL = U ? `telegram-admin@${new URL(U).hostname}` : "";

function response(req: Request, value: unknown, status = 200) {
  const headers = new Headers({
    "Content-Type": "application/json",
    "Vary": "Origin",
  });
  if (req.headers.get("origin") === ALLOWED_ORIGIN) {
    headers.set("Access-Control-Allow-Origin", ALLOWED_ORIGIN);
    headers.set("Access-Control-Allow-Headers", "authorization, x-client-info, apikey, content-type");
    headers.set("Access-Control-Allow-Methods", "POST, OPTIONS");
  }
  return new Response(JSON.stringify(value), { status, headers });
}

function db() {
  return createClient(U, S, { auth: { autoRefreshToken: false, persistSession: false } });
}
function anon() {
  return createClient(U, A, { auth: { autoRefreshToken: false, persistSession: false } });
}
async function sha256(value: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest)).map(x => x.toString(16).padStart(2, "0")).join("");
}
function makeOtp() {
  const range = 900_000;
  const ceiling = Math.floor(0x1_0000_0000 / range) * range;
  const sample = new Uint32Array(1);
  let value: number;
  do {
    crypto.getRandomValues(sample);
    value = sample[0];
  } while (value >= ceiling);
  return String(100_000 + (value % range));
}
function makePassword() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return Array.from(bytes).map(x => x.toString(16).padStart(2, "0")).join("") + "Aa1!";
}
function safeText(value: unknown, max = 240) {
  return String(value ?? "").replace(/[\r\n\t]+/g, " ").slice(0, max);
}
function configError() {
  if (!U || !S || !A) return "پیکربندی اتصال امن اسرار ازل ناقص است.";
  if (!B) return "Secret توکن ربات تلگرام (TELEGRAM_BOT_TOKEN) تنظیم نشده است.";
  if (!C) return "Secret شناسه مدیر (TELEGRAM_ADMIN_CHAT_ID) تنظیم نشده است.";
  if (!/^\d+$/.test(C) || !Number.isSafeInteger(Number(C)) || Number(C) <= 0) {
    return "Secret شناسه مدیر معتبر نیست؛ باید شناسه عددی تلگرام باشد.";
  }
  return "";
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin");
  if (origin !== ALLOWED_ORIGIN) {
    return response(req, { ok: false, message: "مبدأ درخواست مجاز نیست." }, 403);
  }
  if (req.method === "OPTIONS") return response(req, { ok: true });
  if (req.method !== "POST") return response(req, { ok: false, message: "فقط POST مجاز است." }, 405);

  let claimedId: number | null = null;
  let claimTimestamp: string | null = null;
  let stage = "init";
  try {
    const problem = configError();
    if (problem) return response(req, { ok: false, message: problem }, 500);

    const payload = await req.json();
    const dbx = db();
    const chatId = Number(C);

    if (payload.action === "request") {
      stage = "rate_check";
      const since = new Date(Date.now() - 45_000).toISOString();
      const recent = await dbx.from("asrar_telegram_otp")
        .select("id")
        .eq("chat_id", chatId)
        .gte("created_at", since)
        .limit(1);
      if (recent.error) throw new Error("rate_check_failed");
      if (recent.data?.length) return response(req, { ok: false, message: "برای ارسال دوباره کد، ۴۵ ثانیه صبر کنید." }, 429);

      stage = "otp_insert";
      const otp = makeOtp();
      const challengeId = crypto.randomUUID();
      const expiresAt = new Date(Date.now() + TTL).toISOString();
      const otpHash = await sha256(challengeId + ":" + otp);
      const inserted = await dbx.from("asrar_telegram_otp")
        .insert({ chat_id: chatId, challenge_id: challengeId, otp_hash: otpHash, expires_at: expiresAt })
        .select("id")
        .single();
      if (inserted.error) throw new Error("otp_insert_failed");

      stage = "telegram_send";
      let telegramResponse: Response;
      let telegramBody: any;
      try {
        telegramResponse = await fetch("https://api.telegram.org/bot" + B + "/sendMessage", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            chat_id: C,
            text: "🔐 ورود مدیریت اسرار ازل\n\nکد ورود: " + otp + "\n\nاعتبار: ۵ دقیقه",
          }),
        });
        telegramBody = await telegramResponse.json().catch(() => null);
      } catch {
        await dbx.from("asrar_telegram_otp").delete().eq("id", inserted.data.id);
        console.error("admin_telegram_otp", { stage, error: "telegram_network_error" });
        return response(req, { ok: false, message: "ارتباط با تلگرام برقرار نشد. اتصال سرور به تلگرام را بررسی کنید." }, 502);
      }

      if (!telegramResponse.ok || !telegramBody?.ok) {
        await dbx.from("asrar_telegram_otp").delete().eq("id", inserted.data.id);
        const description = safeText(telegramBody?.description || "پاسخ نامعتبر از تلگرام");
        const errorCode = Number.isInteger(telegramBody?.error_code) ? telegramBody.error_code : telegramResponse.status;
        console.error("admin_telegram_otp", {
          stage,
          httpStatus: telegramResponse.status,
          telegramErrorCode: errorCode,
          telegramDescription: description,
          chatIdConfigured: Boolean(C),
        });
        return response(req, {
          ok: false,
          message: "تلگرام پیام را نپذیرفت (" + errorCode + "): " + description,
        }, 502);
      }

      return response(req, { ok: true, challengeId, expiresIn: 300 });
    }

    if (payload.action === "verify") {
      stage = "verify_input";
      const challengeId = String(payload.challengeId ?? "");
      const otp = String(payload.code ?? "").replace(/\D/g, "");
      if (!challengeId || !/^\d{6}$/.test(otp)) {
        return response(req, { ok: false, message: "کد شش‌رقمی معتبر وارد کنید." }, 400);
      }

      stage = "attempt_claim";
      const claim = await dbx.rpc("asrar_claim_telegram_otp_attempt", {
        p_chat_id: chatId,
        p_challenge_id: challengeId,
        p_max_attempts: MAX_ATTEMPTS,
      });
      if (claim.error) throw new Error("attempt_counter_failed");
      const row = Array.isArray(claim.data) ? claim.data[0] : null;
      if (!row) {
        const status = await dbx.from("asrar_telegram_otp")
          .select("attempts")
          .eq("chat_id", chatId)
          .eq("challenge_id", challengeId)
          .is("used_at", null)
          .maybeSingle();
        if (status.error) throw new Error("attempt_status_failed");
        if (status.data && status.data.attempts >= MAX_ATTEMPTS) {
          return response(req, { ok: false, message: "تلاش‌های مجاز تمام شد. کد ورود تازه درخواست کنید." }, 429);
        }
        return response(req, { ok: false, message: "کد اشتباه یا منقضی است." }, 401);
      }

      stage = "otp_compare";
      if (row.otp_hash !== await sha256(challengeId + ":" + otp)) {
        return response(req, {
          ok: false,
          message: "کد اشتباه است. تلاش باقی‌مانده: " + Math.max(0, MAX_ATTEMPTS - row.attempts),
        }, 401);
      }

      stage = "otp_consume";
      claimTimestamp = new Date().toISOString();
      const consumed = await dbx.from("asrar_telegram_otp")
        .update({ used_at: claimTimestamp })
        .eq("id", row.id)
        .is("used_at", null)
        .select("id")
        .maybeSingle();
      if (consumed.error || !consumed.data) {
        return response(req, { ok: false, message: "این کد قبلاً مصرف شده است؛ کد تازه درخواست کنید." }, 409);
      }
      claimedId = row.id;

      stage = "admin_user";
      const users = await dbx.auth.admin.listUsers({ page: 1, perPage: 1000 });
      if (users.error) throw new Error("admin_user_list_failed");
      let user = users.data.users.find(x => x.email === ADMIN_EMAIL);
      const password = makePassword();
      const appMetadata = { role: "admin", auth_method: "telegram_otp" };
      if (!user) {
        const created = await dbx.auth.admin.createUser({
          email: ADMIN_EMAIL,
          password,
          email_confirm: true,
          app_metadata: appMetadata,
          user_metadata: { auth_method: "telegram_otp" },
        });
        if (created.error || !created.data.user) throw new Error("admin_user_create_failed");
        user = created.data.user;
      } else {
        const updated = await dbx.auth.admin.updateUserById(user.id, {
          password,
          email_confirm: true,
          app_metadata: { ...user.app_metadata, ...appMetadata },
          user_metadata: { ...user.user_metadata, auth_method: "telegram_otp" },
        });
        if (updated.error) throw new Error("admin_user_update_failed");
      }

      stage = "admin_profile";
      const now = new Date().toISOString();
      const profile = await dbx.from("profiles").upsert({
        id: user.id,
        name: "مدیر اسرار ازل",
        phone: "telegram-admin",
        role: "admin",
        registered_at: now,
        updated_at: now,
      }, { onConflict: "id" });
      if (profile.error) throw new Error("admin_profile_upsert_failed");

      stage = "session_create";
      const session = await anon().auth.signInWithPassword({ email: ADMIN_EMAIL, password });
      if (session.error || !session.data.session) throw new Error("admin_session_create_failed");

      return response(req, {
        ok: true,
        access_token: session.data.session.access_token,
        refresh_token: session.data.session.refresh_token,
        expires_at: session.data.session.expires_at,
      });
    }

    return response(req, { ok: false, message: "عملیات ناشناخته است." }, 400);
  } catch (error) {
    if (claimedId !== null && claimTimestamp) {
      await db().from("asrar_telegram_otp")
        .update({ used_at: null })
        .eq("id", claimedId)
        .eq("used_at", claimTimestamp);
    }
    const errorName = error instanceof Error ? error.message : "unknown_error";
    console.error("admin_telegram_otp_failure", { stage, error: safeText(errorName, 120) });
    return response(req, { ok: false, message: "خطا در مرحله «" + stage + "». جزئیات فنی بدون اطلاعات محرمانه در گزارش سرور ثبت شد." }, 500);
  }
});

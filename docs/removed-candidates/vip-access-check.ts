import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const ALLOWED_ORIGIN = "https://miadjaberi.github.io";
function corsHeaders(origin: string | null) {
  return {
    ...(origin === ALLOWED_ORIGIN ? { "Access-Control-Allow-Origin": ALLOWED_ORIGIN } : {}),
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin",
    "Content-Type": "application/json; charset=utf-8",
  };
}
function reply(status: number, body: Record<string, unknown>, origin: string | null) {
  return new Response(JSON.stringify(body), { status, headers: corsHeaders(origin) });
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin");
  const respond = (status: number, body: Record<string, unknown>) => reply(status, body, origin);
  if (origin && origin !== ALLOWED_ORIGIN) return respond(403, { error: "مبدأ درخواست مجاز نیست." });
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders(origin) });
  if (req.method !== "POST") return respond(405, { error: "روش درخواست پشتیبانی نمی‌شود." });

  const authorization = req.headers.get("authorization") || "";
    const token = authorization.replace(/^Bearer\s+/i, "").trim();
  if (!token) return respond(401, { error: "نشست معتبر برای بررسی اشتراک دریافت نشد." });

  const url = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !anonKey || !serviceKey) return respond(500, { error: "تنظیمات امن بررسی اشتراک کامل نیست." });

  let body: { modalIndex?: number };
  try { body = await req.json(); } catch { return respond(400, { error: "درخواست نامعتبر است." }); }
  if (!body || !Number.isInteger(body.modalIndex) || Number(body.modalIndex) < 0) {
    return respond(400, { error: "شناسه مودال معتبر نیست." });
  }

  const userClient = createClient(url, anonKey, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const adminClient = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  try {
    const { data: authData, error: authError } = await userClient.auth.getUser(token);
    const user = authData?.user;
    if (authError || !user) return respond(401, { error: "نشست کاربر معتبر نیست." });
    if (user.app_metadata?.role === "admin") return respond(200, { allowed: true, reason: "admin" });
    if (user.app_metadata?.role && user.app_metadata.role !== "user") {
      return respond(403, { error: "این حساب اجازه استفاده از ابزار را ندارد." });
    }

    const { data: siteRow, error: contentError } = await adminClient
      .from("site_content")
      .select("content")
      .eq("key", "main")
      .maybeSingle();
    if (contentError || !siteRow?.content || !Array.isArray(siteRow.content.modals)) {
      console.error("VIP modal configuration lookup failed:", contentError?.message || "missing site content");
      return respond(503, { error: "تنظیمات دسترسی مودال‌ها در سرور در دسترس نیست؛ محاسبه متوقف شد." });
    }
    if (Number(body.modalIndex) >= siteRow.content.modals.length) {
      return respond(400, { error: "شناسه مودال در محتوای اصلی پیدا نشد." });
    }
    const vipLocks = siteRow.content.modalOverrides?.vipLocks || {};
    const isVip = vipLocks[String(body.modalIndex)] === true;
    if (!isVip) return respond(200, { allowed: true, isVip: false });

    const now = new Date().toISOString();
    const { data: subscription, error: subscriptionError } = await adminClient
      .from("asrar_user_subscriptions")
      .select("expires_at")
      .eq("user_id", user.id)
      .eq("status", "active")
      .gt("expires_at", now)
      .order("expires_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (subscriptionError) {
      console.error("VIP entitlement query failed:", subscriptionError.message);
      return respond(503, { error: "بررسی اشتراک در پایگاه داده ناموفق بود؛ محاسبه متوقف شد." });
    }
    const expiresAt = subscription?.expires_at ? new Date(subscription.expires_at) : null;
    const allowed = !!expiresAt && Number.isFinite(expiresAt.getTime()) && expiresAt.getTime() > Date.now();
    return respond(200, { allowed, expiresAt: allowed ? subscription.expires_at : null });
  } catch (error) {
    console.error("VIP access check failed:", error instanceof Error ? error.message : "unknown");
    return respond(500, { error: "خطای داخلی بررسی اشتراک؛ محاسبه متوقف شد." });
  }
});

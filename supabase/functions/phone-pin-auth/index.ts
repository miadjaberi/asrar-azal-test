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
function asciiDigits(value: string) {
  return String(value || "")
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
}
function emailFor(phone: string) { return phone + "@phone.asrar-azal.invalid"; }
async function rateKey(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
}
async function consumeLimit(admin: any, key: string, limit: number) {
  return admin.rpc("consume_phone_pin_rate_limit", { p_rate_key: key, p_limit: limit, p_window_seconds: 900 });
}
async function findProfile(admin: any, phone: string) {
  // This lookup is only used to detect whether registration is already taken.
  // Legacy duplicate rows must not turn a normal lookup into a 500.
  return admin.from("profiles").select("id,name,phone,role,registered_at").eq("phone", phone).limit(1).maybeSingle();
}
async function findProfileById(admin: any, id: string) {
  return admin.from("profiles").select("id,name,phone,role,registered_at").eq("id", id).maybeSingle();
}
function isValidDisplayName(value) {
  const name = String(value || "").trim();
  const letters = [...name].filter((ch) => /\p{L}/u.test(ch));
  return name.length >= 2 && name.length <= 60 &&
    letters.length > 0 &&
    /^[\p{L} ]+$/u.test(name) &&
    letters.every((ch) => /\p{Script=Arabic}/u.test(ch) || /\p{Script=Latin}/u.test(ch));
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin");
  const respond = (status: number, body: Record<string, unknown>) => reply(status, body, origin);
  if (origin && origin !== ALLOWED_ORIGIN) return respond(403, { error: "مبدأ درخواست مجاز نیست." });
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders(origin) });
  if (req.method !== "POST") return respond(405, { error: "روش درخواست پشتیبانی نمی‌شود." });

  const url = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  if (!url || !serviceKey || !anonKey) return respond(500, { error: "تنظیمات امن سرور کامل نیست." });

  let body: { action?: string; name?: string; phone?: string; pin?: string };
  try { body = await req.json(); } catch { return respond(400, { error: "درخواست نامعتبر است." }); }
  const action = String(body.action || "");
  const name = String(body.name || "").trim();
  const phone = asciiDigits(String(body.phone || "")).replace(/\s/g, "");
  const pin = asciiDigits(String(body.pin || ""));
  if (!["register", "login"].includes(action) || !/^09[0-9]{9}$/.test(phone) || !/^\d{8,12}$/.test(pin)) {
    return respond(400, { error: "شماره تماس یا PIN معتبر نیست؛ PIN باید ۸ تا ۱۲ رقم باشد." });
  }
  if (action === "register" && !isValidDisplayName(name)) return respond(400, { error: "نام باید ۲ تا ۶۰ نویسه و فقط شامل حروف فارسی یا لاتین و فاصله باشد." });

  const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const auth = createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });

  try {
    const forwarded = req.headers.get("x-forwarded-for") || req.headers.get("cf-connecting-ip") || "unknown";
    const ip = forwarded.split(",")[0].trim().slice(0, 100) || "unknown";
    const [phoneKey, ipKey] = await Promise.all([rateKey("phone:" + phone), rateKey("ip:" + ip)]);
    const [phoneLimit, ipLimit] = await Promise.all([consumeLimit(admin, phoneKey, 8), consumeLimit(admin, ipKey, 30)]);
    if (phoneLimit.error || ipLimit.error) return respond(503, { error: "کنترل امنیتی سرور آماده نیست؛ بعداً دوباره تلاش کنید." });
    if (phoneLimit.data !== true || ipLimit.data !== true) return respond(429, { error: "تعداد تلاش‌ها زیاد است؛ ۱۵ دقیقه دیگر دوباره تلاش کنید." });

    if (action === "login") {
      // Authenticate against Supabase Auth first. Looking up by phone can be ambiguous
      // because legacy test data contains duplicate profiles for the same phone.
      const { data: signed, error: signInError } = await auth.auth.signInWithPassword({
        email: emailFor(phone),
        password: pin
      });
      if (signInError || !signed.session || !signed.user) {
        return respond(401, { error: "PIN اشتباه است یا برای این شماره حسابی پیدا نشد." });
      }

      // Bind the authenticated identity to its own profile; never pick an arbitrary
      // duplicate row by phone, and never allow a non-user role through this flow.
      const { data: profile, error: profileError } = await findProfileById(admin, signed.user.id);
      if (profileError) return respond(500, { error: "بررسی پروفایل حساب ناموفق بود." });
      if (!profile || profile.phone !== phone || profile.role !== "user") {
        return respond(401, { error: "ورود به این حساب مجاز نیست؛ اطلاعات حساب با شماره تطبیق ندارد." });
      }
      const loginAt = new Date().toISOString();
      const { data: updatedProfile, error: lastLoginError } = await admin.from("profiles")
        .update({ last_login_at: loginAt, updated_at: loginAt }).eq("id", signed.user.id)
        .select("id,name,phone,role,registered_at,last_login_at").single();
      if (lastLoginError || !updatedProfile) return respond(500, { error: "ورود انجام شد اما ثبت زمان آخرین ورود ناموفق بود؛ دوباره تلاش کنید." });
      return respond(200, { created: false, user: { id: signed.user.id }, session: signed.session, profile: updatedProfile });
    }

    const { data: existingProfile, error: lookupError } = await findProfile(admin, phone);
    if (lookupError) return respond(500, { error: "بررسی حساب در سرور ناموفق بود." });
    if (existingProfile) {
      // مهاجرت فقط با نشست معتبر همان حساب ناشناس انجام می‌شود؛ نام/شماره به‌تنهایی اثبات مالکیت نیست.
      const bearer = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "").trim();
      if (bearer) {
        const { data: oldAuth, error: oldAuthError } = await auth.auth.getUser(bearer);
        const oldUser = oldAuth && oldAuth.user;
        if (!oldAuthError && oldUser && oldUser.is_anonymous === true && oldUser.id === existingProfile.id &&
            existingProfile.phone === phone && ["user", "admin"].includes(String(existingProfile.role || ""))) {
          const email = emailFor(phone);
          const { data: migratedUser, error: migrateError } = await admin.auth.admin.updateUserById(oldUser.id, {
            email,
            password: pin,
            email_confirm: true,
            user_metadata: { ...(oldUser.user_metadata || {}), phone_login: true, name: name || existingProfile.name || "", phone }
          });
          if (migrateError || !migratedUser.user) {
            return respond(409, { error: "مهاجرت حساب قدیمی انجام نشد؛ حساب قبلی حفظ شده است. ممکن است شماره/ایمیل ورود از قبل رزرو شده باشد." });
          }
          const profilePatch: Record<string, unknown> = { phone };
          if (name) profilePatch.name = name;
          const { data: migratedProfile, error: profileUpdateError } = await admin.from("profiles")
            .update(profilePatch).eq("id", oldUser.id)
            .select("id,name,phone,role,registered_at").single();
          if (profileUpdateError || !migratedProfile) {
            return respond(500, { error: "ورود به حساب به‌روزرسانی شد اما پروفایل تأیید نشد؛ حساب حذف نشده است." });
          }
          const { data: migratedSignIn, error: migratedSignInError } = await auth.auth.signInWithPassword({ email, password: pin });
          if (migratedSignInError || !migratedSignIn.session || !migratedSignIn.user || migratedSignIn.user.id !== oldUser.id) {
            return respond(500, { error: "حساب قدیمی حفظ شد اما ساخت نشست پس از مهاجرت ناموفق بود." });
          }
          return respond(200, { created: false, migrated: true, user: { id: oldUser.id }, session: migratedSignIn.session, profile: migratedProfile });
        }
      }
      return respond(409, { error: "این شماره قبلاً ثبت شده است. برای مهاجرت امن، نشست حساب قدیمی باید روی همین دستگاه موجود باشد؛ نام و شماره به‌تنهایی کافی نیست." });
    }

    const email = emailFor(phone);
    const { data: createdUser, error: createError } = await admin.auth.admin.createUser({
      email,
      password: pin,
      email_confirm: true,
      user_metadata: { phone_login: true, name, phone }
    });
    if (createError || !createdUser.user) {
      const { data: racedProfile, error: racedLookupError } = await findProfile(admin, phone);
      if (racedLookupError) return respond(500, { error: "بررسی حساب پس از درخواست هم‌زمان ناموفق بود." });
      if (racedProfile) return respond(409, { error: "این شماره قبلاً ثبت شده است؛ با شماره و PIN وارد شوید." });

      // بازیابی محدود حساب نیمه‌ساخته: فقط اگر همین PIN واقعاً حساب Auth متناظر
      // با همین شماره را وارد کند و metadata نیز مالکیت phone-login را تأیید کند.
      // هیچ رمز عبوری بازنشانی نمی‌شود و حساب/پروفایل دیگری تغییر یا حذف نمی‌شود.
      const { data: orphanSignIn, error: orphanSignInError } = await auth.auth.signInWithPassword({ email, password: pin });
      const orphanUser = orphanSignIn && orphanSignIn.user;
      const metadata = orphanUser && orphanUser.user_metadata ? orphanUser.user_metadata : {};
      if (!orphanSignInError && orphanSignIn && orphanSignIn.session && orphanUser &&
          orphanUser.email === email && metadata.phone_login === true && metadata.phone === phone) {
        const { data: byId, error: byIdError } = await findProfileById(admin, orphanUser.id);
        if (byIdError) return respond(500, { error: "بررسی پروفایل حساب نیمه‌ساخته ناموفق بود؛ حساب حفظ شده است." });
        let recoveredProfile = null;
        if (byId) {
          if (byId.role !== "user" || (byId.phone && byId.phone !== phone)) {
            return respond(409, { error: "حساب موجود با این شماره قابل بازیابی خودکار نیست؛ هیچ داده‌ای تغییر نکرد." });
          }
          const { data: updated, error: updateError } = await admin.from("profiles")
            .update({ name: byId.name || name, phone, role: "user", registered_at: byId.registered_at || new Date().toISOString() })
            .eq("id", orphanUser.id).select("id,name,phone,role,registered_at").single();
          if (updateError || !updated) return respond(500, { error: "تکمیل پروفایل حساب نیمه‌ساخته ناموفق بود؛ حساب حفظ شده است." });
          recoveredProfile = updated;
        } else {
          const { data: inserted, error: insertError } = await admin.from("profiles").insert({
            id: orphanUser.id, name: String(metadata.name || name).trim().slice(0, 100),
            phone, role: "user", registered_at: new Date().toISOString()
          }).select("id,name,phone,role,registered_at").single();
          if (insertError || !inserted) return respond(500, { error: "حساب احراز هویت تأیید شد اما تکمیل پروفایل ناموفق بود؛ حساب حذف نشده است." });
          recoveredProfile = inserted;
        }
        return respond(200, { created: false, recovered: true, user: { id: orphanUser.id }, session: orphanSignIn.session, profile: recoveredProfile });
      }
      return respond(409, { error: "حساب احراز هویت از قبل وجود دارد اما با این PIN تأیید نشد؛ هیچ حسابی بازنشانی یا حذف نشد." });
    }

    // A database trigger may have created the profile already. Reuse/update that same row;
    // never delete users or profiles as a cleanup side effect.
    const { data: profileById, error: profileByIdError } = await findProfileById(admin, createdUser.user.id);
    if (profileByIdError) return respond(500, { error: "بررسی پروفایل تازه‌ساخته‌شده ناموفق بود." });

    let profile: Record<string, any> | null = null;
    if (profileById) {
      const { data: updated, error: updateError } = await admin.from("profiles")
        .update({ name, phone, role: "user", registered_at: profileById.registered_at || new Date().toISOString() })
        .eq("id", createdUser.user.id)
        .select("id,name,phone,role,registered_at")
        .single();
      if (updateError || !updated) return respond(500, { error: "حساب ساخته شد اما تکمیل پروفایل ناموفق بود؛ برای جلوگیری از حذف داده‌ها، حساب حفظ شد." });
      profile = updated;
    } else {
      const { data: inserted, error: insertError } = await admin.from("profiles").insert({
        id: createdUser.user.id, name, phone, role: "user", registered_at: new Date().toISOString()
      }).select("id,name,phone,role,registered_at").single();
      if (insertError || !inserted) return respond(500, { error: "حساب احراز هویت ساخته شد اما ذخیره پروفایل ناموفق بود؛ هیچ داده‌ای حذف نشد." });
      profile = inserted;
    }

    const { data: signed, error: signError } = await auth.auth.signInWithPassword({ email, password: pin });
    if (signError || !signed.session || !signed.user || signed.user.id !== profile.id) {
      return respond(500, { error: "حساب ثبت شد اما ایجاد نشست ورود ناموفق بود؛ دوباره تلاش کنید." });
    }
    const loginAt = new Date().toISOString();
    const { data: updatedProfile, error: lastLoginError } = await admin.from("profiles")
      .update({ last_login_at: loginAt, updated_at: loginAt }).eq("id", profile.id)
      .select("id,name,phone,role,registered_at,last_login_at").single();
    if (lastLoginError || !updatedProfile) return respond(500, { error: "حساب ثبت شد اما ثبت زمان آخرین ورود ناموفق بود؛ با شماره و PIN وارد شوید." });
    return respond(200, { created: true, user: { id: signed.user.id }, session: signed.session, profile: updatedProfile });
  } catch (error) {
    console.error("phone-pin-auth failed:", error instanceof Error ? error.message : "unknown");
    return respond(500, { error: "خطای داخلی سرور؛ درخواست تأیید نشد." });
  }
});

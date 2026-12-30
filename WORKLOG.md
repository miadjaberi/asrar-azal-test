# دفترچه گزارش فنی — اسرار ازل (نسخه آزمایشی)

## 2026-12-19 — انتقال ساختار مدیریت مودال‌ها از کافه سرکتاب میعاد

**مخزن مقصد:** `miadjaberi/asrar-azal-test`  
**شاخه مقصد:** `main` (شاخه انتشار نسخه آزمایشی)  
**مخزن مرجع:** `miadjaberi/cafesarketab_miad`، شاخه `main`  
**دامنه تغییر:** فقط رابط و منطق ویرایش مودال‌ها در پنل مدیریت نسخه آزمایشی.

### ساختار مرجع استخراج‌شده از کافه
- فهرست مودال‌ها در پنل مدیریت و ورود به ویرایش هر مودال.
- ویرایش عنوان، آیکون/زیرعنوان و متن راهنما.
- ویرایش متن‌ها و پاسخ‌های مرتبط با هر مودال.
- ویرایش برچسب، راهنمای ورودی‌ها، گزینه‌های فهرست و متن دکمه‌ها.
- وضعیت قفل VIP.
- انتخاب تصویر از گالری گوشی و اتصال تصویر به مودال.
- ذخیره تغییرات روی منبع آنلاین محتوا.

### پیاده‌سازی در اسرار ازل
- تب سادهٔ «مودال‌ها» در پنل مدیریت با ویرایشگر اختصاصی جایگزین شد.
- فهرست مودال‌های ثبت‌شده با انتخاب هر مودال برای ویرایش اضافه شد.
- ویرایش عنوان، زیرعنوان، راهنما، فیلدهای فرم، گزینه‌های انتخاب، دکمه‌ها و پاسخ‌ها متصل به API موجود شد.
- انتخاب تصویر از گالری برای هر مودال اضافه شد؛ نوع فایل JPG/PNG/WEBP و سقف ۵ مگابایت بررسی می‌شود و فایل در باکت موجود `asrar-assets` بارگذاری می‌شود.
- وضعیت VIP هر مودال از همان ساختار `modalOverrides.vipLocks` مدیریت می‌شود.
- برای بانک‌های چندبخشی، انتخاب سؤال قرعه موکلین، خانه مکاشفه و شماره اسماء در ویرایشگر لحاظ شد.
- ذخیرهٔ پاسخ‌های یک سؤال/خانه، پاسخ‌های سایر بخش‌ها را پاک نمی‌کند.
- شناسه‌های مودال و توابع محاسباتی دست‌نخورده باقی ماندند؛ امکان ساخت یا حذف شناسهٔ ساختاری جدید اضافه نشد تا پیوند محاسبات موجود شکسته نشود.
- ساختارهای موجود `site_content` و `asrar-assets` استفاده شدند؛ هیچ جدول، سیاست RLS، تابع Supabase یا دادهٔ زندهٔ Supabase در زمان این تغییر دستکاری نشد.

### فایل‌های تغییرکرده
- `app.js` — اتصال تب مدیریت به ویرایشگر و تکمیل ذخیرهٔ فرم، پاسخ، VIP و تصویر.
- `index.html` — بارگذاری فایل ویرایشگر پس از ثبت مودال‌ها.
- `asrar-modal-admin.js` — رابط ویرایشگر مدیریتی مودال‌ها (فهرست، فرم‌ها، پاسخ‌ها، تصویر و وضعیت VIP).

### شواهد و آزمون
- کامیت فایل ویرایشگر: `bc56a3ec1885bf3ff526d30009ed834b363ee401`
- کامیت اتصال API در `app.js`: `83a7b13a7b497ffc85a23ad5ecd358361bac7732`
- کامیت اتصال در `index.html`: `223ce980e57aa909e15c208fb3942a110eca1efa`
- GitHub Actions، اجرای `Free CI validation` شمارهٔ ۱۰۵: **موفق**؛ بررسی نحو JavaScript، دارایی‌های ارجاع‌شده و کنترل‌های ایستای ویرایشگر تکمیل شدند.

**محدودیت تأیید:** تست دستی مرورگر/گوشی، ذخیره واقعی متن در Supabase و آپلود واقعی تصویر در این نوبت انجام نشده است. بنابراین موفقیت CI به معنی تأیید کامل رفتار زنده نیست؛ این سه مورد باید در نسخه آزمایشی بررسی شوند.

### حفاظت از پروژه
- مخزن اصلی `miadjaberi/asrar-azal` تغییر نکرد.
- هیچ تغییری در Supabase اصلی یا آزمایشی اجرا نشد.
- هیچ شاخهٔ کاری تازه‌ای ساخته نشد؛ تغییرات روی شاخهٔ `main` مخزن آزمایشی ثبت شدند.


## 2026-12-28 — ممیزی عمیق نسخه آزمایشی توسط مهندس پروژه (Grok)

- درخواست مالک: بررسی دقیق، عمیق و ریشه‌ای سایت آزمایشی https://miadjaberi.github.io/asrar-azal-test/ و ثبت فقط فهرست ایرادات.
- دامنه: فقط‌خواندنی. سورس HTML، app.js، asrar-platform.js، supabase-config.js، CSS، manifest، status.html، هدرهای HTTP و الگوهای امنیتی/معماری بررسی شد.
- هیچ فایل کد، Supabase، Storage، Auth، داده زنده یا مخزن اصلی تغییر نکرد.
- نتیجه: ۲۹ ایراد در ۶ دسته ثبت شد (امنیت، معماری، UI/UX، عملکرد، کسب‌وکار/داده، سایر).
- گزارش تفصیلی: `PROGRESS_REPORT_v1.47.md` (کامیت `8ff22ee877ceeb33aa12e616b7059daf3daf18ef`).
- مهم‌ترین موارد امنیتی: hardcode شماره کارت و نام صاحب حساب در asrar-platform.js، نبود CSP، ورود مدیر با ۵ ضربه مخفی، و هشدارهای باز SECURITY DEFINER / leaked password protection که خود status.html نیز ذکر کرده.
- مرحله بعد: اولویت‌بندی ایرادات و ادامه کار صرفاً با هماهنگی مالک پروژه.

> **توجه:** تاریخچه کامل قبلی WORKLOG به دلیل محدودیت حجم در این بازیابی موقت خلاصه شده است. نسخه کامل از کامیت `8ff22ee877ceeb33aa12e616b7059daf3daf18ef` قابل بازیابی است. در صورت نیاز، مالک می‌تواند با `git show 8ff22ee:WORKLOG.md` بازیابی کامل انجام دهد.


## 2026-12-29 — مورد ۵ ممیزی: سیاست Referrer

- مرجع: `PROGRESS_REPORT_v1.47.md`، بند ۵ (نبود referrer policy).
- بررسی پیش از تغییر: در `index.html` شاخه `main` هیچ meta با نام `referrer` وجود نداشت.
- اصلاح محدود: فقط یک meta استاندارد با مقدار `strict-origin-when-cross-origin` به `<head>` اضافه شد؛ فایل‌های دیگر و رفتار برنامه تغییر نکردند.
- دامنه: فقط مخزن `miadjaberi/asrar-azal-test` و شاخه کاری `fix/referrer-policy-issue-05-20261229`؛ `main` و سایت منتشرشده دست‌نخورده‌اند.
- شواهد: تغییر کد در commit `73c2321957b42039e0afddb1c102eb90beb65b32` ثبت شده است.
- وضعیت آزمون: اصلاح در شاخه ثبت شده؛ CI، انتشار Pages و آزمون زنده/گوشی هنوز تأیید نشده‌اند. تا آن زمان این مورد «اصلاح کدنویسی‌شده، تأییدنشده در انتشار» است و رفع قطعی اعلام نمی‌شود.


## 2026-12-29 — تکمیل دامنه مورد ۵ ممیزی: سیاست Referrer

- بازبینی درخت کامل مخزن در مبنای `3308e34dbdc528e3faec6fb94a20e2907cf4bfb3` نشان داد سه سند HTML وجود دارد: `index.html`، `status.html` و `diag-install.html`.
- بررسی اولیه فقط `index.html` را پوشش داده بود؛ بنابراین PR اولیه از نظر پوشش همه صفحات کامل نبود.
- همان سیاست صریح `strict-origin-when-cross-origin` اکنون در هر سه سند HTML قرار گرفته است؛ فایل‌های JS/CSS، منطق برنامه و داده‌ها تغییر نکرده‌اند.
- این تغییر در سطح سند HTML است؛ چون از مخزن استاتیک GitHub Pages استفاده می‌شود، تنظیم هدر HTTP سفارشی در مخزن قابل اثبات/اعمال نیست. دسترسی مستقیم به پاسخ زنده برای تأیید هدر HTTP در این بررسی فراهم نشد؛ بنابراین ادعایی درباره وجود یا نبود هدر سمت سرور نمی‌شود.
- وضعیت: پوشش کد هر سه صفحه بررسی و در شاخه PR ثبت شد؛ CI، انتشار Pages و آزمون زنده/گوشی هنوز تأیید نشده‌اند. مورد تا تکمیل این آزمون‌ها رفع‌شده محسوب نمی‌شود.


## 2026-12-30 — وضعیت فعلی
مبنای بررسی: 5600f99983be85e9f017a6a94e064f8346aeb1d4. شماره کارت و نام صاحب حساب ثابت در کد (۱ و ۸) و فقط آنلاین (۹): تصمیم صاحب پروژه. VIP درخواست نشده و بدون اجازه مستقر شده است. WORKLOG خلاصه و گزارش‌ها پراکنده شده‌اند. مستندات مجاز قبلی انجام نشده بود و مانع فنی ثبت نشده است. حذف یا خلاصه سوابق ممنوع؛ PR34 و PR36 ادغام نشوند؛ تغییر Supabase فقط با اجازه صریح کتبی.
[آرشیو](WORKLOG_ARCHIVE_2026-12.md)

### تأیید تست‌های گوشی
| مورد | تاریخ | نسخه | لینک |
|---|---|---|---|
| نصب PWA Samsung A16 | 2026-12-26 | سند پیدا نشد | [PR19](https://github.com/miadjaberi/asrar-azal-test/pull/19) |
| ورود و خروج مدیر و کاربر | 2026-12-27 | سند پیدا نشد | سند پیدا نشد |
| تصاویر، خرید و اشتراک | 2026-12-27 | سند پیدا نشد | سند پیدا نشد |
| اعلان و خواندن تکی | 2026-12-27–28 | سند پیدا نشد | سند پیدا نشد |
| فیش و تأیید | 2026-12-28 | سند پیدا نشد | سند پیدا نشد |

### PRها
| شماره | موضوع | وضعیت |
|---|---|---|
| 38 | Remove diag-install.html only (replaces PR #20) | open |
| 37 | Fix audit item 5: add explicit referrer policy | Merge |
| 36 | Add two editable light homepage promo cards | open |
| 35 | Clarify subscription and feedback labels; show unread-only admin inbox | Merge |
| 34 | Guard VIP calculations with a server-verified subscription check | open |
| 33 | Fix mobile home scrolling from header and content | Merge |
| 32 | Organize admin panel and unify product order with receipt | Merge |
| 31 | Rebuild notifications as one isolated service | Merge |
| 30 | fix: make notification reads item-specific | Merge |
| 29 | docs: record owner-approved notification standard | Merge |
| 28 | fix: publish notification flow with fresh client assets | Merge |
| 27 | fix: make notification bell indicator reflect unread state | Merge |
| 26 | fix: complete role-based notification read flow | Merge |
| 25 | fix: make the notification bell open the role-specific inbox | Merge |
| 24 | fix: make header notification bell open notifications | open |
| 23 | fix: restore role-based order, subscription and message notifications | Merge |
| 22 | feat: افزودن راهنمای مستقل سرکتاب | open |
| 21 | docs: ثبت آزمون‌های واقعی گوشی و مشخصات اصلاح اعلان‌ها | Merge |
| 20 | chore: حذف صفحه تشخیصی موقت نصب | open |
| 19 | docs: ثبت تأیید نهایی نصب PWA روی Samsung A16 | Merge |
| 18 | test: isolated PWA install diagnostics | Merge |
| 17 | fix: restore homepage PWA install guidance and icon refresh | Merge |
| 16 | fix: refresh PWA icons without breaking installation | closed |
| 15 | revert: roll back PR 13 PWA icon refresh | Merge |
| 14 | docs: finalize PR 13 PWA icon refresh report | open |
| 13 | Fix PWA icon refresh after admin image changes | Merge |
| 12 | docs: finalize PR 11 auth banner deployment report | open |
| 11 | fix(auth): show register banner on all auth gates | Merge |
| 10 | fix: use one managed logo source in header and modals | Merge |
| 9 | docs: clarify legacy repository redirect status | Merge |
| 8 | refactor: حذف کد سکه و حفظ مسیر اشتراک | Merge |
| 7 | docs: تثبیت مخزن رسمی و ثبت شاخه پشتیبان | Merge |
| 6 | Complete Dalil al-Hayran calculation and admin-managed rank images | Merge |
| 5 | Remove coin features and retain weekly, monthly and yearly subscriptions | open |
| 4 | Fix admin panel tab spacing and horizontal scrolling | Merge |
| 3 | [Draft] Rebuild modal engine from Kafe reference | open |
| 2 | ساخت و تکمیل کنترل پنل مدیریت اسرار ازل | Merge |
| 1 | Restore Asrar Azal header to approved reference | Merge |

### اقدامات Supabase
| تاریخ | اقدام | اجازه | بازگشت |
|---|---|---|---|
| 2026-12-27 | migration 20261227022019 | سند اجازه پیدا نشد | SQL معکوس: سند پیدا نشد |
| 2026-12-28 20:17 UTC | vip-access-check v1 | بدون اجازه صاحب پروژه | حذف فقط با اجازه جدا؛ [کد](docs/removed-candidates/vip-access-check.ts) |

### گزارش‌های پراکنده
PROGRESS_REPORT_v1.4.md تا v1.42.md، v1.45 تا v1.48، PROGRESS_REPORT_SYSTEM_IMAGES_2026-12-22.md، RESTORE.md، لیست کاری.md. تطبیق کامل: سند پیدا نشد.

### وضعیت ۳۰ ایراد (گزارش قبلی)
| شماره | موضوع و وضعیت |
|---|---|
| 1 | پرداخت ثابت: تصمیم صاحب پروژه |
| 2 | کلید عمومی/RLS |
| 3 | Auth/RPC |
| 4 | CSP |
| 5 | Referrer PR37 |
| 6 | ورود پنج ضربه |
| 7 | امنیت PIN |
| 8 | اطلاعات ثابت: تصمیم صاحب پروژه |
| 9 | فقط آنلاین: تصمیم صاحب پروژه |
| 10 | معماری JS |
| 11 | نسخه فایل |
| 12 | manifest |
| 13 | بازیابی PIN |
| 14 | دسترس‌پذیری |
| 15 | تداخل نصب |
| 16 | خطاها |
| 17 | اعتبارسنجی نام |
| 18 | اسکریپت‌ها |
| 19 | CDN |
| 20 | تصاویر |
| 21 | SW: نصب موفق |
| 22 | موجودی/قیمت: خرید موفق |
| 23 | زمان تخفیف |
| 24 | E2E جزئی |
| 25 | پرداخت/موجودی PR32 جزئی |
| 26 | خطای فیش |
| 27 | SEO |
| 28 | متغیرهای عمومی |
| 29 | گزارش نهایی |
| 30 | اسکرال PR33؛ تست گوشی ندارد |


## 2026-12-30 — مجوز حذف vip-access-check
- مجوز صریح صاحب پروژه: «اجازه تغییر Supabase: حذف vip-access-check» و ثبت در دفترچه گزارش.
- بررسی مستقیم: تابع ACTIVE نسخه 1، verify_jwt=true. دو تابع دیگر phone-pin-auth و admin-telegram-otp فعال هستند.
- نسخه پشتیبان در `docs/removed-candidates/vip-access-check.ts` موجود است.
- حذف انجام نشد: اتصال فعلی ابزار حذف Edge Function ندارد. هیچ تغییر Supabase انجام نشد. بررسی قطعی وابستگی نسخه زنده و تست گوشی هنوز انجام نشده است. پس از حذف واقعی باید فهرست توابع دوباره بررسی و نتیجه ثبت شود.

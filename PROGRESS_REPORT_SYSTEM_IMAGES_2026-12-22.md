# گزارش نهایی بخش «مدیریت تصویر سیستم» — ۱۴۰۵/۱۰/۰۱

## دامنه و اصل معماری
این گزارش فقط مربوط به مخزن آزمایشی `miadjaberi/asrar-azal-test` و شاخه `main` است. تنظیمات هر تصویر در بخش مالک خودش باقی می‌ماند؛ این تب فقط هفت دارایی سراسری سیستم را مدیریت می‌کند. هیچ بازسازی از صفر انجام نشده است.

## هفت جایگاه مصوب
1. بنر ثبت‌نام — `systemImages.registerBanner`
2. لوگوی هدر — `brand.logo`
3. تصویر اسلاید اول صفحه اصلی — `banners[0].img`
4. تصویر اسلاید دوم صفحه اصلی — `banners[1].img`
5. تصویر اسلاید سوم صفحه اصلی — `banners[2].img`
6. تصویر اسلاید چهارم صفحه اصلی — `banners[3].img`
7. آیکون برنامه — `systemImages.appIcon`

هر جایگاه انتخاب از گالری، پیش‌نمایش و ذخیره گروهی دارد. حذف تصویر، اتصال آن را از جایگاه جدا می‌کند و فایل موجود را خودکار از Storage پاک نمی‌کند.

## بسته پنج‌فایلی آیکون، مطابق مرجع کافه
با انتخاب و ذخیره آیکون، مرورگر مدیر پنج PNG آماده می‌کند و در باکت موجود `asrar-assets` در مسیرهای پایدار زیر بارگذاری می‌کند:
- `system/app-icon-192.png` — ۱۹۲×۱۹۲
- `system/app-icon-512.png` — ۵۱۲×۵۱۲
- `system/app-icon-maskable-512.png` — ۵۱۲×۵۱۲ با حاشیه امن maskable
- `system/apple-touch-icon.png` — ۱۸۰×۱۸۰
- `system/favicon.png` — ۱۲۸×۱۲۸

Manifest سه فایل ۱۹۲، ۵۱۲ و maskable را برای نصب PWA معرفی می‌کند؛ لینک‌های favicon و Apple نیز به دو فایل آماده وصل هستند. با حذف آیکون سفارشی، تولید بسته از لوگوی پیش‌فرض برنامه انجام می‌شود.

## اصلاح تکمیلی این نوبت
- شماره‌گذاری هفت جایگاه به ترتیب ۱ تا ۷ اصلاح شد.
- توضیح کنار جایگاه هفتم اکنون ابعاد هر پنج فایل تولیدی را روشن می‌کند.
- کامیت اصلاح: `2c0733fbed07552a160ad1e586bc7f89f26bb878`.

## اعتبارسنجی و انتشار
- GitHub Actions / Free CI، اجرای #131: **موفق**.
  https://github.com/miadjaberi/asrar-azal-test/actions/runs/50955978167
- انتشار GitHub Pages برای همین کامیت: در زمان ثبت این گزارش هنوز در حال انتظار/تکمیل است؛ تا مشاهده نتیجه موفق، انتشار این اصلاح را نهایی‌شده اعلام نمی‌کنیم.
- نسخه آزمایشی: https://miadjaberi.github.io/asrar-azal-test/?v=2c0733fbed07552a160ad1e586bc7f89f26bb878

## مواردی که هنوز تأیید عملیاتی نشده‌اند
- انتخاب تصویر واقعی از گالری مدیر، ذخیره در پنل و مشاهده موفقیت هر پنج فایل در Supabase Storage در این نوبت قابل آزمون مستقیم نبود.
- نصب واقعی PWA روی گوشی و به‌روزرسانی آیکون روی دستگاه آزمایش نشده است. نشان کوچک Chrome روی میان‌بر Android به‌تنهایی اثبات خرابی فایل آیکون نیست؛ باید تفاوت «افزودن میان‌بر» با «نصب برنامه» در Chrome بررسی شود.
- CI فقط ساختار و اتصال‌های کد را بررسی می‌کند و جایگزین آزمون واقعی Storage و گوشی نیست.

## حفاظت از محیط‌ها
- فقط مخزن آزمایشی `asrar-azal-test` تغییر کرده است.
- مخزن اصلی `asrar-azal` و مخزن کافه تغییر نکرده‌اند.
- هیچ جدول، باکت، policy، تابع یا داده‌ای در Supabase تغییر داده نشده است.
- شاخهٔ جدیدی ساخته نشده است.


## تکمیل فنی و اصلاح ثبت PWA — ۱۴۰۵/۱۰/۰۱

- بازبینی فایل‌های واقعی نشان داد Service Worker دوبار ثبت می‌شد: یک‌بار در `index.html` و یک‌بار در `app.js`. ثبت تکراری از `index.html` حذف شد و ثبت اصلیِ دارای scope مشخص در `app.js` باقی ماند. این یک نقص واقعی بود و اصلاح شد.
- ثبت Service Worker به‌تنهایی آیکون نصب را تعیین نمی‌کند؛ آیکون نصب از سه ورودی Manifest می‌آید و favicon و Apple touch icon از لینک‌های صفحه استفاده می‌کنند. هر پنج خروجی همچنان از یک تصویر انتخابی در پنل تولید می‌شوند.
- برنامه، وب‌اپ PWA آنلاین است، نه فایل APK اندروید. نصب مستقل از گزینهٔ «نصب برنامه / Install app» در Chrome انجام می‌شود؛ «افزودن میان‌بر / Add to Home screen» ممکن است میان‌بری با نشان Chrome بسازد. نشان Chrome روی میان‌بر، به‌تنهایی خرابی تصویر تولیدشده را ثابت نمی‌کند.
- آیکون برنامه‌ای که قبلاً نصب شده ممکن است توسط Android/Chrome نگه‌داری شود؛ برای دیدن تصویر جدید، در صورت به‌روزرسانی‌نشدن، حذف نسخهٔ نصب/میان‌بر قبلی و نصب دوباره پس از ذخیرهٔ تصویر لازم است.
- هیچ دکمهٔ نصب اختصاصی یا APK جدیدی به دامنهٔ این بخش اضافه نشد؛ تمرکز این کار، تکمیل زنجیرهٔ تصویر انتخابی تا پنج فایل آیکون و ارجاع‌های وب است.
- اصلاح ثبت تکراری در کامیت `668ea7b49f396ef1bd3fb14d0d368aa1938b177b` انجام شد. آزمون CI و انتشار Pages برای این کامیت باید موفق شوند و سپس آزمون واقعی انتخاب تصویر/Storage/گوشی همچنان به تأیید کاربر نیاز دارد.
## تکمیل مسیر نصب مستقل PWA — ۱۴۰۵/۱۰/۰۲

- در `app.js` رویداد استاندارد `beforeinstallprompt` ثبت و نگه‌داری می‌شود و دکمهٔ «نصب برنامه» فقط هنگام آماده‌بودن نصب واقعی Chrome نمایش داده می‌شود.
- لمس دکمه، پنجرهٔ بومی نصب PWA را اجرا می‌کند؛ نتیجهٔ نصب و رویداد `appinstalled` نیز مدیریت می‌شود. در حالت نصب‌شدهٔ مستقل، دکمه نمایش داده نمی‌شود.
- نسخهٔ فایل اسکریپت در `index.html` به `app.js?v=90` افزایش یافت.
- کامیت نهایی کد: `965efde9e599fcc3a2e06d56a62ba520c2e2faff`.
- اجرای GitHub Pages برای این کامیت: مراحل build و deploy موفق‌اند: https://github.com/miadjaberi/asrar-azal-test/actions/runs/51214523097
- CI روی کامیت میانی `716bfffb` به‌علت تکرار شناسهٔ انتخابگر `$` شکست خورد؛ تکرار در کامیت نهایی اصلاح شد. برای کامیت نهایی هنوز نتیجهٔ اجرای CI مستقل ثبت نشده است.
- نصب واقعی روی گوشی و حذف نشان Chrome از میان‌بر قبلی از راه دور قابل تأیید نیست؛ باید میان‌بر قبلی حذف و برنامه از دکمهٔ جدید «نصب برنامه» نصب شود.
- فقط مخزن آزمایشی تغییر کرد؛ مخزن اصلی و Supabase دست‌نخورده ماندند.


## 2026-12-23 — Startup regression
User confirmed successful native Chrome installation and clean icon, but frozen/incomplete content in both browser and installed app. Found duplicate `$` declaration on app.js line 1; restored `$$` for querySelectorAll in 5dc21909374b61da0626960ed8733f5b5e7078e4 and bumped app.js asset version to 91 in 4e471291d727afdb8476345af5c05d3d636716b4. Device rendering, image loading and deployment verification remain pending. No production or database changes.

### Verification follow-up
CI run 51407429950 completed successfully for 4e471291d727afdb8476345af5c05d3d636716b4, including JavaScript syntax, referenced assets, admin media/modal wiring and system image manager checks. Pages run 51407449309 succeeded for ef9b30a5f4fbab16cb3ea0c6fa9e66f49a4dfa85. Direct live browser verification blocked by DNS/network access in the available runtime; image rendering and installed-app responsiveness are not yet independently verified. Do not mark full closure until runtime verification.

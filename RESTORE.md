# بازیابی فوری app.js و asrar-platform.js

در کامیت اشتباه فایل‌های JS خالی شدند. بازیابی:

```bash
git checkout da33a64ae16e5fe94211d40e3a22a70af630c3f1 -- app.js asrar-platform.js
git add app.js asrar-platform.js
git commit -m "restore JS from da33a64"
git push
```

یا در GitHub: History هر فایل → انتخاب کامیت da33a64 → Restore.

index.html اصلاح‌شده (حذف حساب تکراری هدر) و SQL موجودی محصولات سالم‌اند.

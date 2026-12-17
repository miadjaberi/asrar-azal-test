-- فقط برای آزمون فروشگاه روی پروژه مشترک
-- موجودی همه محصولات فعال را برای تست روی ۱۰ می‌گذارد
-- سایت اصلی را خراب نمی‌کند؛ فقط عدد stock را عوض می‌کند

UPDATE public.asrar_products
SET stock = 10,
    updated_at = now()
WHERE is_active = true
  AND COALESCE(stock, 0) = 0;

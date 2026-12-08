-- آزمایشی: تعرفه‌ها و بسته‌های نمونه برای تکمیل جریان سکه در محیط تست.
-- این مقادیر قیمت تجاری نهایی نیستند و از پنل مدیریت قابل تغییرند.
insert into public.asrar_modal_costs (modal_key,title,coin_cost,is_active,updated_at)
values
 ('modal_0','سبب القادم',2,true,now()),
 ('modal_1','ازدواج یا جدایی',3,true,now()),
 ('modal_2','عاقبت ازدواج',3,true,now()),
 ('modal_3','سن ازدواج',2,true,now()),
 ('modal_4','طالع‌بینی چینی ازدواج',2,true,now()),
 ('modal_5','محبت زن به مرد',2,true,now()),
 ('modal_6','صحت کلام',2,true,now()),
 ('modal_7','علت بیماری',2,true,now()),
 ('modal_8','علت بیماری ۱۲تایی',4,true,now()),
 ('modal_9','شفای بیمار',2,true,now()),
 ('modal_10','شراکت تجاری',3,true,now()),
 ('modal_11','دوست یا دشمن',2,true,now()),
 ('modal_12','آمدن غایب',2,true,now()),
 ('modal_13','بخت و اقبال',2,true,now()),
 ('modal_14','ستاره طالع',2,true,now()),
 ('modal_15','محاسبه ابجد',1,true,now()),
 ('modal_16','ماشین حساب ساده',1,true,now()),
 ('modal_17','ماشین حساب پیشرفته',1,true,now()),
 ('modal_18','دلیل الحیران',3,true,now()),
 ('modal_19','رمل امام علی (۴۶ سؤال)',5,true,now()),
 ('modal_20','همزاد قرین (۲۸ نتیجه)',4,true,now()),
 ('modal_21','مکاشفه موکلین (۱۶ خانه)',4,true,now()),
 ('modal_22','استخراج موکل',3,true,now()),
 ('modal_23','اسماء الحسنی',2,true,now()),
 ('modal_24','طلسمساز وفق (بخش ۱ و ۲)',5,true,now())
on conflict (modal_key) do update set
 title=excluded.title, coin_cost=excluded.coin_cost, is_active=excluded.is_active, updated_at=now();

insert into public.asrar_coin_packages
 (title,description,coins,bonus_coins,price,currency,is_active,sort_order)
select v.title,v.description,v.coins,v.bonus_coins,v.price,'IRT',true,v.sort_order
from (values
 ('آزمایشی کوچک','بسته نمونه برای آزمایش جریان خرید؛ مبلغ و تعداد سکه از پنل مدیریت قابل تغییر است.',100::bigint,0::bigint,10000::numeric,1),
 ('آزمایشی متوسط','بسته نمونه برای آزمایش کیف پول و درخواست خرید؛ قیمت نهایی نیست.',250::bigint,25::bigint,20000::numeric,2),
 ('آزمایشی ویژه','بسته نمونه برای آزمایش سکه هدیه و تأیید مدیر؛ قیمت نهایی نیست.',500::bigint,75::bigint,35000::numeric,3),
 ('آزمایشی بزرگ','بسته نمونه برای آزمون کامل خرید سکه؛ قیمت نهایی نیست.',1000::bigint,200::bigint,60000::numeric,4)
) as v(title,description,coins,bonus_coins,price,sort_order)
where not exists (
 select 1 from public.asrar_coin_packages p where p.title=v.title
);

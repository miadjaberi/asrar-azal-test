update public.asrar_modal_costs set title = case modal_key
 when 'modal_0' then 'سبب القادم'
 when 'modal_1' then 'محبت زن به مرد'
 when 'modal_2' then 'راستگو و شفای بیمار'
 when 'modal_3' then 'دوست، دشمنی، تجاری'
 when 'modal_4' then 'علت بیماری ۱۲تایی'
 when 'modal_5' then 'علت بیماری'
 when 'modal_6' then 'آمدن غایب'
 when 'modal_7' then 'بخت و اقبال'
 when 'modal_8' then 'ستاره طالع'
 when 'modal_9' then 'عاقبت ازدواج'
 when 'modal_10' then 'ماشین حساب و ابجد'
 when 'modal_11' then 'دلیل الحیران'
 when 'modal_12' then 'رمل امام علی (۴۶ سؤال)'
 when 'modal_13' then 'همزاد قرین (۲۸ نتیجه)'
 when 'modal_14' then 'مکاشفه موکلین (۱۶ خانه)'
 when 'modal_15' then 'ستاره چینی'
 when 'modal_16' then 'استخراج موکل'
 when 'modal_17' then 'اسماء الحسنی'
 when 'modal_18' then 'طلسمساز وفق (بخش ۱ و ۲)'
 when 'modal_19' then 'سن ازدواج'
 else title end
where modal_key in ('modal_0','modal_1','modal_2','modal_3','modal_4','modal_5','modal_6','modal_7','modal_8','modal_9','modal_10','modal_11','modal_12','modal_13','modal_14','modal_15','modal_16','modal_17','modal_18','modal_19');

update public.asrar_modal_costs set is_active=false where modal_key in ('modal_20','modal_21','modal_22','modal_23','modal_24');

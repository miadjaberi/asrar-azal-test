insert into public.asrar_modal_costs(modal_key,title,coin_cost,is_active)
values ('request_display','نمایش درخواست',3,true)
on conflict (modal_key) do update
set title=excluded.title, coin_cost=excluded.coin_cost, is_active=excluded.is_active, updated_at=now();
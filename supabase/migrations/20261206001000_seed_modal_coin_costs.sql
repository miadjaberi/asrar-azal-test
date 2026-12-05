insert into public.asrar_modal_costs(modal_key,title,coin_cost,is_active)
select 'modal_'||g::text,'ابزار تخصصی '||(g+1)::text,0,true
from generate_series(0,24) as g
on conflict (modal_key) do nothing;
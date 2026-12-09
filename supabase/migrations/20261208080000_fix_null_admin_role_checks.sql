-- Fix NULL-sensitive admin role checks in privileged SECURITY DEFINER functions.
-- A missing app_metadata.role must never pass an IF condition via SQL NULL semantics.
do $migration$
declare
  v_name text;
  v_oid regprocedure;
  v_definition text;
  v_fixed text;
  v_old constant text := $old$(auth.jwt() -> 'app_metadata' ->> 'role') <> 'admin'$old$;
  v_new constant text := $new$(auth.jwt() -> 'app_metadata' ->> 'role') IS DISTINCT FROM 'admin'$new$;
begin
  foreach v_name in array array[
    'asrar_admin_adjust_coins(uuid,bigint,text)',
    'asrar_admin_review_coin_purchase(uuid,text,text)',
    'asrar_admin_set_user_role(uuid,text)'
  ]
  loop
    v_oid := v_name::regprocedure;
    v_definition := pg_get_functiondef(v_oid);
    if position(v_old in v_definition) = 0 then
      raise exception 'Expected admin role check not found in %', v_name;
    end if;
    v_fixed := replace(v_definition,v_old,v_new);
    execute v_fixed;
  end loop;
end
$migration$;

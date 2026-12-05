create or replace function public.asrar_admin_set_user_role(
  p_user_id uuid,
  p_role text
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if auth.uid() is null or (auth.jwt() -> 'app_metadata' ->> 'role') <> 'admin' then
    raise exception 'admin_required' using errcode = '42501';
  end if;
  if p_user_id is null or p_role not in ('user','admin') then
    raise exception 'invalid_role_assignment' using errcode = '22023';
  end if;
  if p_user_id = auth.uid() then
    raise exception 'self_role_change_not_allowed' using errcode = '42501';
  end if;

  update auth.users
  set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || jsonb_build_object('role',p_role)
  where id = p_user_id;
  if not found then
    raise exception 'user_not_found' using errcode = 'P0002';
  end if;

  update public.profiles
  set role = p_role, updated_at = now()
  where id = p_user_id;

  return jsonb_build_object('ok',true,'user_id',p_user_id,'role',p_role,'requires_relogin',true);
end;
$$;

revoke all on function public.asrar_admin_set_user_role(uuid,text) from public, anon;
grant execute on function public.asrar_admin_set_user_role(uuid,text) to authenticated;

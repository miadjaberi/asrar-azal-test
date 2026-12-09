create or replace function public.asrar_create_support_request(p_subject text, p_body text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  actor uuid := auth.uid();
  new_thread uuid;
  clean_subject text := btrim(coalesce(p_subject,''));
  clean_body text := btrim(coalesce(p_body,''));
begin
  if actor is null then
    raise exception 'احراز هویت لازم است.';
  end if;
  if char_length(clean_subject) < 1 or char_length(clean_subject) > 160 then
    raise exception 'موضوع درخواست باید بین ۱ تا ۱۶۰ نویسه باشد.';
  end if;
  if char_length(clean_body) < 1 or char_length(clean_body) > 5000 then
    raise exception 'متن پیام باید بین ۱ تا ۵۰۰۰ نویسه باشد.';
  end if;

  insert into public.asrar_support_threads(user_id, subject)
  values (actor, clean_subject)
  returning id into new_thread;

  insert into public.asrar_support_messages(thread_id, sender_id, is_admin, body)
  values (new_thread, actor, false, clean_body);

  return new_thread;
end;
$$;

revoke all on function public.asrar_create_support_request(text,text) from public, anon;
grant execute on function public.asrar_create_support_request(text,text) to authenticated;

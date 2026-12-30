-- Lets people update their own profile. Run once, after 013.
begin;
create or replace function public.update_my_profile(p_name text, p_role text, p_phone text, p_state text, p_org text)
returns void language sql security definer set search_path = '' as $$
  update public.profiles set name = left(trim(p_name),100), role = nullif(p_role,''), phone = left(p_phone,20),
    state = left(p_state,40), organisation = left(p_org,150), updated_at = now()
  where id = auth.uid() $$;
revoke execute on function public.update_my_profile(text,text,text,text,text) from public, anon;
grant execute on function public.update_my_profile(text,text,text,text,text) to authenticated;
commit;
notify pgrst, 'reload schema';

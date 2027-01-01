-- Run once, after 022. Lets the 4-digit recovery PIN be chosen on the "Forgot PIN?" form.
begin;
create or replace function public.set_recovery_pin(pin text) returns text language plpgsql security definer set search_path = '' as $$
begin
  if pin !~ '^[0-9]{4}$' then return 'Use exactly 4 digits'; end if;
  update public.admin_users set recovery_hash = extensions.crypt(pin, extensions.gen_salt('bf')), recovery_tries = 0
    where user_id = auth.uid() and (unlocked_until > now() or exists (
      select 1 from jsonb_array_elements(coalesce(auth.jwt()->'amr','[]'::jsonb)) a
      where a->>'method' = 'password' and (a->>'timestamp')::bigint > extract(epoch from now()) - 300));
  if not found then return 'Enter your account password first.'; end if;
  return 'ok';
end $$;
revoke execute on function public.set_recovery_pin(text) from public, anon;
grant execute on function public.set_recovery_pin(text) to authenticated;
commit;
notify pgrst, 'reload schema';

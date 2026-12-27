-- Phone, state and organisation at sign-up, plus team roles. Run once, before creating your account.
begin;
alter table public.profiles add column if not exists phone text,
  add column if not exists state text, add column if not exists organisation text;
alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles add constraint profiles_role_check
  check (role in ('founder','team','student','volunteer','organisation','educator','professional','other'));
create or replace function public.handle_new_auth_user()
returns trigger language plpgsql security definer set search_path = '' as $$
declare m jsonb := coalesce(new.raw_user_meta_data, '{}'); requested_role text;
begin
  requested_role := m ->> 'role';
  if requested_role not in ('founder','team','student','volunteer','organisation','educator','professional','other') then requested_role := null; end if;
  insert into public.profiles (id,name,email,role,phone,state,organisation)
  values (new.id, left(coalesce(nullif(trim(coalesce(m->>'name', m->>'full_name')),''), split_part(coalesce(new.email,''),'@',1)),100),
    lower(new.email), requested_role, left(m->>'phone',20), left(m->>'state',40), left(m->>'organisation',150))
  on conflict (id) do update set email = excluded.email;
  return new;
end;
$$;
commit;
notify pgrst, 'reload schema';

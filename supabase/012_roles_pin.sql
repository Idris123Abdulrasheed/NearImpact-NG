-- Master admin, editor roles and dashboard PIN. Change the email below first. Replaces 010.
begin;
create extension if not exists pgcrypto with schema extensions;
alter table public.admin_users add column if not exists role text not null default 'editor',
  add column if not exists sections text[] not null default '{}', add column if not exists pin_hash text,
  add column if not exists tries int not null default 0, add column if not exists locked_until timestamptz,
  add column if not exists unlocked_until timestamptz;
insert into public.admin_users(user_id,role) select id,'master' from auth.users where lower(email)=lower('YOUR_EMAIL_HERE')
  on conflict(user_id) do update set role='master';
do $$ begin if not exists (select 1 from public.admin_users where role='master') then raise exception 'Put your admin email in the script first'; end if; end $$;

create or replace function public.can_manage(s text) returns boolean language sql stable security definer set search_path='' as $$
  select exists(select 1 from public.admin_users where user_id=auth.uid() and unlocked_until>now() and (role='master' or s=any(sections))) $$;

-- First use saves the PIN. Five wrong tries lock it for 15 minutes.
create or replace function public.unlock_admin(pin text) returns text language plpgsql security definer set search_path='' as $$
declare a public.admin_users;
begin
  select * into a from public.admin_users where user_id=auth.uid() for update;
  if a.user_id is null then return 'No admin access'; end if;
  if a.locked_until>now() then return 'Too many tries. Wait 15 minutes.'; end if;
  if pin !~ '^[0-9]{6,12}$' then return 'Use 6 to 12 digits'; end if;
  if a.pin_hash is not null and extensions.crypt(pin,a.pin_hash)<>a.pin_hash then
    update public.admin_users set tries=case when tries>=4 then 0 else tries+1 end,
      locked_until=case when tries>=4 then now()+interval '15 minutes' end where user_id=a.user_id;
    return 'Wrong PIN';
  end if;
  update public.admin_users set pin_hash=coalesce(pin_hash,extensions.crypt(pin,extensions.gen_salt('bf'))),
    tries=0, unlocked_until=now()+interval '1 hour' where user_id=a.user_id;
  return 'ok';
end $$;

-- Only the unlocked master can see or change who is an admin.
create or replace function public.is_master() returns boolean language sql stable security definer set search_path='' as $$
  select exists(select 1 from public.admin_users where user_id=auth.uid() and role='master' and unlocked_until>now()) $$;
create or replace function public.list_admins() returns table(email text, role text, sections text[]) language sql security definer set search_path='' as $$
  select u.email::text, a.role, a.sections from public.admin_users a join auth.users u on u.id=a.user_id where public.is_master() $$;
create or replace function public.set_admin(target text, allowed text[]) returns text language plpgsql security definer set search_path='' as $$
declare uid uuid;
begin
  if not public.is_master() then return 'Only the master admin can do this'; end if;
  select id into uid from auth.users where lower(email)=lower(target);
  if uid is null then return 'That person must sign up first'; end if;
  if exists(select 1 from public.admin_users where user_id=uid and role='master') then return 'The master cannot be changed'; end if;
  if allowed is null then delete from public.admin_users where user_id=uid;
  else insert into public.admin_users(user_id,sections) values(uid,allowed) on conflict(user_id) do update set sections=excluded.sections;
  end if;
  return 'ok';
end $$;
revoke execute on function public.unlock_admin(text), public.list_admins(), public.set_admin(text,text[]) from public, anon;
grant execute on function public.unlock_admin(text), public.list_admins(), public.set_admin(text,text[]) to authenticated;
grant delete on public.projects, public.opportunities to authenticated;

do $$
declare r record; a text;
begin
  for r in select * from (values ('public.projects','projects'),('public.opportunities','opportunities'),
      ('public.site_content','content'),('public.impactmaker_profiles','impactmakers')) v(t,s) loop
    foreach a in array array['insert','update','delete'] loop
      execute format('drop policy if exists admin_code_%s on %s', a, r.t);
      execute format('create policy admin_code_%s on %s as restrictive for %s to authenticated %s (not (select public.is_nearimpact_admin()) or (select public.can_manage(%L)))',
        a, r.t, a, case a when 'insert' then 'with check' else 'using' end, r.s);
    end loop;
  end loop;
  foreach a in array array['insert','update','delete'] loop
    execute format('drop policy if exists admin_code_%s on storage.objects', a);
  end loop;
end $$;
commit;
notify pgrst, 'reload schema';

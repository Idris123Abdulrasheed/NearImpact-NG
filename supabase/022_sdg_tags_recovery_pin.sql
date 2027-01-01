-- Run once, after 021. Gives untagged listings SDG tags and adds the 4-digit recovery PIN.
begin;

-- 1. SDG tags from the words in a listing (up to 3). Tags chosen by a person are never changed.
create or replace function public.guess_sdgs(words text) returns smallint[]
language sql immutable set search_path = '' as $$
  select coalesce(array_agg(g order by g), '{}'::smallint[]) from (
    select v.g::smallint as g from (values
      (1, 4,  '\m(scholar|school|educat|student|universit|training|course|bootcamp|literacy|teach)'),
      (2, 3,  '\m(health|medical|disease|nurs|mental|malaria|vaccin|wellbeing)'),
      (3, 13, '\m(climate|carbon|emission|tree.?plant|reforest)'),
      (4, 5,  '\m(women|woman|girl|gender|female)'),
      (5, 2,  '\m(food|farm|agri|hunger|nutrition)'),
      (6, 6,  '\m(water|sanitation|borehole|hygiene)'),
      (7, 7,  '\m(solar|energy|renewable|electric)'),
      (8, 9,  '\m(tech|innovat|engineer|digital|software|research)'),
      (9, 8,  '\m(job|intern|career|entrepreneur|business|employ|startup)'),
      (10, 14, '\m(ocean|marine|fisher|coast|lagoon|mangrove)'),
      (11, 15, '\m(forest|wildlife|biodiversity|conservation|tree)'),
      (12, 11, '\m(city|cities|urban|waste|recycl|housing)'),
      (13, 16, '\m(peace|justice|governance|human rights|democracy|policy)'),
      (14, 1,  '\m(povert|low.income|livelihood)'),
      (15, 10, '\m(inclusion|disabilit|refugee|inequalit)'),
      (16, 17, '\m(partnership|leadership|network)')
    ) as v(priority, g, pattern)
    where words ~* v.pattern order by v.priority limit 3
  ) found $$;

create or replace function public.fill_sdgs() returns trigger language plpgsql set search_path = '' as $$
begin
  if coalesce(cardinality(new.sdgs), 0) = 0 then
    new.sdgs := public.guess_sdgs(new.title || ' ' || coalesce(new.description, ''));
    if cardinality(new.sdgs) = 0 then
      new.sdgs := array[case to_jsonb(new)->>'type' when 'scholarship' then 4 when 'training' then 4
        when 'internship' then 8 when 'job' then 8 else 17 end]::smallint[];
    end if;
  end if;
  return new;
end $$;

drop trigger if exists fill_sdgs on public.projects;
create trigger fill_sdgs before insert or update of sdgs on public.projects for each row execute function public.fill_sdgs();
drop trigger if exists fill_sdgs on public.opportunities;
create trigger fill_sdgs before insert or update of sdgs on public.opportunities for each row execute function public.fill_sdgs();
update public.projects set sdgs = sdgs where coalesce(cardinality(sdgs), 0) = 0;
update public.opportunities set sdgs = sdgs where coalesce(cardinality(sdgs), 0) = 0;

-- 2. Recovery PIN: 4 digits, used only by "Forgot PIN?". Five wrong tries switch it off.
alter table public.admin_users add column if not exists recovery_hash text,
  add column if not exists recovery_tries int not null default 0;

create or replace function public.has_recovery_pin() returns boolean language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.admin_users where user_id = auth.uid() and recovery_hash is not null) $$;

create or replace function public.set_recovery_pin(pin text) returns text language plpgsql security definer set search_path = '' as $$
begin
  if pin !~ '^[0-9]{4}$' then return 'Use exactly 4 digits'; end if;
  update public.admin_users set recovery_hash = extensions.crypt(pin, extensions.gen_salt('bf')), recovery_tries = 0
    where user_id = auth.uid() and unlocked_until > now();
  if not found then return 'Your PIN session ended. Reload the page and unlock again.'; end if;
  return 'ok';
end $$;

create or replace function public.reset_pin_with_recovery(pin text) returns text language plpgsql security definer set search_path = '' as $$
declare a public.admin_users;
begin
  select * into a from public.admin_users where user_id = auth.uid() for update;
  if a.recovery_hash is null then return 'No recovery PIN is set'; end if;
  if extensions.crypt(pin, a.recovery_hash) <> a.recovery_hash then
    update public.admin_users set recovery_tries = recovery_tries + 1,
      recovery_hash = case when recovery_tries >= 4 then null else recovery_hash end where user_id = a.user_id;
    return case when a.recovery_tries >= 4 then 'Too many wrong tries. The recovery PIN is now off; close this and use Forgot PIN again.'
      else 'Wrong recovery PIN' end;
  end if;
  update public.admin_users set pin_hash = null, tries = 0, locked_until = null, unlocked_until = null, recovery_tries = 0
    where user_id = a.user_id;
  return 'ok';
end $$;

revoke execute on function public.has_recovery_pin(), public.set_recovery_pin(text), public.reset_pin_with_recovery(text) from public, anon;
grant execute on function public.has_recovery_pin(), public.set_recovery_pin(text), public.reset_pin_with_recovery(text) to authenticated;
commit;
notify pgrst, 'reload schema';

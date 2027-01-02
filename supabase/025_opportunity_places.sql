-- Run once. Gives a place to opportunities that have none (mostly collected ones),
-- so international ones no longer show "Nigeria". A place someone typed is never changed.
begin;
create or replace function public.fill_place() returns trigger language plpgsql set search_path = '' as $$
declare
  words text := new.title || ' ' || coalesce(new.description, '');
  country text;
begin
  if coalesce(new.state, '') <> '' or coalesce(new.location, '') <> '' then return new; end if;
  -- a named foreign country or region wins, even if Nigerians may apply
  country := substring(words from '(?i)\m(United Kingdom|United States|South Africa|South Korea|Saudi Arabia|New Zealand|Canada|Germany|France|China|Japan|Australia|Netherlands|Sweden|Norway|Denmark|Finland|Switzerland|Belgium|Austria|Italy|Spain|Ireland|Poland|Hungary|Turkey|Russia|India|Singapore|Malaysia|Qatar|Dubai|Egypt|Morocco|Ghana|Kenya|Rwanda|Ethiopia|Europe|Africa)\M');
  if country is null and (words ~ '\m(UK|USA)\M' or words ~* '\m(international|global|worldwide|abroad)\M') then
    country := coalesce(substring(words from '\m(UK|USA)\M'), 'International');
  end if;
  if country is null and words ~* '\m(nigeria|lagos|abuja|ibadan|kano|port harcourt|enugu)' then
    new.location := 'Nigeria';
  else
    new.state := 'International';
    new.location := coalesce(country, 'International');
  end if;
  return new;
end $$;

drop trigger if exists fill_place on public.opportunities;
create trigger fill_place before insert or update of state, location on public.opportunities
  for each row execute function public.fill_place();

-- earlier items that only ever showed the "Nigeria" stand-in
update public.opportunities set location = location
  where coalesce(state, '') = '' and coalesce(location, '') = '';
commit;

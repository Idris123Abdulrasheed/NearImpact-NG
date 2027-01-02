-- Run once, after 025. Limits how fast strangers can fill the newsletter and error tables.
begin;
create or replace function public.limit_newsletter() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.newsletter_subscribers where created_at > now() - interval '10 minutes') >= 30 then
    raise exception 'rate_limited';
  end if;
  return new;
end $$;
drop trigger if exists limit_newsletter on public.newsletter_subscribers;
create trigger limit_newsletter before insert on public.newsletter_subscribers
  for each row execute function public.limit_newsletter();

-- Extra error reports are dropped quietly.
create or replace function public.limit_errors() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.error_logs where created_at > now() - interval '1 hour') >= 60 then
    return null;
  end if;
  return new;
end $$;
drop trigger if exists limit_errors on public.error_logs;
create trigger limit_errors before insert on public.error_logs for each row execute function public.limit_errors();
commit;

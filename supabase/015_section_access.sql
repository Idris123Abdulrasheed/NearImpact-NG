-- Admins only reach the sections the master gives them. Run once, after 012.
begin;
create or replace function public.my_access() returns table(role text, sections text[])
language sql stable security definer set search_path = '' as $$
  select a.role, a.sections from public.admin_users a where a.user_id = auth.uid() $$;
revoke execute on function public.my_access() from public, anon;
grant execute on function public.my_access() to authenticated;

-- Contact details: only with the "subscribers" access (and the PIN entered)
drop policy if exists access_subscribers_read on public.newsletter_subscribers;
create policy access_subscribers_read on public.newsletter_subscribers as restrictive for select to authenticated
  using (not (select public.is_nearimpact_admin()) or (select public.can_manage('subscribers')));
drop policy if exists access_subscribers_delete on public.newsletter_subscribers;
create policy access_subscribers_delete on public.newsletter_subscribers as restrictive for delete to authenticated
  using (not (select public.is_nearimpact_admin()) or (select public.can_manage('subscribers')));
drop policy if exists access_profiles_read on public.profiles;
create policy access_profiles_read on public.profiles as restrictive for select to authenticated
  using (id = (select auth.uid()) or not (select public.is_nearimpact_admin()) or (select public.can_manage('subscribers')));

-- Website submissions: project types need "projects", the rest need "opportunities"
create or replace function public.submission_section(t text) returns text language sql immutable as $$
  select case when t in ('project','volunteer','training') then 'projects' else 'opportunities' end $$;
drop policy if exists access_submissions_read on public.listing_submissions;
create policy access_submissions_read on public.listing_submissions as restrictive for select to authenticated
  using (user_id = (select auth.uid()) or not (select public.is_nearimpact_admin())
    or public.can_manage(public.submission_section(type::text)));

-- Triggers also cover the approval functions, which skip the policies above
create or replace function public.guard_submission() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if public.is_nearimpact_admin() and not public.can_manage(public.submission_section(old.type::text)) then
    raise exception 'This has not been added to your access. Ask the master admin, or reload to enter your PIN.';
  end if;
  return new;
end $$;
drop trigger if exists guard_submission on public.listing_submissions;
create trigger guard_submission before update on public.listing_submissions for each row execute function public.guard_submission();

create or replace function public.guard_impactmaker() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if old.user_id is distinct from auth.uid() and public.is_nearimpact_admin() and not public.can_manage('impactmakers') then
    raise exception 'This has not been added to your access. Ask the master admin, or reload to enter your PIN.';
  end if;
  return new;
end $$;
drop trigger if exists guard_impactmaker on public.impactmaker_profiles;
create trigger guard_impactmaker before update on public.impactmaker_profiles for each row execute function public.guard_impactmaker();
commit;
notify pgrst, 'reload schema';

-- Run once, after 020.
begin;
-- 1. A sender may correct a pending listing for 15 minutes.
create or replace function public.update_my_listing(p_id bigint, p jsonb) returns text
language plpgsql security definer set search_path = '' as $$
begin
  update public.listing_submissions set title = left(p->>'title',150), organisation = left(p->>'organisation',150),
    state = p->>'state', lga = nullif(p->>'lga',''), description = p->>'description', benefits = nullif(p->>'benefits',''),
    apply_url = nullif(p->>'apply_url',''), contact_email = p->>'contact_email', contact_phone = nullif(p->>'contact_phone','')
  where id = p_id and user_id = auth.uid() and status::text = 'pending' and created_at > now() - interval '15 minutes';
  if not found then return 'The 15 minutes have passed, or it has already been reviewed.'; end if;
  return 'ok';
end $$;

-- 2. Forgot PIN: allowed only just after typing the account password.
create or replace function public.reset_my_pin() returns text language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from jsonb_array_elements(coalesce(auth.jwt()->'amr','[]'::jsonb)) a
    where a->>'method' = 'password' and (a->>'timestamp')::bigint > extract(epoch from now()) - 300) then
    return 'Enter your account password first.';
  end if;
  update public.admin_users set pin_hash = null, tries = 0, locked_until = null, unlocked_until = null where user_id = auth.uid();
  return 'ok';
end $$;

-- 3. Opportunities leave the site 2 days after closing (kept in the Trash).
create or replace function public.remove_expired() returns int language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  delete from public.opportunities where closes_on < current_date - 2;
  get diagnostics n = row_count;
  return n;
end $$;

revoke execute on function public.update_my_listing(bigint,jsonb), public.reset_my_pin(), public.remove_expired() from public, anon;
grant execute on function public.update_my_listing(bigint,jsonb), public.reset_my_pin() to authenticated;
revoke execute on function public.remove_expired() from authenticated;
grant execute on function public.remove_expired() to service_role;

-- 4. Admins with impactmaker access may delete profiles (also kept in the Trash).
drop policy if exists impactmaker_admin_delete on public.impactmaker_profiles;
create policy impactmaker_admin_delete on public.impactmaker_profiles for delete to authenticated using ((select public.is_nearimpact_admin()));
grant delete on public.impactmaker_profiles to authenticated;
commit;
notify pgrst, 'reload schema';

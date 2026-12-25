-- Lets the API list open opportunities before closed ones.
create or replace function public.is_closed(o public.opportunities)
returns boolean language sql stable set search_path = '' as $$
  select coalesce(o.closes_on < current_date, false);
$$;
grant execute on function public.is_closed(public.opportunities) to anon, authenticated;
notify pgrst, 'reload schema';

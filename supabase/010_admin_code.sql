-- Admin changes also require the authenticator code. Run AFTER you have set up the code once.
begin;
do $$
declare t text; a text;
begin
  foreach t in array array['public.site_content','public.projects','public.opportunities','public.impactmaker_profiles','storage.objects'] loop
    foreach a in array array['insert','update','delete'] loop
      execute format('drop policy if exists admin_code_%s on %s', a, t);
      execute format('create policy admin_code_%s on %s as restrictive for %s to authenticated %s (not (select public.is_nearimpact_admin()) or (select auth.jwt() ->> ''aal'') = ''aal2'')',
        a, t, a, case a when 'insert' then 'with check' else 'using' end);
    end loop;
  end loop;
end $$;
commit;

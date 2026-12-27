-- Makes you the MASTER admin. Run after 012, with the email you signed up with.
insert into public.admin_users (user_id, role)
select id, 'master' from auth.users where lower(email) = lower('YOUR_EMAIL_HERE')
on conflict (user_id) do update set role = 'master';

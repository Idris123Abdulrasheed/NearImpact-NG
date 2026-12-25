-- Change the email to the one you registered with, then paste and Run.
insert into public.admin_users (user_id)
select id from auth.users where lower(email) = lower('YOUR_EMAIL_HERE')
on conflict (user_id) do nothing;

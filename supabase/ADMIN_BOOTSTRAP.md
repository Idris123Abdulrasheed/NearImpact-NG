# Create the first NearImpact administrator

1. Start the updated website and create the account that will own NearImpact administration.
2. In Supabase Dashboard, open **SQL Editor**.
3. Replace `ADMIN_EMAIL_HERE` below with the exact email address used for that account, then run the query:

```sql
insert into public.admin_users (user_id)
select id
from auth.users
where lower(email) = lower('ADMIN_EMAIL_HERE')
on conflict (user_id) do nothing;
```

4. Confirm the account was added:

```sql
select u.email, a.created_at
from public.admin_users a
join auth.users u on u.id = a.user_id;
```

Only a trusted project owner should run this SQL. There is intentionally no public API or browser control for granting administrator access. Do not add an email address to client code to make it an admin.

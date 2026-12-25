# Supabase files

- `migrations/001_initial_schema.sql` — application tables, Auth profile trigger, Row Level Security, admin review RPC and Storage buckets/policies.
- `migrations/002_seed_content.sql` — repository starter projects, opportunities and impactmaker directory. Run once after migration 001.
- `ADMIN_BOOTSTRAP.md` — safely grant the first trusted administrator account.
- `SUPABASE_SETUP.md` — dashboard, local environment, authentication and Vercel setup guide.

Run the SQL files in numeric order in Supabase Dashboard → SQL Editor. The migrations create the schema; they do not connect to or read from the retired Aiven database.

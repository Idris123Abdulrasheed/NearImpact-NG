# NearImpact Supabase migration status

## Updated in this code package

- Replaced MySQL/Aiven connection code and JWT-cookie authentication with Supabase PostgreSQL and Supabase Auth.
- Added browser and server Supabase clients, Bearer-token API authentication, and RLS-aware API access.
- Moved projects, opportunities, impactmaker directory, search and newsletter reads/writes to Supabase-backed API routes.
- Migrated homepage project/map data, SDG project counts/details, and homepage opportunities away from mock arrays.
- Added authenticated listing submissions and impactmaker applications.
- Added optional private impactmaker photo uploads (JPEG/PNG/WebP, 5 MB limit) and server-side promotion after admin approval.
- Added an administrator dashboard for listing and impactmaker review.
- Added PostgreSQL migrations, RLS policies, storage policies, starter seed content and first-admin bootstrap instructions.
- Removed old Aiven/MySQL/JWT runtime files, retired mock data files, and approved unused auth-modal/dev-log files.
- Added `.env.example`; no real environment files or secret keys are included.

## Still requires the project owner to complete

1. Run `npm install` to install the new dependencies and create a local lockfile.
2. Copy `.env.example` to `.env.local` and fill in the Supabase Project URL, publishable key and server-only secret key.
3. Run the SQL migrations in Supabase SQL Editor in the documented order.
4. Start the site, create the first account and bootstrap that account as administrator.
5. Add the environment variables to Vercel and deploy.
6. Configure Supabase Auth redirect URLs using the actual Vercel domain.
7. Test the deployed site and admin workflow.

## Not included / not yet enabled

- This package does not apply SQL to the live Supabase project or deploy to Vercel.
- The starter seed migration imports the repository's SQL seed data; it does not copy additional live records from the retired Aiven database. Export those records separately if they must be retained.
- Existing Aiven password hashes are not imported. Accounts use Supabase Auth and need to be created or reset there.
- Google and LinkedIn OAuth buttons remain unconfigured until their provider credentials and redirect settings are available.
- A full production build could not be run in this environment: the supplied dependency archive lacked the Linux Rolldown native binding, and the package registry was unavailable. All JavaScript files passed syntax checks and all relative JavaScript imports resolved. Run `npm install` and `npm run build` on the development machine before deployment.

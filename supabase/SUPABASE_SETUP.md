# Supabase setup for NearImpact Nigeria

This is the setup guide for the updated application archive.

## A. Project credentials

In Supabase Dashboard, open the NearImpact project and copy:

- **Project URL**
- **Publishable key** (starts with `sb_publishable_`)
- **Secret key** (starts with `sb_secret_`) for the server only

Do not paste the secret key into this chat, a frontend variable, a source file, or Git.

## B. Local environment

1. In the project folder, copy `.env.example` to `.env.local`.
2. Set the Project URL and publishable key in both the `VITE_...` browser variables and the server variables shown in the file.
3. Set `SUPABASE_SECRET_KEY` to the Supabase Secret key. This is server-only and is used to promote an applicant's private profile photo after an administrator approves the application.
4. Save the file. Restart the Vite development server after changing environment variables.

## C. Create the database and Storage buckets

1. Open **SQL Editor** in the Supabase Dashboard.
2. Run `migrations/001_initial_schema.sql` first. It creates the tables, Auth profile trigger, RLS policies, admin approval function and two Storage buckets.
3. Run `migrations/002_seed_content.sql` once. It imports the repository's starter project, opportunity and impactmaker directory data.
4. Do not run the seed migration repeatedly; opportunity seed rows are intentionally loaded once.

## Existing Aiven records

The starter seed migration imports the repository's SQL seed content. It does not copy live rows from Aiven. If the old Aiven database still contains real submissions, newsletter records or accounts that must be retained, export those records separately before the old service is permanently removed. Password hashes are not imported; Supabase Auth will manage new passwords and password resets.

## D. Start the application

In a terminal opened in the project folder:

```bash
npm install
npm run dev
```

Open the local Vite address shown in the terminal. Create your first NearImpact account using the website.

## E. Bootstrap the administrator

Follow `ADMIN_BOOTSTRAP.md` to add the trusted account to `public.admin_users`. Then open `/admin.html` while signed in. Admin endpoints verify membership on the server; the dashboard is not protected by hiding a link alone.

## F. Authentication URL settings

While developing, email confirmation may remain disabled as agreed. Before launch:

1. Enable email confirmation in **Authentication → Sign In / Providers → Email**.
2. Configure a reliable SMTP provider.
3. After Vercel gives you the production domain, open **Authentication → URL Configuration**.
4. Set the Site URL to the production website address.
5. Add the production address, the local development address, and any Vercel preview URL pattern you actually use to the allowed redirect URLs.

Password reset returns to `/login.html?mode=update` on the same site.

## G. Vercel environment

Add the variables from `.env.example` to Vercel → Project → Settings → Environment Variables:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`
- `SUPABASE_URL`
- `SUPABASE_PUBLISHABLE_KEY`
- `SUPABASE_SECRET_KEY`

The secret key must be available only to Vercel server functions. Never name it `VITE_SUPABASE_SECRET_KEY`.

Deploy after saving the variables. If variables are changed later, redeploy so the build and functions receive the updated values.

## H. First verification checklist

- Home page project list and map load approved projects from Supabase.
- All Projects and All Opportunities pages load records and filters.
- SDG pages show counts and associated records from the database.
- Registration and login work through Supabase Auth.
- Password reset returns to the new-password form.
- A signed-in user can submit a listing; it remains pending until admin approval.
- A signed-in user can apply as an impactmaker and upload an optional JPEG, PNG or WebP image (maximum 5 MB); the image remains private while pending.
- The administrator can approve/reject submissions in `/admin.html`.
- Approved impactmaker photos become public only after approval.
- Newsletter signups are stored in Supabase.
- Browser code contains only the publishable key; the secret key is not exposed in page source or network requests.

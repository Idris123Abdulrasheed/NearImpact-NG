# NearImpact Nigeria: engineering notes
Updated 27 December 2026. Live: https://near-impact-ng.vercel.app
Repo: github.com/Idris123Abdulrasheed/NearImpact-NG (branch master)

## Stack
| Part | Used |
|---|---|
| Front end | HTML, CSS, plain JavaScript (ES modules), Vite, one HTML file per page |
| API | Vercel serverless functions in `api/` |
| Data, sign-in, files | Supabase (Postgres, Auth, Storage, row level security) |
| Map | Leaflet with OpenStreetMap tiles |
| Hosting | Vercel, deploys on push to master |

## Structure
- `src/pages/` one entry per page; `src/modules/` features; `modules/data/` loaders; `modules/ui/` shared cards; `modules/styles/` CSS
- `supabase/` SQL scripts; `lib/` server helpers; `public/` static files
- New page: add the .html file, `src/pages/x.js`, and an input in `vite.config.js`

## Coding standards
- One module per feature, exporting `renderX()` (HTML) and `initX()` (events)
- Escape every database value with `escapeHtml` before inserting it as HTML
- Permissions live in the database; hiding a button is not security
- Never commit `.env.local` or the service role key
- Change the database only through a new numbered SQL file

## Decisions
- New research and CSV records arrive as `pending`; an admin approves them
- Unpublish sets `rejected` (reversible); Delete is permanent
- Master admin assigns sections: projects, opportunities, content, impactmakers
- Dashboard uses a 6 to 12 digit PIN (unlock lasts 1 hour), checked by the database
- Impact Hours is the sum of activity hours

## SQL order
004, 006, 007, 008, 009, 011, then 012, then MAKE_ME_ADMIN. 013 (sign-up fields) goes before new sign-ups. 005 is inside 011. Skip 010.

## Settings
- Supabase Site URL: the live address. Redirect URLs: `https://near-impact-ng.vercel.app/**` and `http://localhost:5173/**`
- Email: needs custom SMTP before "Confirm email" is switched on
- Google sign-in: needs a Google Cloud OAuth client in Supabase Providers

## Deploy
    git add -A
    git commit -m "message"
    git push origin master

## Lighthouse (27 Dec 2026, mobile, before speed fixes)
Performance 57, Accessibility 87, Best practices 100, SEO 100. FCP 1.9s, LCP 4.6s, TBT 990ms, CLS 0.002.
Target: 90+, LCP under 2.5s, TBT under 200ms.

## Technical debt
- [ ] Run SQL 012 and MAKE_ME_ADMIN, set PIN
- [ ] Delete test account and sign up again
- [ ] Custom SMTP, then Confirm email; test password reset
- [ ] Google provider
- [ ] Re-run Lighthouse; fix hero image (LCP), long tasks, unnamed buttons, touch targets, ARIA roles
- [ ] Editors can open tabs they cannot change; hide them
- [ ] Website submission approval does not check sections or PIN
- [ ] Reading subscribers is not limited by section or PIN
- [ ] Picture upload allows any admin
- [ ] `npm uninstall mysql2 bcrypt jsonwebtoken`
- [ ] SDG facts still include 2017 material
- [ ] Nationwide projects and opportunities
- [ ] README on GitHub
- [ ] Spam protection on public forms, database backups, error monitoring
- [ ] Legal review of Privacy and Terms; photo permissions
- [ ] Automated tests
- [ ] Google sign-ups have no phone or state; add them to My account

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
| Packages | `@supabase/supabase-js`, `leaflet`; Vite for development and build |
| Fonts | Google Fonts |
| Code and versions | Git, GitHub, VS Code, Node.js and npm |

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
004, 006, 007, 008, 009, 011, 013, then 012 (after you sign up). MAKE_ME_ADMIN only to restore the master. 005 is inside 011. Skip 010.

## Settings
- Supabase Site URL: the live address. Redirect URLs: `https://near-impact-ng.vercel.app/**` and `http://localhost:5173/**`
- Email: needs custom SMTP before "Confirm email" is switched on
- Google sign-in: needs a Google Cloud OAuth client in Supabase Providers

## Deploy
    git add -A
    git commit -m "message"
    git push origin master

## Lighthouse (always work on it)
Run on mobile in Incognito after every big change, two or three times, and record the typical result.

| Date | Performance | Accessibility | Best practices | SEO | LCP | TBT |
|---|---|---|---|---|---|---|
| 27 Dec, first | 57 | 87 | 100 | 100 | 4.6s | 990ms |
| 27 Dec, 2:19 PM | 65 | 96 | 96 | 100 | 4.3s | 490ms |
| 27 Dec, 2:35 PM | 55 | 100 | 100 | 100 | 4.1s | 1150ms |

Target: Performance 90+, LCP under 2.5s, TBT under 200ms.
Rules: images under 100 KB at about twice display size, WebP; no hotlinked Google thumbnails; hero is preloaded and never lazy; load features only when needed.

## Technical debt
### Launch blockers
- [ ] Brevo SMTP, test password reset, then turn on Confirm email
- [ ] Google provider (client ID and secret in Supabase)
- [ ] Security review: database rules, uploads, spam on public forms
- [ ] Website submission approval does not check sections or PIN
- [ ] Replace sample stories and demo listings; confirm photo permissions
- [ ] Database backups and error monitoring
- [ ] Legal review of Privacy and Terms
### Speed
- [ ] Build the top of the home page into the HTML (LCP render delay)
- [ ] Load map, lower sections and search only when needed (TBT, unused JavaScript)
- [ ] Replace CloudFront and Google listing pictures
### Data
- [ ] Fill projects.csv and opportunities.csv and upload
- [ ] Fill sdg-data-template.csv with a source for every figure; replace 2017 facts
### Admin and accounts
- [ ] Hide tabs an editor cannot change
- [ ] Limit subscriber reading and picture upload by section
- [ ] Google sign-ups have no phone or state; add to My account
### Code
- [ ] `npm uninstall mysql2 bcrypt jsonwebtoken`
- [ ] README on GitHub; automated tests

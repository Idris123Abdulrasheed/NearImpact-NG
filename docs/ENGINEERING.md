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

## Design rule: separation of concerns
One job per file, so a change in one part cannot break another. Merge files only when they do the same job.


## Project structure
Pages (`*.html`) stay in the root so their web addresses do not change. Page scripts are `src/pages/<name>.page.js`.

```
.vercel/
api/
  admin/
    dashboard.js
    impactmakers.js
    submissions.js
  impactmakers.js
  listings.js
  newsletter.js
  opportunities.js
  projects.js
  search.js
dist/
docs/
  CODING_STANDARDS.md
  ENGINEERING.md
lib/
  api-auth.js
  supabase.js
node_modules/
public/
src/
  assets/
  modules/
    data/
      api.js
      footer-config.js
      geo.js
      icons.js
      impactmakers.js
      locations.js
      opportunities-mock.js
      opportunities.js
      projects-api.js
      projects-query.js
      projects.js
      sdg-data.js
      sdg-titles.js
      site-content.js
      state-lgas.js
      type-meta.js
    state/
      map-store.js
    styles/
    ui/
      dismissable.js
      drift-row.js
      escape-html.js
      form-draft.js
      loader.js
      more-link.js
      opportunity-card.js
      pagination.js
      password-toggle.js
      project-card.js
      register-checks.js
      toast.js
    admin-csv.js
    admin-dashboard.js
    admin-editor.js
    admin-gate.js
    admin-roles.js
    all-opportunities.js
    all-projects.js
    anchor-reveal.js
    auth-form.js
    auth.js
    become-impactmaker.js
    community.js
    cta.js
    detail.js
    doc-page.js
    faq.js
    footer.js
    hero.js
    impact-stats.js
    impactmaker-profile.js
    impactmakers-page.js
    list-project.js
    location-filter.js
    login-page.js
    map.js
    nav.js
    opportunities.js
    partners.js
    project-list.js
    sdg-detail.js
    sdgs-page.js
    sdgs.js
    search.js
    showcase.js
    supabase.js
    testimonials.js
    theme.js
    user-menu.js
  pages/
    about.page.js
    account.page.js
    activities.page.js
    admin.page.js
    all-opportunities.page.js
    all-projects.page.js
    become-impactmaker.page.js
    detail.page.js
    gallery.page.js
    impactmaker.page.js
    impactmakers.page.js
    list-project.page.js
    login.page.js
    page-shell.js
    privacy.page.js
    sdg.page.js
    sdgs.page.js
    team.page.js
    terms.page.js
  main.js
supabase/
  migrations/
    001_initial_schema.sql
    002_seed_content.sql
    003_opportunity_sorting.sql
  004_research_batch.sql
  005_hide_demo_listings.sql
  006_categories_and_images.sql
  007_site_content.sql
  008_team_media.sql
  009_activities.sql
  012_roles_pin.sql
  013_registration_fields.sql
  MAKE_ME_ADMIN.sql
  RUN_THIS_IN_SUPABASE.sql
.env.example
.gitignore
dev-api.js
package.json
vercel.json
vite.config.js
```


## Technical debt
| Priority | Item |
|---|---|
| 2 | Buy a domain (needed before the email move and for launch) |
| 2 | After the domain: move email from Gmail SMTP (`smtp.gmail.com`) to Mailjet SMTP, set up its DNS records, then revoke the Gmail app password |
| 1 | Turn on Confirm email and test a new sign-up (Gmail SMTP is set up) |
| 1 | Supabase database and storage backups; error monitoring |
| 2 | Google and LinkedIn sign-in; phone, state and terms consent for social sign-ups |
| 2 | Upload real projects and opportunities; replace sample stories and placeholder partners |
| 2 | CAC registration, legal check of Privacy and Terms |
| 3 | Lighthouse: target 90+ (home page in HTML, load map and search on demand) |
| 3 | Automated tests; thorough About Us, Privacy and Terms rewrite |

## Backups and errors
- Weekly: `npm run backup`, then copy the `backups/` folder to a private drive. It holds personal data.
- Weekly: Supabase > Table Editor > `error_logs`; server errors are in Vercel > Logs.
- New SQL: `014_errors_and_social.sql`.

## Weekly checks
**Backup:** run `npm run backup`. It saves tables, the user list and uploaded files into `backups/`. Copy that folder somewhere private. If any line says FAILED, fix it or ask for help with that line.

**Errors:** open Supabase > Table Editor > `error_logs` (it sends no email).
1. No new rows: nothing to do.
2. Sort by `created_at` and look for a `message` that repeats.
3. Open the `page` shown and try to reproduce the problem.
4. Send the page, message and what you did to whoever fixes it.
5. After the fix, check no new rows appear, then delete the old ones.
A single odd row is often a visitor's browser or poor network.

## Admin access
The master gives each admin: projects, opportunities, content, impactmakers, subscribers. `015_section_access.sql` enforces it in the database; `admin-access.js` locks or hides tabs.

## Trash and automatic collection
- `017_trash_and_sources.sql`: deleted and rejected records go to `trash`; only the master restores.
- `scripts/collect.mjs` runs every 6 hours (GitHub Actions) and adds feed items as pending. Secrets: SUPABASE_URL, SUPABASE_SECRET_KEY.
- [ ] Debt: check each source's terms; source settings in the dashboard; review image rights; rejection reasons.

- `018_collector.sql`: run log and direct publishing switch (master only). Direct publishing needs a picture and a future deadline.

## House rule: remove what we stop using
When a service or feature is replaced, remove it everywhere in the same change: code, SQL, packages, environment variables, dashboards and documents. Leftovers cause errors (an old authenticator blocked password reset with AAL2).

Retired: MySQL and Aiven, the authenticator code for admin (now PIN), Brevo email (account closed for sending; now SMTP through Gmail).

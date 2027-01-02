# NearImpact Nigeria: engineering notes
Updated 2 January 2027. Live: https://near-impact-ng.vercel.app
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
- New research, collected and CSV records arrive as `pending`; an admin approves them
- Unpublish sets `rejected`; deleted and rejected records can be restored from the Trash
- Master admin assigns sections: projects, opportunities, content, impactmakers, subscribers
- Dashboard uses a 6 to 12 digit PIN, checked by the database (unlock lasts 1 hour)
- Impact Hours is the sum of activity hours

## SQL order
Files are in `supabase/`. Run each in the SQL Editor, in number order.

- **New database:** `RUN_THIS_IN_SUPABASE.sql` (it holds 001 to 003), then 004, 006 to 009, sign up on the site, put your email in 012 and run it, then 013 to 026.
- **Live database:** 004 to 020 are done. 021 to 026: confirm each has been run, then update this line.
- 005 was run as part of 011. 005, 010 and 011 are not in the folder, so a new database keeps the demonstration listings visible until you remove them.
- `MAKE_ME_ADMIN.sql` only restores the master admin.
- Checked 2 January 2027: the files above run cleanly in order on a local test database with stand-ins for Supabase sign-in and storage.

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
Pages (`*.html`) stay in the root so their web addresses do not change. Page scripts are `src/pages/<name>.page.js`. `dist/`, `node_modules/` and `.vercel/` are created by tools and are left out here.

```
.github/
  workflows/
    test.yml
api/
  admin/
    dashboard.js
    impactmakers.js
    submissions.js
  account.js
  impactmakers.js
  listings.js
  newsletter.js
  opportunities.js
  projects.js
  search.js
docs/
  CODING_STANDARDS.md
  ENGINEERING.md
  README.md
lib/
  api-auth.js
  csv-rules.js
  read-all.js
  supabase.js
public/
scripts/
  backup.mjs
  collect.mjs
  read-page.mjs
src/
  assets/
  modules/
    data/
      api.js
      footer-config.js
      geo.js
      icons.js
      impactmakers.js
      nav-links.js
      opportunities.js
      projects-api.js
      projects-query.js
      projects.js
      sdg-data.js
      sdg-nigeria.js
      sdg-titles.js
      site-content.js
      state-lgas.js
      type-meta.js
    state/
      map-store.js
    styles/
    ui/
      card-preview.js
      complete-profile.js
      confirm-actions.js
      delete-account.js
      dismissable.js
      drift-row.js
      edit-listing.js
      error-monitor.js
      escape-html.js
      file-preview.js
      form-draft.js
      frame.js
      keep-draft.js
      keep-photo.js
      keep-place.js
      loader.js
      more-link.js
      opportunity-card.js
      pagination.js
      password-toggle.js
      project-card.js
      register-checks.js
      review-step.js
      shrink-image.js
      signup-wait.js
      ux.js
    admin-access.js
    admin-cards.js
    admin-collector.js
    admin-csv.js
    admin-dashboard.js
    admin-editor.js
    admin-gate.js
    admin-roles.js
    admin-stats.js
    admin-trash.js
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
    profile-form.js
    project-list.js
    sdg-detail.js
    sdgs-page.js
    sdgs.js
    search.js
    showcase.js
    supabase.js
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
  006_categories_and_images.sql
  007_site_content.sql
  008_team_media.sql
  009_activities.sql
  012_roles_pin.sql
  013_registration_fields.sql
  014_errors_and_social.sql
  015_section_access.sql
  016_edit_profile.sql
  017_trash_and_sources.sql
  018_collector.sql
  019_picture_uploads.sql
  020_listing_photos.sql
  021_edit_delete_expiry_pin.sql
  022_sdg_tags_recovery_pin.sql
  023_recovery_pin_at_forgot.sql
  024_remove_direct_publishing.sql
  025_opportunity_places.sql
  026_spam_limits.sql
  MAKE_ME_ADMIN.sql
  RUN_THIS_IN_SUPABASE.sql
tests/
  rules.test.js
```
Root also holds the HTML pages, `.env.local.example`, `.gitignore`, `dev-api.js`, `package.json`, `package-lock.json`, `vercel.json` and `vite.config.js`.

## Technical debt
Updated 2 January 2027. Delete a row when it is done.

| Priority | Item | What to do |
|---|---|---|
| 1 | Confirm email is off | Check custom SMTP in Supabase, switch on Confirm email, test a new sign-up |
| 2 | Lighthouse performance is below 90 | Run it on mobile after this deploy and record the score above |
| 3 | Automated tests cover only core rules | Add page and database tests (`tests/`, run with `npm test`) |
| 3 | Dashboard downloads every record, then shows 100 at a time | Page on the server once there are a few thousand records |
| 3 | Spam limits are for the whole site | A flood can block real newsletter sign-ups for 10 minutes; add a per-visitor limit or CAPTCHA if it happens |
| 3 | `nav.js` is still long | Split further when it is next changed |
| 3 | SQL 005, 010 and 011 are missing from the folder | Before a second database is needed, export the live schema into one setup file |

### Business and content
Domain; CAC registration; legal check of Privacy and Terms (account deletion was added); more nationwide listings; check collected sources' terms and picture rights; collect real testimonials with permission before adding that section back.

## Weekly checks
**Backup:** run `npm run backup`. It saves the main tables, the user list and uploaded files into `backups/`. Copy that folder somewhere private; it holds personal data. If any line says FAILED, fix it or ask for help with that line.

**Errors:** open Supabase > Table Editor > `error_logs` (it sends no email).
1. No new rows: nothing to do.
2. Sort by `created_at` and look for a `message` that repeats.
3. Open the `page` shown and try to reproduce the problem.
4. Send the page, message and what you did to whoever fixes it.
5. After the fix, check no new rows appear, then delete the old ones.
A single odd row is often a visitor's browser or poor network.

## Using a backup
Backups are in `backups/<date>/` inside the project folder: one `.json` file per table, and uploaded files in `files/<bucket>/`. There is no restore script.

To put back missing projects or opportunities, open the `.json` file, copy everything, and run this in the SQL Editor with the text pasted between the `$json$` marks (use the same table name twice):

    insert into public.projects overriding system value
    select * from json_populate_recordset(null::public.projects, $json$ PASTE HERE $json$)
    on conflict do nothing;

It adds only rows that are missing and changes nothing already there. Upload lost pictures in Supabase > Storage, in the same bucket and folder. Passwords are not in the backup.

## Accounts, limits and checks
- People delete their own account on My profile (`api/account.js`). Admin accounts are refused. Published listings stay.
- `026_spam_limits.sql`: at most 30 newsletter sign-ups in 10 minutes and 60 error reports an hour.
- `npm test` checks the core rules; `.github/workflows/test.yml` runs it and a build on every push.
- Checks shared by browser and server live in `lib/`.

## Admin access
The master gives each admin: projects, opportunities, content, impactmakers, subscribers. `015_section_access.sql` enforces it in the database; `admin-access.js` locks or hides tabs.

## Data pipeline: how opportunities reach the site
1. **Trigger:** GitHub Actions (`.github/workflows/collect.yml`) runs about every 6 hours, or by hand: Actions > Collect opportunities > Run workflow.
2. **Read:** `scripts/collect.mjs` reads the newest 15 items of each feed in `SOURCES`: Opportunities For Africans, Opportunity Desk, Opportunities for Youth, Opportunities Corners, Scholars4Dev.
3. **Sort:** the title decides the type (internship, scholarship, grant, training, fellowship, job). Others are skipped.
4. **Skip:** links already listed or in the Trash, and closed deadlines.
5. **Enrich:** `scripts/read-page.mjs` reads the deadline and share picture from the article.
6. **Save:** items arrive as `pending`. Nothing publishes by itself (`024_remove_direct_publishing.sql` removed the old switch).
7. **Review:** Dashboard > All opportunities > check dates, eligibility and the official link, then approve or reject.
8. **Log:** Dashboard > Auto collection, or the run on GitHub. `FAILED` means that site did not answer; the others still run.

Secrets (GitHub > Settings > Secrets): `SUPABASE_URL`, `SUPABASE_SECRET_KEY`. To add a source, add one `[name, feed URL]` line, run by hand and read the log. Do not get around a site that blocks access.

## Trash
`017_trash_and_sources.sql`: deleted and rejected records go to `trash`; only the master restores.

## Forgotten admin PIN
Another admin: master removes and adds them again in Admins. Master: run in Supabase SQL Editor, then enter a new PIN.

    update public.admin_users set pin_hash = null, tries = 0, locked_until = null
    where user_id = (select id from auth.users where lower(email) = lower('MASTER_EMAIL'));

## Visitor experience
`ui/ux.js`: friendly errors, loading bar, sign-in messages, guest welcome. People stay signed in until they log out. `ui/keep-place.js` returns Back to the same part of a page. `ui/review-step.js`: check before sending. `ui/signup-wait.js`: confirm-email screen. `ui/keep-draft.js`: typed listings and applications are kept on the device.

File boxes are styled only in `base.css`. Keep them out of general input rules (`glass.css` once forced them to 48px tall). In forms with show-password buttons, select the main button with `button[type="submit"]`.

- Senders can edit a pending listing for 15 minutes.
- Opportunities move to Trash 2 days after closing, when the collector runs.
- The PIN is asked again after one hour, after a dashboard reload, or after logging out.
- Forgot PIN: use the link on the PIN screen. It asks for the 4-digit recovery PIN. If none is set it asks for the account password, and a new recovery PIN can be chosen there (`023_recovery_pin_at_forgot.sql`).
- An unfinished listing (words and picture) is kept on the device; a sent one is offered again for 15 minutes.

## Cards, pictures and tags
- `ui/frame.js`: a card fills its box with the picture. Admins drag or enlarge it on the card preview; the choice is kept at the end of the picture address (`#pos=x,y,zoom`). Opportunity and project cards share one shape.
- `ui/card-preview.js`: the one preview used by the listing form, "Review your listing" and the dashboard.
- `022_sdg_tags_recovery_pin.sql`: the database adds SDG tags to untagged projects and opportunities.
- International opportunities: State = `International`, or a location naming international, global, worldwide, abroad or Africa. An opportunity saved with no place gets one from its words (`025_opportunity_places.sql`).

## House rule: remove what we stop using
When a service or feature is replaced, remove it everywhere in the same change: code, SQL, packages, environment variables, dashboards and documents. Leftovers cause errors (an old authenticator blocked password reset with AAL2).

Retired: MySQL and Aiven, the authenticator code for admin (now PIN), Brevo email (account closed for sending; now SMTP through Gmail).

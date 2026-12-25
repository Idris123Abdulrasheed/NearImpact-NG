# Test, clean up, deploy

## 1. Test with `vercel dev`
- Visitor: home, map, SDG, projects, opportunities and impactmakers pages show data.
- User: register, submit a listing, apply as impactmaker with a photo. Both are `pending` and not public.
- Normal user on /admin.html: access refused.
- Admin: approve both. They appear publicly, including the photo.
- A new project needs lat and lng (Table Editor > projects) to appear on the map.

## 2. Clean up (after the tests pass)
Delete: lib/db.js, lib/auth.js, api/auth/, certs/, db/, src/modules/auth-modal.js,
src/modules/styles/auth-modal.css, dev-log.txt
Run: npm uninstall mysql2 bcrypt jsonwebtoken
Then: npm run build

## 3. Deploy
- Vercel > Settings > Environment Variables: add VITE_SUPABASE_URL,
  VITE_SUPABASE_PUBLISHABLE_KEY, SUPABASE_SECRET_KEY. Remove DB_* and JWT_SECRET.
- Deploy.
- Supabase > Authentication > URL Configuration: set your live address.
- Repeat the tests on the live site.

## Before launch
Turn "Confirm email" on and set up custom SMTP.

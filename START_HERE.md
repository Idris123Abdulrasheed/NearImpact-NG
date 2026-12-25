# Start here
1. Extract everything into the folder that has package.json. Choose Replace.
2. Open supabase/RUN_THIS_IN_SUPABASE.sql in VS Code. Select all, copy, paste into
   Supabase > SQL Editor, Run. (Paste the contents, not the file name.)
3. Edit your email in supabase/MAKE_ME_ADMIN.sql, paste its contents, Run.
4. Check .env.local has VITE_SUPABASE_URL, VITE_SUPABASE_PUBLISHABLE_KEY, SUPABASE_SECRET_KEY.
5. Run: npm run dev   (vercel dev is no longer needed)

## Test (http://localhost:5173)
- /api/projects, /api/opportunities, /api/search?q=kogi show data.
- Subscribe, submit a listing, apply as impactmaker with a photo.
- /admin.html: approve both, then check they appear on the site.

## When all pass: clean up
Delete lib/db.js, lib/auth.js, certs/, db/
Run: npm uninstall mysql2 bcrypt jsonwebtoken && npm run build

## Deploy
Vercel > Settings > Environment Variables: add the three Supabase variables,
remove DB_* and JWT_SECRET. Deploy. Then in Supabase > Authentication >
URL Configuration set your live address, and test again.
Before launch: turn "Confirm email" on.

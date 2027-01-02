// Saves every table, the user list and uploaded files to backups/<date>/. Run: npm run backup
import { createClient } from '@supabase/supabase-js';
import { mkdir, writeFile } from 'node:fs/promises';

const url = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
const secret = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !secret) throw new Error('Add VITE_SUPABASE_URL and SUPABASE_SECRET_KEY to .env.local');
const db = createClient(url, secret, { auth: { persistSession: false } });
const dir = `backups/${new Date().toISOString().slice(0, 10)}`;
await mkdir(`${dir}/files`, { recursive: true });
let failed = 0;
const save = (name, data) => writeFile(`${dir}/${name}.json`, JSON.stringify(data, null, 2));
const fail = (name, error) => { failed += 1; console.error(`FAILED ${name}: ${error.message}`); };

async function readAll(name, page) {
  const all = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await page(from);
    if (error) return fail(name, error);
    all.push(...data);
    if (data.length < 1000) break;
  }
  await save(name, all);
  console.log(name, all.length);
  return all;
}
for (const table of ['profiles', 'projects', 'opportunities', 'site_content', 'impactmaker_profiles',
  'listing_submissions', 'newsletter_subscribers', 'admin_users', 'error_logs', 'trash', 'collector_runs']) {
  await readAll(table, (from) => db.from(table).select('*').range(from, from + 999));
}
await readAll('auth_users', async (from) => {
  const { data, error } = await db.auth.admin.listUsers({ page: from / 1000 + 1, perPage: 1000 });
  return { data: data?.users, error };
});

async function copyFiles(bucket, folder = '') {
  const { data, error } = await db.storage.from(bucket).list(folder, { limit: 1000 });
  if (error) return fail(bucket, error);
  for (const item of data) {
    const path = folder ? `${folder}/${item.name}` : item.name;
    if (!item.id) { await copyFiles(bucket, path); continue; }
    const file = await db.storage.from(bucket).download(path);
    if (file.error) { fail(path, file.error); continue; }
    await mkdir(`${dir}/files/${bucket}/${folder}`, { recursive: true });
    await writeFile(`${dir}/files/${bucket}/${path}`, Buffer.from(await file.data.arrayBuffer()));
  }
}
const { data: buckets, error } = await db.storage.listBuckets();
if (error) fail('storage', error);
for (const bucket of buckets || []) await copyFiles(bucket.id);
console.log(failed ? `Finished with ${failed} failure(s): this backup is incomplete.` : `Backup saved in ${dir}`);
process.exitCode = failed ? 1 : 0;

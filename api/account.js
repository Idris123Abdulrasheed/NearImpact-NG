import { getAuthContext } from '../lib/api-auth.js';
import { createServiceClient } from '../lib/supabase.js';

// DELETE /api/account { email } -> removes the signed-in person's account and private data.
// Projects and opportunities already published stay on the site.
export default async function handler(req, res) {
  if (req.method !== 'DELETE') return res.status(405).json({ error: 'Method not allowed' });
  const auth = await getAuthContext(req);
  if (auth.error) return res.status(auth.status).json({ error: auth.error });
  const { id, email } = auth.user;
  if (String(req.body?.email || '').trim().toLowerCase() !== String(email).toLowerCase()) {
    return res.status(400).json({ error: 'Type the email address of this account to confirm.' });
  }
  try {
    const db = createServiceClient();
    const must = async (query) => {
      const result = await query;
      if (result.error) throw result.error;
      return result.data;
    };
    if ((await must(db.from('admin_users').select('user_id').eq('user_id', id))).length) {
      return res.status(403).json({ error: 'An administrator account cannot be deleted here. Ask the master admin to remove your access first.' });
    }

    // pictures: everything private, and listing pictures that no published card uses
    const makers = await must(db.from('impactmaker_profiles').select('photo_path').eq('user_id', id));
    const published = [
      ...await must(db.from('projects').select('image').like('image', `%/listing-photos/${id}/%`)),
      ...await must(db.from('opportunities').select('image').like('image', `%/listing-photos/${id}/%`)),
    ].map((row) => row.image);
    const remove = async (bucket, paths) => { if (paths.length) await must(db.storage.from(bucket).remove(paths)); };
    const folder = async (bucket) => (await must(db.storage.from(bucket).list(id, { limit: 1000 }))).map((f) => `${id}/${f.name}`);
    await remove('impactmaker-public', makers.map((m) => m.photo_path).filter(Boolean));
    await remove('impactmaker-pending', await folder('impactmaker-pending'));
    await remove('listing-photos', (await folder('listing-photos')).filter((path) => !published.some((url) => url.includes(path))));

    await must(db.from('impactmaker_profiles').delete().eq('user_id', id));
    await must(db.from('listing_submissions').delete().eq('user_id', id));
    await must(db.from('trash').delete().eq('record->>user_id', id)); // no copies left behind
    await must(db.from('newsletter_subscribers').delete().eq('email', String(email).toLowerCase()));
    const { error } = await db.auth.admin.deleteUser(id);
    if (error) throw error;
    return res.status(200).json({ ok: true });
  } catch (error) {
    console.error('Account deletion failed:', error);
    return res.status(500).json({ error: 'Could not finish deleting the account. Please try again.' });
  }
}

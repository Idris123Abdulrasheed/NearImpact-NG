import { requireAdmin } from '../../lib/api-auth.js';
import { createServiceClient } from '../../lib/supabase.js';
import { readAll } from '../../lib/read-all.js';

export default async function handler(req, res) {
  const auth = await requireAdmin(req);
  if (auth.error) return res.status(auth.status).json({ error: auth.error });
  const { data: permitted } = await auth.client.rpc('can_manage', { s: 'impactmakers' });
  if (permitted !== true) return res.status(403).json({ error: 'Your PIN expired or you do not have this access. Reload the dashboard and enter your PIN.' });
  if (req.method === 'GET') {
    const status = typeof req.query.status === 'string' ? req.query.status : 'pending';
    if (!['pending', 'approved', 'rejected', 'all'].includes(status)) return res.status(400).json({ error: 'Invalid status' });
    const build = () => {
      const query = auth.client.from('impactmaker_profiles')
      .select('id,user_id,slug,full_name,role,organisation,sdg,location,since,bio,stat_projects,stat_hours,stat_communities,skills,contributions,links,photo_path,status,created_at')
      .order('created_at', { ascending: false }).order('id');
      return status === 'all' ? query : query.eq('status', status);
    };
    const { data, error } = await readAll(build);
    if (error) {
      console.error('Admin impactmakers load failed:', error);
      return res.status(500).json({ error: 'Could not load impactmaker applications' });
    }
    const storage = createServiceClient().storage.from('impactmaker-pending');
    for (const row of data || []) {
      if (row.photo_path && row.status === 'pending') row.photo_url = (await storage.createSignedUrl(row.photo_path, 3600)).data?.signedUrl;
    }
    return res.status(200).json({ impactmakers: data || [] });
  }
  if (req.method === 'PATCH') {
    const id = Number(req.body?.id);
    const decision = req.body?.decision;
    if (!Number.isInteger(id) || id < 1 || !['approved', 'rejected'].includes(decision)) return res.status(400).json({ error: 'Invalid review request' });
    const { data: profile, error: findError } = await auth.client.from('impactmaker_profiles')
      .select('id,user_id,slug,photo_path,status').eq('id', id).maybeSingle();
    if (findError || !profile) return res.status(404).json({ error: 'Impactmaker application not found' });
    if (profile.status !== 'pending') return res.status(409).json({ error: 'This application has already been reviewed' });

    let publicPhotoPath = null;
    if (decision === 'approved' && profile.photo_path) {
      try {
        const service = createServiceClient();
        const extension = profile.photo_path.split('.').pop().toLowerCase();
        const destination = `${profile.slug}-${Date.now()}.${extension}`;
        const { error: copyError } = await service.storage.from('impactmaker-pending').copy(profile.photo_path, destination, { destinationBucket: 'impactmaker-public' });
        if (copyError) throw copyError;
        publicPhotoPath = destination;
      } catch (error) {
        console.error('Impactmaker photo promotion failed:', error);
        return res.status(500).json({ error: 'Could not publish the profile photo. Check the server-side Supabase secret key and try again.' });
      }
    }

    const update = { status: decision };
    if (publicPhotoPath) update.photo_path = publicPhotoPath;
    // When the PIN hour has ended the database changes no row and raises no error, so ask which row changed.
    const { data: changed, error: updateError } = await auth.client.from('impactmaker_profiles').update(update).eq('id', id).select('id');
    if (updateError || !changed?.length) {
      if (publicPhotoPath) {
        const service = createServiceClient();
        await service.storage.from('impactmaker-public').remove([publicPhotoPath]);
      }
      if (!updateError) return res.status(403).json({ error: 'Nothing was changed. Your PIN expired or you do not have this access. Reload the dashboard and enter your PIN.' });
      console.error('Impactmaker review update failed:', updateError);
      return res.status(500).json({ error: 'Could not update this application' });
    }
    if (profile.photo_path) {
      await auth.client.storage.from('impactmaker-pending').remove([profile.photo_path]);
    }
    return res.status(200).json({ message: decision === 'approved' ? 'Impactmaker approved and published.' : 'Impactmaker application rejected.' });
  }
  res.setHeader('Allow', 'GET, PATCH');
  return res.status(405).json({ error: 'Method not allowed' });
}

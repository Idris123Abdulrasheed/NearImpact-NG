import { requireAdmin } from '../../lib/api-auth.js';

export default async function handler(req, res) {
  const auth = await requireAdmin(req);
  if (auth.error) return res.status(auth.status).json({ error: auth.error });
  if (req.method === 'GET') {
    const status = typeof req.query.status === 'string' ? req.query.status : 'pending';
    if (!['pending', 'approved', 'rejected', 'all'].includes(status)) return res.status(400).json({ error: 'Invalid status' });
    let query = auth.client.from('listing_submissions').select('id,user_id,type,title,organisation,state,lga,description,sdgs,benefits,deadline,apply_url,contact_email,contact_phone,status,review_note,created_at').order('created_at', { ascending: false }).limit(100);
    if (status !== 'all') query = query.eq('status', status);
    const { data, error } = await query;
    if (error) {
      console.error('Admin submissions load failed:', error);
      return res.status(500).json({ error: 'Could not load submissions' });
    }
    return res.status(200).json({ submissions: data || [] });
  }
  if (req.method === 'PATCH') {
    const id = Number(req.body?.id);
    const decision = req.body?.decision;
    const note = typeof req.body?.note === 'string' ? req.body.note.trim().slice(0, 500) : null;
    if (!Number.isInteger(id) || id < 1 || !['approved', 'rejected'].includes(decision)) return res.status(400).json({ error: 'Invalid review request' });
    const { data, error } = await auth.client.rpc('admin_review_listing_submission', {
      p_submission_id: id,
      p_decision: decision,
      p_review_note: note,
    });
    if (error) {
      console.error('Listing review failed:', error);
      return res.status(400).json({ error: error.message || 'Could not review this submission' });
    }
    return res.status(200).json({ result: data, message: decision === 'approved' ? 'Submission approved and published.' : 'Submission rejected.' });
  }
  res.setHeader('Allow', 'GET, PATCH');
  return res.status(405).json({ error: 'Method not allowed' });
}

import { requireAdmin } from '../../lib/api-auth.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
  const auth = await requireAdmin(req);
  if (auth.error) return res.status(auth.status).json({ error: auth.error });
  const client = auth.client;

  // ?list=projects | opportunities | subscribers
  const COLUMNS = {
    projects: ['projects', 'id, title, organisation, state, status, created_at'],
    opportunities: ['opportunities', 'id, title, organisation, location, status, created_at'],
    subscribers: ['newsletter_subscribers', '*'],
  };
  const list = COLUMNS[req.query.list];
  if (list) {
    const { data, error } = await client.from(list[0]).select(list[1]).order('id', { ascending: false }).limit(500);
    if (error) {
      console.error('Admin list failed:', error);
      return res.status(500).json({ error: 'Could not load the list' });
    }
    return res.status(200).json({ items: data });
  }

  const count = async (table, status, types) => {
    let query = client.from(table).select('id', { count: 'exact', head: true }).eq('status', status);
    if (types) query = query.in('type', types);
    const { count: total, error } = await query;
    if (error) throw error;
    return total || 0;
  };
  const byStatus = async (table, types) => ({
    approved: await count(table, 'approved', types),
    pending: await count(table, 'pending', types),
    rejected: await count(table, 'rejected', types),
  });
  const subscribersSince = async (date) => {
    let query = client.from('newsletter_subscribers').select('id', { count: 'exact', head: true });
    if (date) query = query.gte('created_at', date);
    const { count: total, error } = await query;
    if (error) throw error;
    return total || 0;
  };

  try {
    const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
    const [projects, opportunities, projectSubs, oppSubs, impactmakers, subscribers, thisWeek] = await Promise.all([
      count('projects', 'approved'),
      count('opportunities', 'approved'),
      byStatus('listing_submissions', ['project', 'volunteer', 'training']),
      byStatus('listing_submissions', ['fellowship', 'grant', 'internship', 'job']),
      byStatus('impactmaker_profiles'),
      subscribersSince(),
      subscribersSince(weekAgo),
    ]);
    return res.status(200).json({
      projects, opportunities, projectSubs, oppSubs, impactmakers, subscribers, thisWeek,
    });
  } catch (error) {
    console.error('Admin overview failed:', error);
    return res.status(500).json({ error: 'Could not load admin overview' });
  }
}

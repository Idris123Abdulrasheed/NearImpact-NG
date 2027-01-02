import { checkRow } from '../../lib/csv-rules.js';
import { requireAdmin } from '../../lib/api-auth.js';
import { readAll } from '../../lib/read-all.js';

export default async function handler(req, res) {
  if (!['GET', 'PATCH', 'POST'].includes(req.method)) return res.status(405).json({ error: 'Method not allowed' });
  const auth = await requireAdmin(req);
  if (auth.error) return res.status(auth.status).json({ error: auth.error });
  const client = auth.client;
  if (req.method === 'POST') return importRows(client, req.body || {}, res);
  const input = req.method === 'PATCH' ? req.body || {} : req.query;
  if (req.method === 'PATCH' || input.photo) {
    const table = ['projects', 'opportunities'].includes(input.table) ? input.table : null;
    const id = Number(input.photo || input.id);
    if (!table || !Number.isInteger(id) || id < 1) return res.status(400).json({ error: 'Invalid request' });
    if (req.method === 'GET') return findPhoto(client, table, id, res);
    const change = {};
    if (['approved', 'rejected', 'pending'].includes(input.status)) change.status = input.status;
    if (input.image && /^(https:\/\/|\/(?!\/))/i.test(input.image)) change.image = input.image; // https, or a picture on this site
    if (!Object.keys(change).length) return res.status(400).json({ error: 'Nothing to change' });
    const { data: changed, error } = await client.from(table).update(change).eq('id', id).select('id');
    if (!error && !changed.length) return res.status(403).json({ error: 'No permission, or your PIN expired. Reload the page.' });
    if (error) return res.status(500).json({ error: 'Could not save' });
    return res.status(200).json({ ok: true });
  }

  // ?list=projects | opportunities | subscribers
  const COLUMNS = {
    projects: ['projects', '*'],
    opportunities: ['opportunities', '*'],
    subscribers: ['newsletter_subscribers', '*'],
  };
  const list = COLUMNS[req.query.list];
  if (list) {
    const { data, error } = await readAll(() => client.from(list[0]).select(list[1]).order('id', { ascending: false }));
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
    const activities = (await client.from('site_content').select('data').eq('kind', 'activity')).data || [];
    const [projects, opportunities, projectSubs, oppSubs, impactmakers, subscribers, thisWeek] = await Promise.all([
      byStatus('projects'),
      byStatus('opportunities'),
      byStatus('listing_submissions', ['project', 'volunteer', 'training']),
      byStatus('listing_submissions', ['fellowship', 'grant', 'internship', 'job', 'scholarship']),
      byStatus('impactmaker_profiles'),
      subscribersSince(),
      subscribersSince(weekAgo),
    ]);
    return res.status(200).json({
      activities: activities.length, hours: activities.reduce((n, a) => n + (Number(a.data.hours) || 0), 0),
      projects, opportunities, projectSubs, oppSubs, impactmakers, subscribers, thisWeek,
    });
  } catch (error) {
    console.error('Admin overview failed:', error);
    return res.status(500).json({ error: 'Could not load admin overview' });
  }
}

// Reads the share image (og:image) from the record's official source page.
async function findPhoto(client, table, id, res) {
  const { data } = await client.from(table).select('source_url').eq('id', id).maybeSingle();
  if (!/^https:\/\//i.test(data?.source_url || '')) return res.status(404).json({ error: 'No https source page' });
  try {
    const page = await fetch(data.source_url, { signal: AbortSignal.timeout(8000) });
    const html = (await page.text()).slice(0, 500000);
    const tag = (html.match(/<meta[^>]+>/gi) || []).find((t) => /(og:image|twitter:image)["']/i.test(t));
    const found = tag?.match(/content=["']([^"']+)/i)?.[1];
    if (!found) return res.status(404).json({ error: 'That page offers no photo' });
    const image = new URL(found.replace(/&amp;/g, '&'), page.url).href;
    return res.status(200).json({ image });
  } catch {
    return res.status(502).json({ error: 'The source site did not respond' });
  }
}

// CSV import: the same checks as the browser, one row at a time, always pending.
async function importRows(client, { table, rows }, res) {
  if (!['projects', 'opportunities'].includes(table) || !Array.isArray(rows) || rows.length > 200) {
    return res.status(400).json({ error: 'Send up to 200 rows' });
  }
  let added = 0;
  const problems = [];
  for (const [i, r] of rows.entries()) {
    let errors = checkRow(table, r);
    if (!errors.length) {
      const { count } = await client.from(table).select('id', { count: 'exact', head: true })
        .eq('title', r.title).eq('source_url', r.source_url);
      if (count) errors = ['already imported'];
    }
    if (!errors.length) {
      const base = { title: r.title, organisation: r.organisation, state: r.state || null,
        description: r.description, source_url: r.source_url, status: 'pending' };
      const record = table === 'projects'
        ? { ...base, lga: r.lga, types: ['project'], slug: `csv-${Date.now().toString(36)}-${i}` }
        : { ...base, type: r.type, location: r.location, reward: r.reward, closes_on: r.closes_on || null, apply_url: r.source_url };
      const { error } = await client.from(table).insert(record);
      if (error) errors = [error.message];
    }
    if (errors.length) problems.push(`${r.title || 'Row ' + (i + 1)}: ${errors.join('; ')}`);
    else added++;
  }
  return res.status(200).json({ added, problems });
}

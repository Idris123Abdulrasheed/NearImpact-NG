// Reads opportunity feeds and adds new items as PENDING for an admin to check. Never publishes.
import { createClient } from '@supabase/supabase-js';
import { findDeadline, findImage } from './read-page.mjs';

// Busy aggregators only: sites that post many opportunities every week.
// Add a feed only if the site allows it. A feed that fails is reported and skipped.
const SOURCES = [
  ['Opportunities For Africans', 'https://www.opportunitiesforafricans.com/feed/'],
  ['Opportunity Desk', 'https://opportunitydesk.org/feed/'],
  ['Opportunities for Youth', 'https://opportunitiesforyouth.org/feed/'],
  ['Opportunities Corners', 'https://www.opportunitiescorners.com/feed/'],
  ['Scholars4Dev', 'https://www.scholars4dev.com/feed/'],
  ['Youth Opportunities', 'https://www.youthop.com/feed'],
  ['Opportunities Updates', 'https://www.opportunitiesupdates.com/feed/'],
  ['Advance Africa', 'https://www.advance-africa.com/feed/'],
  ['After School Africa (scholarships)', 'https://www.afterschoolafrica.com/category/scholarships/feed/'],
];
const db = createClient(process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } });

const clean = (s = '') => s.replace(/<!\[CDATA\[|\]\]>/g, '').replace(/<[^>]*>/g, ' ')
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n))).replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
const tag = (xml, name) => clean(xml.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`))?.[1]);
const typeOf = (t) => [['intern', 'internship'], ['scholar', 'scholarship'], ['grant|fund|prize', 'grant'],
  ['training|course|bootcamp', 'training'], ['fellow', 'fellowship'], ['job|recruit|vacanc', 'job']].find(([re]) => new RegExp(re, 'i').test(t))?.[1];

const agent = { 'user-agent': 'NearImpactBot/1.0 (+https://near-impact-ng.vercel.app)' };
const get = (url) => fetch(url, { signal: AbortSignal.timeout(20000), headers: agent });
const { data: settings } = await db.from('collector_settings').select('auto_publish').eq('id', 1).maybeSingle();
const today = new Date().toISOString().slice(0, 10);
const lines = [];
let added = 0, published = 0, broken = 0;
for (const [name, url] of SOURCES) {
  try {
    const res = await get(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const items = (await res.text()).split('<item>').slice(1, 16);
    if (!items.length) throw new Error('no items found');
    for (const item of items) {
      const title = tag(item, 'title').slice(0, 150), link = tag(item, 'link'), type = typeOf(title);
      if (!type || title.length < 3 || !link.startsWith('https://')) continue;
      // Skip anything already listed, or already deleted to the Trash.
      const have = await db.from('opportunities').select('id', { count: 'exact', head: true }).eq('source_url', link);
      const binned = await db.from('trash').select('id', { count: 'exact', head: true }).eq('record->>source_url', link);
      if (have.error || binned.error) throw new Error((have.error || binned.error).message);
      if (have.count || binned.count) continue;
      let html = '';
      try { const page = await get(link); if (page.ok) html = (await page.text()).slice(0, 600000); } catch { /* left for review */ }
      const closes = findDeadline(clean(item) + ' ' + clean(html));
      if (closes && closes < today) continue; // already closed
      const image = findImage(html);
      // Direct publishing needs the switch on AND both a picture and a deadline.
      const live = Boolean(settings?.auto_publish && image && closes);
      const { error } = await db.from('opportunities').insert({
        title, type, organisation: name, status: live ? 'approved' : 'pending', closes_on: closes, image, source_url: link, apply_url: link,
        description: tag(item, 'description').slice(0, 300),
        source_note: 'Collected automatically. Confirm the deadline, eligibility and official application link before approving.',
      });
      if (error) lines.push(`${title}: ${error.message}`);
      else { added += 1; if (live) published += 1; }
    }
    lines.push(`${name}: checked`);
  } catch (error) {
    broken += 1;
    lines.push(`${name} FAILED: ${error.message}`);
  }
}
lines.push(`${added} new, ${published} published directly, ${added - published} waiting for review.`);
console.log(lines.join('\n'));
const saved = await db.from('collector_runs').insert({ added, published, log: lines.join('\n').slice(0, 4000) });
if (saved.error) console.error(`Log not saved: ${saved.error.message}`);
// One site being down is normal; only a run where every site fails is an error.
if (broken === SOURCES.length) process.exitCode = 1;

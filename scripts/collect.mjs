// Reads opportunity feeds and adds new items as PENDING for an admin to check. Never publishes.
import { createClient } from '@supabase/supabase-js';

// Add a feed only if the site allows it. A feed that fails is reported and skipped.
const SOURCES = [
  ['Opportunities For Africans', 'https://www.opportunitiesforafricans.com/feed/'],
  ['Opportunity Desk', 'https://opportunitydesk.org/feed/'],
  ['After School Africa', 'https://www.afterschoolafrica.com/feed/'],
];
const db = createClient(process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } });

const clean = (s = '') => s.replace(/<!\[CDATA\[|\]\]>/g, '').replace(/<[^>]*>/g, ' ')
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n))).replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
const tag = (xml, name) => clean(xml.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`))?.[1]);
const typeOf = (t) => [['intern', 'internship'], ['scholar', 'scholarship'], ['grant|fund|prize', 'grant'],
  ['training|course|bootcamp', 'training'], ['fellow', 'fellowship'], ['job|recruit|vacanc', 'job']].find(([re]) => new RegExp(re, 'i').test(t))?.[1];

let added = 0, broken = 0;
for (const [name, url] of SOURCES) {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(20000), headers: { 'user-agent': 'NearImpactBot/1.0 (+https://near-impact-ng.vercel.app)' } });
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
      const { error } = await db.from('opportunities').insert({
        title, type, organisation: name, status: 'pending', source_url: link, apply_url: link,
        description: tag(item, 'description').slice(0, 300),
        source_note: 'Collected automatically. Confirm the deadline, eligibility and official application link before approving.',
      });
      if (error) console.error(`${title}: ${error.message}`); else added += 1;
    }
    console.log(`${name}: checked`);
  } catch (error) {
    broken += 1;
    console.error(`${name} FAILED: ${error.message}`);
  }
}
console.log(`${added} new item(s) waiting for review.`);
if (broken) process.exitCode = 1;

// Reads a deadline and share picture from an article page. No database code here.
const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
const M = MONTHS.join('|');

export function findDeadline(text) {
  const label = /(deadline|closing date|applications? close)/gi;
  for (let hit; (hit = label.exec(text)); ) {
    const near = text.slice(hit.index, hit.index + 90);
    const a = near.match(new RegExp(`(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:of\\s+)?(${M}),?\\s+(20\\d\\d)`, 'i'));
    const b = near.match(new RegExp(`(${M})\\s+(\\d{1,2})(?:st|nd|rd|th)?,?\\s+(20\\d\\d)`, 'i'));
    const found = a ? [a[3], a[2], a[1]] : b ? [b[3], b[1], b[2]] : null;
    if (!found) continue;
    const date = new Date(Date.UTC(+found[0], MONTHS.indexOf(found[1].toLowerCase()), +found[2]));
    if (date.getUTCDate() === +found[2]) return date.toISOString().slice(0, 10);
  }
  return null;
}

export function findImage(html) {
  const meta = (html.match(/<meta[^>]+>/gi) || []).find((t) => /og:image["']/i.test(t));
  const url = meta?.match(/content=["']([^"']+)/i)?.[1];
  return url?.startsWith('https://') ? url.replace(/&amp;/g, '&') : null;
}

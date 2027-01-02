// The CSV reader and row checks, used by the dashboard and by the server.
const TYPES = ['fellowship', 'grant', 'internship', 'job', 'scholarship', 'training'];

export function parseCsv(text) {
  const rows = [[]];
  let cell = '', quoted = false;
  text = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ',' || c === '\n') {
      rows.at(-1).push(cell.trim()); cell = '';
      if (c === '\n') rows.push([]);
    } else cell += c;
  }
  rows.at(-1).push(cell.trim());
  const [head, ...body] = rows.filter((r) => r.some(Boolean));
  return body.map((r) => Object.fromEntries(head.map((h, i) => [h.toLowerCase(), r[i] || ''])));
}

export function checkRow(table, r) {
  const errors = [];
  if ((r.title || '').length < 3 || r.title.length > 150) errors.push('title must be 3-150 characters');
  if (!/^https:\/\//i.test(r.source_url || '')) errors.push('source_url must start with https://');
  if (table === 'opportunities') {
    if (!TYPES.includes(r.type)) errors.push(`type must be one of: ${TYPES.join(', ')}`);
    const d = r.closes_on;
    if (d && (!/^\d{4}-\d{2}-\d{2}$/.test(d) || new Date(d + 'T00:00:00Z').toJSON()?.slice(0, 10) !== d)) errors.push('closes_on must be a real date as YYYY-MM-DD');
  } else {
    for (const key of ['organisation', 'state', 'lga']) if ((r[key] || '').length < 2) errors.push(`${key} is required`);
  }
  return errors;
}

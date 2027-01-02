// How one record looks in the dashboard lists.
import { escapeHtml } from './ui/escape-html.js';

// A research record: open the details, check the source, then publish.
const sameKey = (v) => String(v || '').toLowerCase().replace(/[^a-z0-9]/g, '');
export function csvDownload(items) {
  const cell = (v) => `"${String(v ?? '').replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`;
  const text = [Object.keys(items[0] || {}), ...items.map((r) => Object.values(r))].map((row) => row.map(cell).join(',')).join('\n');
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([text], { type: 'text/csv' }));
  link.download = 'subscribers.csv';
  link.textContent = 'Download subscribers (CSV)';
  document.getElementById('admin-csv').replaceChildren(link);
}
export function itemCard(r, all, section) {
  const twins = all.filter((o) => o.id !== r.id && (sameKey(o.title) === sameKey(r.title) || (r.apply_url && section === 'opportunities' && o.apply_url === r.apply_url && o.organisation === r.organisation)));
  const fields = [['Place', [r.lga, r.location, r.state].filter(Boolean).join(', ')], ['Type', r.type || r.types?.join(', ')],
    ['Closes', r.closes_on], ['Benefit', r.reward || r.benefits], ['Description', r.description], ['Check before approving', r.source_note]];
  const link = r.source_url || r.apply_url;
  const button = (status, label) => r.status === status ? '' :
    `<button type="button" data-item="${r.id}" data-status="${status}"${status === 'rejected' ? ' class="is-danger"' : ''}>${label}</button>`;
  return `<article class="admin-record"><div class="admin-record__main">
    <div class="admin-record__top"><h2>${escapeHtml(r.title)}</h2><span class="admin-record__status admin-record__status--${escapeHtml(r.status)}">${escapeHtml(r.status)}</span></div>
    <p class="admin-record__meta">${escapeHtml(r.organisation || '')}</p>
    ${twins.length ? `<p class="admin-record__warning">Possible duplicate of ${twins.length} record(s): ${twins.map((t) => escapeHtml(t.status)).join(', ')}. Compare before approving.</p>` : ''}
    <details${r.status === 'pending' ? ' open' : ''}><summary>Card preview</summary><div data-frame="${r.id}"></div></details>
    <details><summary>View details</summary>
      ${fields.filter(([, v]) => v).map(([k, v]) => `<p class="admin-record__body"><strong>${k}:</strong> ${escapeHtml(String(v))}</p>`).join('')}
      ${/^https?:\/\//i.test(link || '') ? `<p class="admin-record__body"><a href="${escapeHtml(link)}" target="_blank" rel="noopener noreferrer">Open source page</a></p>` : ''}
      <div class="admin-record__actions">
        ${r.source_url ? `<button type="button" data-photo="${r.id}">Find photo</button>` : ''}
        <a href="https://www.google.com/search?tbm=isch&tbs=il:cl&q=${encodeURIComponent(photoPrompt(r))}" target="_blank" rel="noopener noreferrer">Search Google Images</a></div>
      <p class="admin-record__meta">Search words: ${escapeHtml(photoPrompt(r))}</p>
      <p class="admin-record__meta">Right-click a picture, choose "Copy image address", paste it here:</p>
      <input type="url" placeholder="https://…" aria-label="Image address"> <button type="button" data-paste="${r.id}">Preview</button>
      <div></div>
    </details></div>
    <div class="admin-record__actions"><button type="button" data-edit="${r.id}">Edit</button><button type="button" data-delete="${r.id}" class="is-danger">Delete</button>${button('approved', 'Approve')}${button('rejected', r.status === 'approved' ? 'Unpublish' : 'Reject')}</div></article>`;
}
export const photoPrompt = (r) => [`"${r.title}"`, r.organisation, r.state, 'Nigeria'].filter(Boolean).join(' ');

export function recordCard(record, kind) {
  const maker = kind === 'impactmakers';
  const title = maker ? record.full_name : record.title;
  const details = maker
    ? [record.role, record.organisation, record.location, `SDG ${record.sdg}`].filter(Boolean).join(' · ')
    : [record.type, record.organisation, [record.lga, record.state].filter(Boolean).join(', ')].filter(Boolean).join(' · ');
  const body = maker ? record.bio : record.description;
  const id = record.id;
  const canReview = record.status === 'pending';
  return `<article class="admin-record">
    <div class="admin-record__main">
      <div class="admin-record__top"><h2>${escapeHtml(title || 'Untitled')}</h2><span class="admin-record__status admin-record__status--${escapeHtml(record.status)}">${escapeHtml(record.status)}</span></div>
      <p class="admin-record__meta">${escapeHtml(details)}</p>
      ${!maker ? `<div data-frame="${id}"></div>` : record.photo_url ? `<img src="${escapeHtml(record.photo_url)}" alt="Submitted picture" style="max-width:220px;width:100%;border-radius:12px">` : canReview ? '<p class="admin-record__warning">No photo was sent with this application.</p>' : ''}
      ${body ? `<p class="admin-record__body">${escapeHtml(body)}</p>` : ''}
      <details><summary>View all details</summary>${Object.entries(record)
        .filter(([k, v]) => v && !['id', 'user_id', 'photo_url', 'photo_path', 'image'].includes(k))
        .map(([k, v]) => `<p class="admin-record__meta"><strong>${escapeHtml(k.replaceAll('_', ' '))}:</strong> ${escapeHtml(typeof v === 'object' ? JSON.stringify(v).replace(/[{}\[\]"]/g, ' ') : String(v))}</p>`).join('')}</details>
      ${!maker && record.sdgs?.length ? `<p class="admin-record__meta">SDGs: ${record.sdgs.map(Number).join(', ')}</p>` : ''}
      ${!maker ? `<p class="admin-record__meta">Contact: ${escapeHtml(record.contact_email || '')}${record.contact_phone ? ` · ${escapeHtml(record.contact_phone)}` : ''}</p>` : ''}
      ${record.review_note ? `<p class="admin-record__meta">Review note: ${escapeHtml(record.review_note)}</p>` : ''}
    </div>
    ${canReview ? `<div class="admin-record__actions"><button type="button" data-review="approved" data-id="${id}" data-kind="${kind}">Approve</button><button type="button" class="is-danger" data-review="rejected" data-id="${id}" data-kind="${kind}">Reject</button></div>` : ''}
  </article>`;
}

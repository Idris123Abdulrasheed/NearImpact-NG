import { loadCollector } from './admin-collector.js';
import { setRecoveryPin } from './admin-gate.js';
import { framingBox, kindOf } from './ui/card-preview.js';
import { loadTrash } from './admin-trash.js';
import './ui/confirm-actions.js';
import { allowed, loadAccess, markAccess, showDenied } from './admin-access.js';
import './styles/admin-dashboard.css';
import './styles/glass.css';
import { renderMoreLink } from './ui/more-link.js';
import { logout } from './auth.js';
import { supabase } from './supabase.js';
import { initCsvImport } from './admin-csv.js';
import { loadEditable, openEditor } from './admin-editor.js';
import { loadAdmins } from './admin-roles.js';
import { apiFetch } from './data/api.js';
import { renderLoader } from './ui/loader.js';
import { escapeHtml } from './ui/escape-html.js';

const state = { section: 'opportunities', status: 'pending' };

function shell() {
  return `
    <main class="admin-page">
      <div class="admin-page__wrap">
        <header class="admin-page__header">
          <div><p class="admin-page__eyebrow">NEARIMPACT ADMIN</p><h1>Administration</h1><p>Review submissions and manage approved community content.</p></div>
          <button type="button" id="admin-recovery">Set recovery PIN</button>
          ${renderMoreLink({ href: '/', label: 'Back to home', direction: 'back' })}
        </header>
        <div class="admin-page__stats" id="admin-stats">${renderLoader({ size: 'lg', variant: 'block', label: 'Loading…' })}</div>
        <nav class="admin-page__tabs" aria-label="Admin sections">
          <button type="button" data-section="opportunities">All opportunities</button>
          <button type="button" data-section="projects">All projects</button>
          <button type="button" data-section="impactmakers">Impactmaker applications</button>
          <button type="button" data-section="projectSubs">Website listings</button>
          <button type="button" data-section="subscribers">Subscribers</button>
          <button type="button" data-section="impactmaker_profiles">Edit impactmakers</button>
          <button type="button" data-section="faq">FAQ</button>
          <button type="button" data-section="partner">Partners</button>
          <button type="button" data-section="story">Success stories</button>
          <button type="button" data-section="team">Team</button>
          <button type="button" data-section="media">Gallery</button>
          <button type="button" data-section="activity">Activities</button>
          <button type="button" data-section="admins">Admins</button>
          <button type="button" data-section="collector">Auto collection</button>
          <button type="button" data-section="trash">🗑 Trash</button>
        </nav>
        <div class="admin-page__filters">
          <label for="admin-status">Status</label>
          <select id="admin-status"><option value="pending">Pending review</option><option value="approved">Approved</option><option value="rejected">Rejected</option><option value="all">All</option></select>
          <button type="button" id="admin-refresh">Refresh</button>
        </div>
        <p class="admin-page__message" id="admin-message" role="status" aria-live="polite"></p>
        <div id="admin-csv"></div>
        <section class="admin-page__records" id="admin-records">${renderLoader({ size: 'lg', variant: 'block', label: 'Loading…' })}</section>
      </div>
    </main>`;
}

async function request(url, options) {
  const response = await apiFetch(url, options);
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || 'Request failed');
  return data;
}

function renderStats(stats) {
  const cards = [
    ['Projects waiting', stats.projects.pending, 'projects'],
    ['Opportunities waiting', stats.opportunities.pending, 'opportunities'],
    ['Website submissions waiting', stats.projectSubs.pending + stats.oppSubs.pending, 'projectSubs'],
    ['Impactmakers waiting', stats.impactmakers.pending, 'impactmakers'],
    ['Published projects', stats.projects.approved, 'projects'],
    ['Published opportunities', stats.opportunities.approved, 'opportunities'],
    ['Activities', stats.activities, 'activity'],
    ['Impact hours', stats.hours, 'activity'],
    ['Subscribers', stats.subscribers, 'subscribers'],
  ];

  // A tilted pie drawn with CSS only. slices = [[name, value, colour], ...]
  const pie = (label, slices) => {
    const total = slices.reduce((sum, [, value]) => sum + value, 0);
    let end = 0;
    const stops = slices.map(([, value, colour]) => {
      const start = end;
      end += total ? (value / total) * 100 : 0;
      return `var(--${colour}) ${start}% ${end}%`;
    });
    const fill = total ? `conic-gradient(${stops.join(',')})` : 'var(--line)';
    const legend = slices
      .map(([name, value, colour]) => `<li><i style="background:var(--${colour})"></i>${name}<b>${value}</b></li>`).join('');
    return `<figure class="admin-pie"><figcaption>${label} (${total})</figcaption>
      <div class="admin-pie__disc" style="background:${fill}" aria-hidden="true"></div>
      <ul>${legend}</ul></figure>`;
  };
  const reviews = (h) => [['approved', h.approved, 'canopy'], ['pending', h.pending, 'sun'], ['rejected', h.rejected, 'clay']];
  document.getElementById('admin-stats').innerHTML =
    cards.map(([label, value, section]) =>
      `<button type="button" class="admin-page__stat" data-section="${section}"><span>${label}</span><strong>${Number(value)}</strong></button>`
    ).join('') +
    `<div class="admin-chart">${
      pie('Subscribers', [['this week', stats.thisWeek, 'indigo'], ['earlier', stats.subscribers - stats.thisWeek, 'sun']]) +
      pie('Projects', reviews(stats.projects)) +
      pie('Opportunities', reviews(stats.opportunities)) +
      pie('Impactmaker applications', reviews(stats.impactmakers))
    }</div>`;
}

// Read-only tables: projects, opportunities and subscribers.
async function loadList(root) {
  try {
    const { items } = await request(`/api/admin/dashboard?list=${state.section}`);
    if (state.section !== 'subscribers') {
      const shown = items.filter((r) => state.status === 'all' || r.status === state.status);
      root.innerHTML = shown.length
        ? `<p class="admin-page__empty">${shown.length} record(s)</p>` + shown.map((r) => itemCard(r, items)).join('')
        : '<p class="admin-page__empty">No records in this view.</p>';
      root.querySelectorAll('[data-edit]').forEach((b) => (b.onclick = () =>
        openEditor(state.section, items.find((r) => r.id === Number(b.dataset.edit)), loadRecords)));
      const table = state.section;
      root.querySelectorAll('[data-frame]').forEach((box) => {
        const record = items.find((r) => r.id === Number(box.dataset.frame));
        framingBox(box, record, table === 'projects' ? 'project' : 'opportunity',
          (image) => request('/api/admin/dashboard', { method: 'PATCH', body: JSON.stringify({ table, id: record.id, image }) }));
      });
      return;
    }
    csvDownload(items);
    const columns = state.section === 'subscribers'
      ? ['email', 'created_at']
      : ['title', 'organisation', state.section === 'projects' ? 'state' : 'location', 'status', 'created_at'];
    const cell = (row, key) =>
      escapeHtml(String(key === 'created_at' && row[key] ? new Date(row[key]).toLocaleDateString() : row[key] ?? ''));
    root.innerHTML = items.length
      ? `<div class="admin-table"><table><thead><tr>${columns.map((c) => `<th>${c === 'created_at' ? 'Added' : c}</th>`).join('')}</tr></thead>
        <tbody>${items.map((row) => `<tr>${columns.map((c) => `<td>${cell(row, c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
      : '<p class="admin-page__empty">Nothing here yet.</p>';
  } catch (error) {
    root.innerHTML = `<p class="admin-page__empty">${escapeHtml(error.message)}</p>`;
  }
}

// A research record: open the details, check the source, then publish.
const sameKey = (v) => String(v || '').toLowerCase().replace(/[^a-z0-9]/g, '');
function csvDownload(items) {
  const cell = (v) => `"${String(v ?? '').replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`;
  const text = [Object.keys(items[0] || {}), ...items.map((r) => Object.values(r))].map((row) => row.map(cell).join(',')).join('\n');
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([text], { type: 'text/csv' }));
  link.download = 'subscribers.csv';
  link.textContent = 'Download subscribers (CSV)';
  document.getElementById('admin-csv').replaceChildren(link);
}
function itemCard(r, all) {
  const twins = all.filter((o) => o.id !== r.id && (sameKey(o.title) === sameKey(r.title) || (r.apply_url && state.section === 'opportunities' && o.apply_url === r.apply_url && o.organisation === r.organisation)));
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
const photoPrompt = (r) => [`"${r.title}"`, r.organisation, r.state, 'Nigeria'].filter(Boolean).join(' ');
function previewPhoto(box, image, save) {
  box.innerHTML = `<img alt="Preview" width="200" referrerpolicy="no-referrer"><p>Use only a picture of this listing that you are allowed to reuse.</p><button type="button" disabled>Use this photo</button>`;
  const img = box.querySelector('img');
  const use = box.querySelector('button');
  img.onload = () => (use.disabled = false);
  img.onerror = () => (box.textContent = 'That link is not a picture that can be shown. Copy the image address, not the page address.');
  img.src = image;
  use.onclick = async () => {
    use.disabled = true;
    try { await save(); use.textContent = 'Saved'; await loadRecords(); }
    catch (error) { use.textContent = error.message; use.disabled = false; }
  };
}
async function handleItem(button) {
  if (button.dataset.delete) {
    const { data, error } = await supabase.from(state.section).delete().eq('id', Number(button.dataset.delete)).select('id');
    if (error || !data.length) return alert(error?.message || 'Not deleted. Check your access, or reload to enter your PIN again.');
    return loadRecords();
  }
  const message = document.getElementById('admin-message');
  const table = state.section;
  const save = (body) => request('/api/admin/dashboard', { method: 'PATCH', body: JSON.stringify({ table, ...body }) });
  const text = button.textContent;
  button.disabled = true;
  button.innerHTML = renderLoader({ size: 'sm', label: 'Working…' }) + ' Working…';
  try {
    if (button.dataset.paste) {
      const image = button.previousElementSibling.value.trim();
      if (!/^https:\/\//i.test(image)) throw new Error('Paste an address that starts with https://');
      previewPhoto(button.nextElementSibling, image, () => save({ id: Number(button.dataset.paste), image }));
    } else if (button.dataset.photo) {
      const id = Number(button.dataset.photo);
      const { image } = await request(`/api/admin/dashboard?table=${table}&photo=${id}`);
      const box = button.closest('details').lastElementChild;
      previewPhoto(box, image, () => save({ id, image }));
    } else {
      await save({ id: Number(button.dataset.item), status: button.dataset.status });
      renderStats(await request('/api/admin/dashboard'));
      await loadRecords();
      return;
    }
  } catch (error) {
    message.textContent = error.message;
    alert(`${error.message}. You can use Search Google Images and paste a picture link instead.`);
  }
  button.disabled = false;
  button.textContent = text;
}

function recordCard(record, kind) {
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

// The list keeps its height while it reloads, so the page does not jump to the footer.
async function loadRecords() {
  const list = document.getElementById('admin-records');
  const y = window.scrollY;
  list.style.minHeight = `${list.offsetHeight}px`;
  try { await fillRecords(); }
  finally {
    list.style.minHeight = '';
    window.scrollTo({ top: y, behavior: 'instant' });
  }
}

async function fillRecords() {
  const root = document.getElementById('admin-records');
  const message = document.getElementById('admin-message');
  markAccess(document.querySelector('.admin-page'));
  if (!allowed(state.section)) {
    root.textContent = 'Nothing has been added to your access yet. Ask the master admin.';
    return;
  }
  root.innerHTML = renderLoader({ size: 'lg', variant: 'block', label: 'Loading records…' });
  message.textContent = '';
  const csv = document.getElementById('admin-csv');
  csv.innerHTML = '';
  if (state.section === 'collector') {
    document.querySelector('.admin-page__filters').hidden = true;
    return loadCollector(root);
  }
  if (state.section === 'trash') {
    document.querySelector('.admin-page__filters').hidden = true;
    return loadTrash(root);
  }
  if (state.section === 'admins') {
    document.querySelector('.admin-page__filters').hidden = true;
    return loadAdmins(root);
  }
  if (['impactmaker_profiles', 'faq', 'partner', 'story', 'team', 'media', 'activity'].includes(state.section)) {
    document.querySelector('.admin-page__filters').hidden = true;
    return loadEditable(root, state.section);
  }
  if (['projects', 'opportunities'].includes(state.section)) {
    const table = state.section;
    initCsvImport(csv, table,
      (rows) => request('/api/admin/dashboard', { method: 'POST', body: JSON.stringify({ table, rows }) }),
      async (text) => { await loadRecords(); message.textContent = text; });
  }
  const isList = ['projects', 'opportunities', 'subscribers'].includes(state.section);
  document.querySelector('.admin-page__filters').hidden = state.section === 'subscribers';
  if (isList) return loadList(root);
  try {
    const isMaker = state.section === 'impactmakers';
    const path = !isMaker ? '/api/admin/submissions' : '/api/admin/impactmakers';
    const key = !isMaker ? 'submissions' : 'impactmakers';
    const data = await request(`${path}?status=${encodeURIComponent(state.status)}`);
    let records = data[key] || [];
    root.innerHTML = records.length
      ? records.map((record) => recordCard(record, isMaker ? 'impactmakers' : 'listings')).join('')
      : '<p class="admin-page__empty">No records in this view.</p>';
    if (!isMaker) root.querySelectorAll('[data-frame]').forEach((box) => {
      const record = records.find((r) => r.id === Number(box.dataset.frame));
      framingBox(box, record, kindOf(record.type),
        (image) => request(path, { method: 'PATCH', body: JSON.stringify({ id: record.id, image }) }));
    });
  } catch (error) {
    root.innerHTML = '<p class="admin-page__empty">Could not load records.</p>';
    message.textContent = error.message;
  }
}

export function renderAdminDashboard() { return shell(); }

// Shown instead of the dashboard when the visitor may not use it.
async function showNoAccess(root, error) {
  const { data } = await supabase.auth.getSession();
  const email = data.session?.user.email;
  root.querySelectorAll('.admin-page__tabs, .admin-page__filters, #admin-records, #admin-message')
    .forEach((el) => (el.hidden = true));
  const text = email
    ? `You are signed in as ${email}. This account is not an administrator.`
    : error.message;
  const label = email ? 'Log out and use another account' : 'Log in';
  const box = document.getElementById('admin-stats');
  box.classList.add('admin-page__gate');
  box.innerHTML = `<p>${escapeHtml(text)}</p><button type="button" class="glass-btn">${label}</button>`;
  box.querySelector('button').addEventListener('click', async (event) => {
    event.currentTarget.disabled = true;
    event.currentTarget.innerHTML = renderLoader({ size: 'sm', label: 'Please wait…' }) + ' Please wait…';
    if (email && !(await logout())) return window.location.reload();
    window.location.assign('/login.html?next=/admin.html');
  });
}

export async function initAdminDashboard() {
  const root = document.querySelector('.admin-page');
  if (!root) return;
  try {
    const stats = await request('/api/admin/dashboard');
    renderStats(stats);
  } catch (error) {
    await showNoAccess(root, error);
    return;
  }
  state.section = (await loadAccess()) || state.section;
  root.querySelectorAll('[data-section]').forEach((b) => b.classList.toggle('is-active', b.dataset.section === state.section));
  await loadRecords();
  document.getElementById('admin-recovery').addEventListener('click', setRecoveryPin);
  root.addEventListener('click', async (event) => {
    const tab = event.target.closest('[data-section]');
    if (tab) {
      if (!allowed(tab.dataset.section)) return showDenied();
      state.section = tab.dataset.section;
      root.querySelectorAll('[data-section]').forEach((button) => button.classList.toggle('is-active', button.dataset.section === state.section));
      await loadRecords();
      return;
    }
    const item = event.target.closest('[data-item], [data-photo], [data-paste], [data-delete]');
    if (item) return handleItem(item);
    const review = event.target.closest('[data-review]');
    if (!review) return;
    const decision = review.dataset.review;
    const kind = review.dataset.kind;
    if (!window.confirm(`${decision === 'approved' ? 'Approve and publish' : 'Reject'} this ${kind === 'listings' ? 'listing' : 'impactmaker'}?`)) return;
    review.disabled = true;
    review.innerHTML = renderLoader({ size: 'sm', label: 'Saving…' }) + ' Saving…';
    try {
      const path = kind === 'listings' ? '/api/admin/submissions' : '/api/admin/impactmakers';
      const data = await request(path, { method: 'PATCH', body: JSON.stringify({ id: Number(review.dataset.id), decision }) });
      document.getElementById('admin-message').textContent = data.message || 'Review saved.';
      const stats = await request('/api/admin/dashboard');
      renderStats(stats);
      await loadRecords();
    } catch (error) {
      document.getElementById('admin-message').textContent = error.message;
      review.disabled = false;
    }
  });
  document.getElementById('admin-status').addEventListener('change', async (event) => {
    state.status = event.target.value;
    await loadRecords();
  });
  document.getElementById('admin-refresh').addEventListener('click', async () => {
    const stats = await request('/api/admin/dashboard');
    renderStats(stats);
    await loadRecords();
  });
}

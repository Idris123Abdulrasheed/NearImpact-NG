import { loadCollector } from './admin-collector.js';
import { renderStats } from './admin-stats.js';
import { csvDownload, itemCard, recordCard } from './admin-cards.js';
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

const PAGE = 100; // cards drawn at a time; "Show more" adds the next ones
const state = { section: 'opportunities', status: 'pending', limit: PAGE };

function addShowMore(root, total) {
  if (total <= state.limit) return;
  const more = document.createElement('button');
  more.type = 'button';
  more.className = 'glass-btn';
  more.textContent = `Show more (${total - state.limit} left)`;
  more.onclick = () => { state.limit += PAGE; loadRecords(); };
  root.append(more);
}

function shell() {
  return `
    <main class="admin-page">
      <div class="admin-page__wrap">
        <header class="admin-page__header">
          <div><p class="admin-page__eyebrow">NEARIMPACT ADMIN</p><h1>Administration</h1><p>Review submissions and manage approved community content.</p></div>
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

// Read-only tables: projects, opportunities and subscribers.
async function loadList(root) {
  try {
    const { items } = await request(`/api/admin/dashboard?list=${state.section}`);
    if (state.section !== 'subscribers') {
      const shown = items.filter((r) => state.status === 'all' || r.status === state.status);
      root.innerHTML = shown.length
        ? `<p class="admin-page__empty">${shown.length} record(s)</p>` + shown.slice(0, state.limit).map((r) => itemCard(r, items, state.section)).join('')
        : '<p class="admin-page__empty">No records in this view.</p>';
      addShowMore(root, shown.length);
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
      ? records.slice(0, state.limit).map((record) => recordCard(record, isMaker ? 'impactmakers' : 'listings')).join('')
      : '<p class="admin-page__empty">No records in this view.</p>';
    addShowMore(root, records.length);
    if (!isMaker) root.querySelectorAll('[data-frame]').forEach((box) => {
      const record = records.find((r) => r.id === Number(box.dataset.frame));
      framingBox(box, record, kindOf(record.type),
        record.status === 'pending' ? (image) => request(path, { method: 'PATCH', body: JSON.stringify({ id: record.id, image }) }) : null);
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
  root.addEventListener('click', async (event) => {
    const tab = event.target.closest('[data-section]');
    if (tab) {
      if (!allowed(tab.dataset.section)) return showDenied();
      state.section = tab.dataset.section;
      state.limit = PAGE;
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
    state.limit = PAGE;
    await loadRecords();
  });
  document.getElementById('admin-refresh').addEventListener('click', async () => {
    const stats = await request('/api/admin/dashboard');
    renderStats(stats);
    await loadRecords();
  });
}

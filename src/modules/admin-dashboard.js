import './styles/admin-dashboard.css';
import './styles/glass.css';
import { renderMoreLink } from './ui/more-link.js';
import { logout } from './auth.js';
import { supabase } from './supabase.js';
import { apiFetch } from './data/api.js';
import { renderLoader } from './ui/loader.js';
import { escapeHtml } from './ui/escape-html.js';

const state = { section: 'projectSubs', status: 'pending' };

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
          <button type="button" data-section="projectSubs" class="is-active">Project submissions</button>
          <button type="button" data-section="oppSubs">Opportunity submissions</button>
          <button type="button" data-section="impactmakers">Impactmaker applications</button>
          <button type="button" data-section="projects">Published projects</button>
          <button type="button" data-section="opportunities">Published opportunities</button>
          <button type="button" data-section="subscribers">Subscribers</button>
        </nav>
        <div class="admin-page__filters">
          <label for="admin-status">Status</label>
          <select id="admin-status"><option value="pending">Pending review</option><option value="approved">Approved</option><option value="rejected">Rejected</option><option value="all">All</option></select>
          <button type="button" id="admin-refresh">Refresh</button>
        </div>
        <p class="admin-page__message" id="admin-message" role="status" aria-live="polite"></p>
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
    ['Pending projects', stats.projectSubs.pending, 'projectSubs'],
    ['Pending opportunities', stats.oppSubs.pending, 'oppSubs'],
    ['Pending impactmakers', stats.impactmakers.pending, 'impactmakers'],
    ['Subscribers', stats.subscribers, 'subscribers'],
    ['Published projects', stats.projects, 'projects'],
    ['Published opportunities', stats.opportunities, 'opportunities'],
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
      pie('Project submissions', reviews(stats.projectSubs)) +
      pie('Opportunity submissions', reviews(stats.oppSubs)) +
      pie('Impactmaker applications', reviews(stats.impactmakers))
    }</div>`;
}

// Read-only tables: projects, opportunities and subscribers.
async function loadList(root) {
  try {
    const { items } = await request(`/api/admin/dashboard?list=${state.section}`);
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
      ${body ? `<p class="admin-record__body">${escapeHtml(body)}</p>` : ''}
      ${!maker && record.sdgs?.length ? `<p class="admin-record__meta">SDGs: ${record.sdgs.map(Number).join(', ')}</p>` : ''}
      ${!maker ? `<p class="admin-record__meta">Contact: ${escapeHtml(record.contact_email || '')}${record.contact_phone ? ` · ${escapeHtml(record.contact_phone)}` : ''}</p>` : ''}
      ${record.review_note ? `<p class="admin-record__meta">Review note: ${escapeHtml(record.review_note)}</p>` : ''}
    </div>
    ${canReview ? `<div class="admin-record__actions"><button type="button" data-review="approved" data-id="${id}" data-kind="${kind}">Approve</button><button type="button" class="is-danger" data-review="rejected" data-id="${id}" data-kind="${kind}">Reject</button></div>` : ''}
  </article>`;
}

async function loadRecords() {
  const root = document.getElementById('admin-records');
  const message = document.getElementById('admin-message');
  root.innerHTML = renderLoader({ size: 'lg', variant: 'block', label: 'Loading records…' });
  message.textContent = '';
  const isList = ['projects', 'opportunities', 'subscribers'].includes(state.section);
  document.querySelector('.admin-page__filters').hidden = isList;
  if (isList) return loadList(root);
  try {
    const isMaker = state.section === 'impactmakers';
    const path = !isMaker ? '/api/admin/submissions' : '/api/admin/impactmakers';
    const key = !isMaker ? 'submissions' : 'impactmakers';
    const data = await request(`${path}?status=${encodeURIComponent(state.status)}`);
    const opportunityTypes = ['fellowship', 'grant', 'internship', 'job'];
    let records = data[key] || [];
    if (!isMaker) {
      records = records.filter((r) => opportunityTypes.includes(r.type) === (state.section === 'oppSubs'));
    }
    root.innerHTML = records.length
      ? records.map((record) => recordCard(record, isMaker ? 'impactmakers' : 'listings')).join('')
      : '<p class="admin-page__empty">No records in this view.</p>';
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
    if (email) await logout();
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
  await loadRecords();
  root.addEventListener('click', async (event) => {
    const tab = event.target.closest('[data-section]');
    if (tab) {
      state.section = tab.dataset.section;
      root.querySelectorAll('[data-section]').forEach((button) => button.classList.toggle('is-active', button.dataset.section === state.section));
      await loadRecords();
      return;
    }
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

// Master admin only: add admins and choose what each one can change.
import { supabase } from './supabase.js';
import { escapeHtml } from './ui/escape-html.js';

const SECTIONS = ['projects', 'opportunities', 'content', 'impactmakers', 'subscribers'];

export async function loadAdmins(root) {
  const { data, error } = await supabase.rpc('list_admins');
  if (error || !data.length) { root.textContent = error?.message || 'Only the master admin can manage admins.'; return; }
  root.innerHTML = `<form class="admin-record admin-roles"><div><h2>Add or change an admin</h2>
    <input type="email" name="email" placeholder="Their sign-up email" required>
    <p class="admin-roles__choices">${SECTIONS.map((s) => `<label><input type="checkbox" name="s" value="${s}"> ${s}</label> `).join('')}</p>
    <button type="submit">Save</button> <button type="button" data-remove class="is-danger">Remove this admin</button><p role="status"></p></div></form>
    ${data.map((a) => `<article class="admin-record"><p><strong>${escapeHtml(a.email)}</strong> ${a.role === 'master' ? 'Master: everything' : escapeHtml(a.sections.join(', ') || 'view only')}</p></article>`).join('')}`;
  const form = root.querySelector('form');
  const save = async (allowed) => {
    if (!form.reportValidity()) return;
    const { data: result, error: failed } = await supabase.rpc('set_admin', { target: form.elements.email.value.trim(), allowed });
    if (result === 'ok') return loadAdmins(root);
    form.querySelector('[role="status"]').textContent = failed?.message || result;
  };
  form.onsubmit = (e) => { e.preventDefault(); save([...form.querySelectorAll('[name=s]:checked')].map((c) => c.value)); };
  root.querySelector('[data-remove]').onclick = () => save(null);
}

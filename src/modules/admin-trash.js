// Master only: everything deleted or rejected, with restore.
import { supabase } from './supabase.js';
import { escapeHtml } from './ui/escape-html.js';

export async function loadTrash(root) {
  const { data, error } = await supabase.from('trash').select('*').order('at', { ascending: false }).limit(100);
  if (error) { root.textContent = error.message; return; }
  root.innerHTML = data.map((x) => {
    const r = x.record;
    const name = r.title || r.full_name || r.data?.q || r.data?.name || r.data?.title || r.payload?.title || `Record ${r.id}`;
    return `<article class="admin-record"><h2>${escapeHtml(String(name))}</h2>
      <p class="admin-record__meta">${escapeHtml(x.action)} · ${escapeHtml(x.table_name.replaceAll('_', ' '))} · ${new Date(x.at).toLocaleString()}</p>
      <div class="admin-record__actions"><button type="button" data-trash="restore_trash" data-id="${x.id}">Restore</button>
      <button type="button" class="is-danger" data-trash="purge_trash" data-id="${x.id}">Delete forever</button></div></article>`;
  }).join('') || '<p class="admin-page__empty">The Trash is empty.</p>';
  root.querySelectorAll('[data-trash]').forEach((button) => (button.onclick = async () => {
    const result = await supabase.rpc(button.dataset.trash, { item: Number(button.dataset.id) });
    if (result.data !== 'ok') { alert(result.error?.message || result.data); return; }
    loadTrash(root);
  }));
}

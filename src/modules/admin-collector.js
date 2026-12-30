// The automatic collector: its recent runs and the direct publishing switch.
import { supabase } from './supabase.js';
import { escapeHtml } from './ui/escape-html.js';

export async function loadCollector(root) {
  const [settings, runs] = await Promise.all([
    supabase.from('collector_settings').select('auto_publish').eq('id', 1).maybeSingle(),
    supabase.from('collector_runs').select('*').order('at', { ascending: false }).limit(10),
  ]);
  if (runs.error) { root.textContent = runs.error.message; return; }
  root.innerHTML = `<article class="admin-record"><h2>Direct publishing</h2>
      <label><input type="checkbox" id="auto" ${settings.data?.auto_publish ? 'checked' : ''}> Publish at once when an item has a picture and a deadline</label>
      <p class="admin-record__meta">Everything else waits for your review. Only the master can change this.</p>
      <p><a href="https://github.com/Idris123Abdulrasheed/NearImpact-NG/actions" target="_blank" rel="noopener">Run a collection now on GitHub</a></p>
      <p role="status"></p></article>
    ${runs.data.map((run) => `<article class="admin-record"><h2>${new Date(run.at).toLocaleString()}</h2>
      <p class="admin-record__meta" style="white-space:pre-line">${escapeHtml(run.log)}</p></article>`).join('')
      || '<p class="admin-page__empty">No collection has run yet.</p>'}`;
  const box = root.querySelector('#auto');
  box.onchange = async () => {
    const { data, error } = await supabase.from('collector_settings').update({ auto_publish: box.checked }).eq('id', 1).select();
    const ok = !error && data.length;
    if (!ok) box.checked = !box.checked;
    root.querySelector('[role="status"]').textContent = ok ? 'Saved.' : 'Only the master admin can change this.';
  };
}

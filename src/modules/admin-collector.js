// The automatic collector: its recent runs. Everything it finds waits for review.
import { supabase } from './supabase.js';
import { escapeHtml } from './ui/escape-html.js';

export async function loadCollector(root) {
  const runs = await supabase.from('collector_runs').select('*').order('at', { ascending: false }).limit(10);
  if (runs.error) { root.textContent = runs.error.message; return; }
  root.innerHTML = `<article class="admin-record"><h2>Automatic collection</h2>
      <p class="admin-record__meta">Everything collected waits for your review.</p>
      <p><a href="https://github.com/Idris123Abdulrasheed/NearImpact-NG/actions" target="_blank" rel="noopener">Run a collection now on GitHub</a></p></article>
    ${runs.data.map((run) => `<article class="admin-record"><h2>${new Date(run.at).toLocaleString()}</h2>
      <p class="admin-record__meta" style="white-space:pre-line">${escapeHtml(run.log)}</p></article>`).join('')
      || '<p class="admin-page__empty">No collection has run yet.</p>'}`;
}

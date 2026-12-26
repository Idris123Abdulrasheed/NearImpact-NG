// Content added in the dashboard. If there is none, each section keeps its built-in list.
import { supabase } from '../supabase.js';
import { escapeHtml } from '../ui/escape-html.js';

let rows = [];
try {
  if (supabase) {
    const { data } = await supabase.from('site_content').select('id,kind,data').eq('visible', true)
      .order('position').order('id').abortSignal(AbortSignal.timeout(4000));
    rows = data || [];
  }
} catch (error) {
  console.error('Could not load site content:', error);
}

// Every value is escaped here because the section templates insert it as HTML.
export const siteContent = (kind, fallback) => {
  const found = rows.filter((r) => r.kind === kind)
    .map((r) => ({ id: r.id, ...Object.fromEntries(Object.entries(r.data).map(([k, v]) => [k, escapeHtml(String(v))])) }));
  return found.length ? found : fallback;
};

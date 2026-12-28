// Records crashes on visitors' devices. Admins read them in the Supabase error_logs table.
import { supabase } from '../supabase.js';

let sent = 0;
function report(message) {
  if (!supabase || sent >= 5 || !import.meta.env.PROD) return; // a few per visit is enough
  sent += 1;
  supabase.from('error_logs')
    .insert({ page: location.pathname.slice(0, 200), message: String(message).slice(0, 500) })
    .then(() => {}, () => {});
}
window.addEventListener('error', (e) => report(`${e.message} (${e.filename?.split('/').pop()}:${e.lineno})`));
window.addEventListener('unhandledrejection', (e) => report(e.reason?.message || e.reason));

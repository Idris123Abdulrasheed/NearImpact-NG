// What the signed-in admin may open. The database enforces it; this makes it clear on screen.
import { supabase } from './supabase.js';
import { dismissable } from './ui/dismissable.js';

const NEEDS = {
  opportunities: 'opportunities', projects: 'projects', projectSubs: 'projects', trash: 'master', collector: 'opportunities',
  impactmakers: 'impactmakers', impactmaker_profiles: 'impactmakers', subscribers: 'subscribers',
  faq: 'content', partner: 'content', story: 'content', team: 'content', media: 'content', activity: 'content',
  admins: 'master',
};
const SENSITIVE = ['subscribers', 'admins', 'trash']; // hidden altogether, not just locked
let access = { role: 'editor', sections: [] };

export const allowed = (section) => access.role === 'master' || access.sections.includes(NEEDS[section])
  || (section === 'projectSubs' && access.sections.includes('opportunities'));

export async function loadAccess() {
  const { data } = await supabase.rpc('my_access');
  if (data?.[0]) access = data[0];
  return Object.keys(NEEDS).find(allowed) || null;
}

export function markAccess(root) {
  root.querySelectorAll('[data-section]').forEach((el) => {
    const open = allowed(el.dataset.section);
    el.hidden = !open && SENSITIVE.includes(el.dataset.section);
    el.classList.toggle('is-locked', !open);
  });
}

export function showDenied() {
  const dialog = document.createElement('dialog');
  dialog.className = 'admin-editor';
  dialog.innerHTML = `<div style="text-align:center"><p style="font-size:2rem;margin:0">🔒</p><h2>Not in your access yet</h2>
    <p>Only the master admin, or someone they've given it to, can open this area.</p>
    <p>If you need it, just ask the master admin.</p><button type="button">Okay</button></div>`;
  const close = () => dialog.remove();
  dialog.querySelector('button').onclick = close;
  dialog.addEventListener('cancel', close);
  dismissable(dialog, close);
  document.body.append(dialog);
  dialog.showModal();
}

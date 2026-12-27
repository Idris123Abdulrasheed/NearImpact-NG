import { dismissable } from './ui/dismissable.js';
// Asks for the admin PIN each time the dashboard is opened. The database checks it.
import { supabase } from './supabase.js';

export async function passGate() {
  if (!supabase) return true;
  const { data: auth } = await supabase.auth.getSession();
  if (!auth.session) { location.replace('/login.html'); return false; } // each device signs in once
  const { data: isAdmin } = await supabase.rpc('is_nearimpact_admin');
  if (isAdmin !== true) return true; // the dashboard shows "no access"
  const dialog = document.createElement('dialog');
  dialog.className = 'admin-editor';
  dialog.innerHTML = `<form><h2>Admin PIN</h2><p>First time? The PIN you type now becomes your PIN.</p>
    <label>6 to 12 digits<input name="pin" type="password" inputmode="numeric" autocomplete="off" pattern="[0-9]{6,12}" required></label>
    <p role="status"></p><button type="submit">Unlock</button></form>`;
  const leave = () => location.assign('/');
  dialog.addEventListener('cancel', leave); // the Esc key
  dismissable(dialog, leave);
  document.body.append(dialog);
  dialog.showModal();
  return new Promise((resolve) => {
    const form = dialog.querySelector('form');
    form.onsubmit = async (event) => {
      event.preventDefault();
      const { data, error } = await supabase.rpc('unlock_admin', { pin: form.elements.pin.value });
      if (data !== 'ok') { form.querySelector('[role="status"]').textContent = error?.message || data; return; }
      dialog.remove();
      resolve(true);
    };
  });
}

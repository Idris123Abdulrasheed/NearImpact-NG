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
    <p role="status"></p><button type="submit">Unlock</button> <button type="button" data-forgot>Forgot PIN?</button></form>`;
  const leave = () => location.assign('/');
  dialog.addEventListener('cancel', leave); // the Esc key
  dismissable(dialog, leave);
  document.body.append(dialog);
  dialog.showModal();
  return new Promise((resolve) => {
    const form = dialog.querySelector('form');
    dialog.querySelector('[data-forgot]').onclick = () => resetPin(dialog);
    form.onsubmit = async (event) => {
      event.preventDefault();
      const { data, error } = await supabase.rpc('unlock_admin', { pin: form.elements.pin.value });
      if (data !== 'ok') { form.querySelector('[role="status"]').textContent = error?.message || data; return; }
      dialog.remove();
      resolve(true);
    };
  });
}

// Clears the PIN so a new one can be set: with the 4-digit recovery PIN, or, if none is set, the account password.
async function resetPin(gate) {
  const box = gate.querySelector('[role="status"]');
  const { data: hasRecovery } = await supabase.rpc('has_recovery_pin');
  if (gate.querySelector('[data-reset]')) return;
  if (hasRecovery === true) {
    box.insertAdjacentHTML('beforebegin', '<label>Your 4-digit recovery PIN<input name="recovery" type="password" inputmode="numeric" maxlength="4" autocomplete="off"></label><button type="button" data-reset>Reset my PIN</button>');
    gate.querySelector('[data-reset]').onclick = async () => {
      const reset = await supabase.rpc('reset_pin_with_recovery', { pin: gate.querySelector('[name="recovery"]').value });
      if (reset.data !== 'ok') { box.textContent = reset.error?.message || reset.data; return; }
      location.reload();
    };
    return;
  }
  box.insertAdjacentHTML('beforebegin', '<label>Your account password<input name="password" type="password" autocomplete="current-password"></label><button type="button" data-reset>Reset my PIN</button>');
  gate.querySelector('[data-reset]').onclick = async () => {
    const { data } = await supabase.auth.getSession();
    const signed = await supabase.auth.signInWithPassword({ email: data.session.user.email, password: gate.querySelector('[name="password"]').value });
    if (signed.error) { box.textContent = 'That password is not correct.'; return; }
    const reset = await supabase.rpc('reset_my_pin');
    if (reset.data !== 'ok') { box.textContent = reset.error?.message || reset.data; return; }
    location.reload();
  };
}

export function setRecoveryPin() {
  const dialog = document.createElement('dialog');
  dialog.className = 'admin-editor';
  dialog.innerHTML = `<form><h2>Recovery PIN</h2><p>"Forgot PIN?" will ask for these 4 digits. Do not reuse your bank PIN.</p>
    <label>4 digits<input name="pin" type="password" inputmode="numeric" pattern="[0-9]{4}" maxlength="4" autocomplete="off" required></label>
    <label>Type them again<input name="again" type="password" inputmode="numeric" maxlength="4" autocomplete="off" required></label>
    <p role="status"></p><button type="submit">Save</button> <button type="button" data-close>Close</button></form>`;
  const close = () => dialog.remove();
  dialog.querySelector('[data-close]').onclick = close;
  dialog.addEventListener('cancel', close);
  dismissable(dialog, close);
  document.body.append(dialog);
  dialog.showModal();
  const form = dialog.querySelector('form');
  form.onsubmit = async (event) => {
    event.preventDefault();
    const note = form.querySelector('[role="status"]');
    const pin = form.elements.pin.value;
    if (pin !== form.elements.again.value) { note.textContent = 'The two do not match.'; return; }
    const saved = await supabase.rpc('set_recovery_pin', { pin });
    note.textContent = saved.error ? 'Run 022_sdg_tags_recovery_pin.sql first.' : saved.data === 'ok' ? 'Saved.' : saved.data;
  };
}

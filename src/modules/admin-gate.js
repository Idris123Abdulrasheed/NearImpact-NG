// Asks for the 6-digit authenticator code each time the dashboard is opened.
import { supabase } from './supabase.js';

export async function passGate() {
  if (!supabase) return true;
  const { data: session } = await supabase.auth.getSession();
  const { data: isAdmin } = await supabase.rpc('is_nearimpact_admin');
  if (!session.session || isAdmin !== true) return true; // the dashboard shows "no access"

  const mfa = supabase.auth.mfa;
  const { data: list, error } = await mfa.listFactors();
  if (error) { alert(error.message); return false; }
  let factor = list.totp[0];
  let setup = '';
  if (!factor) {
    for (const old of list.all.filter((f) => f.status !== 'verified')) await mfa.unenroll({ factorId: old.id });
    const enrolled = await mfa.enroll({ factorType: 'totp', friendlyName: 'NearImpact admin' });
    if (enrolled.error) { alert(enrolled.error.message); return false; }
    factor = enrolled.data;
    setup = `<p>One-time setup: scan this with Google Authenticator.</p><img src="${factor.totp.qr_code}" alt="QR code" width="200"><p style="overflow-wrap:anywhere">Or type this key: ${factor.totp.secret}</p>`;
  }
  const dialog = document.createElement('dialog');
  dialog.className = 'admin-editor';
  dialog.innerHTML = `<form><h2>Admin code</h2>${setup}<label>6-digit code<input name="code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" required></label>
    <p role="status"></p><button type="submit">Unlock</button> <a href="/">Leave</a></form>`;
  dialog.addEventListener('cancel', (e) => e.preventDefault());
  document.body.append(dialog);
  dialog.showModal();
  return new Promise((resolve) => {
    const form = dialog.querySelector('form');
    form.onsubmit = async (event) => {
      event.preventDefault();
      const { error: wrong } = await mfa.challengeAndVerify({ factorId: factor.id, code: form.elements.code.value });
      if (wrong) { form.querySelector('[role="status"]').textContent = 'That code did not work. Try the newest one.'; return; }
      dialog.remove();
      resolve(true);
    };
  });
}

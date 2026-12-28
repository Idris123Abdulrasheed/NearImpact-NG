// Google and LinkedIn users add the details and consent that the sign-up form collects.
import { supabase } from '../supabase.js';
import { STATE_LGAS } from '../data/state-lgas.js';

async function check() {
  if (!supabase || /\/(terms|privacy)\.html$/.test(location.pathname)) return;
  const { data } = await supabase.auth.getSession();
  const user = data.session?.user;
  if (!user || user.app_metadata.provider === 'email' || user.user_metadata.terms_accepted_at) return;

  const dialog = document.createElement('dialog');
  dialog.style.cssText = 'width:min(24rem,92vw);padding:1.5rem;border:0;border-radius:18px';
  const box = 'display:block;box-sizing:border-box;width:100%;margin:4px 0 12px;padding:10px';
  dialog.innerHTML = `<form><h2>One last step</h2>
    <label>WhatsApp number *<input name="phone" type="tel" placeholder="08012345678" style="${box}" required></label>
    <label>State *<select name="state" style="${box}" required><option value="">Select state</option>
      ${Object.keys(STATE_LGAS).map((s) => `<option>${s}</option>`).join('')}</select></label>
    <label>School, organisation or profession<input name="org" maxlength="150" style="${box}"></label>
    <label><input type="checkbox" name="terms" required> I agree to the <a href="/terms.html" target="_blank">Terms</a>
      and <a href="/privacy.html" target="_blank">Privacy Policy</a> *</label>
    <p role="status" style="color:#b23b2e"></p>
    <button type="submit" style="padding:10px 20px">Continue</button> <button type="button" data-out style="padding:10px">Log out</button></form>`;
  dialog.addEventListener('cancel', (e) => e.preventDefault()); // consent cannot be skipped
  document.body.append(dialog);
  dialog.showModal();
  const form = dialog.querySelector('form');
  dialog.querySelector('[data-out]').onclick = async () => { await supabase.auth.signOut(); location.reload(); };
  form.onsubmit = async (event) => {
    event.preventDefault();
    const note = form.querySelector('[role="status"]');
    const phone = form.elements.phone.value.replace(/[\s()-]/g, '');
    if (!/^(\+234|0)[789][01]\d{8}$/.test(phone)) { note.textContent = 'Enter a Nigerian number, like 08012345678.'; return; }
    const details = { phone, state: form.elements.state.value, organisation: form.elements.org.value.trim() };
    const saved = await supabase.rpc('complete_profile', { p_phone: phone, p_state: details.state, p_org: details.organisation });
    const marked = saved.error ? saved : await supabase.auth.updateUser({ data: { ...details, terms_accepted_at: new Date().toISOString() } });
    if (marked.error) { note.textContent = marked.error.message; return; }
    dialog.remove();
  };
}
check();

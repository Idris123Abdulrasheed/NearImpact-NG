// "My profile": the details a member can change. Kept apart from the password form.
import { supabase } from './supabase.js';
import { STATE_LGAS } from './data/state-lgas.js';

const option = (value, label) => `<option value="${value}">${label}</option>`;

export const profileHtml = (roles) => `<div class="account__card"><h1>My profile</h1>
  <p class="account__intro">Keep your details up to date.</p>
  <form id="profile">
    <label>Full name<input name="name" type="text" maxlength="100" placeholder="e.g. Idris Abdulrasheed Adeiza" required></label>
    <label>Email<input name="email" type="email" autocomplete="email" required></label>
    <label>WhatsApp number<input name="phone" type="tel" placeholder="e.g. 08012345678" required></label>
    <label>State<select name="state" required>${option('', 'Select state')}${Object.keys(STATE_LGAS).map((s) => option(s, s)).join('')}</select></label>
    <label>I am a<select name="role">${option('', 'Choose one')}${roles.map((r) => option(r.value, r.label)).join('')}</select></label>
    <label>School, organisation or profession<input name="organisation" type="text" maxlength="150" placeholder="e.g. FUTA"></label>
    <button type="submit">Save profile</button>
    <p class="account__note" role="status"></p>
  </form></div>`;

export async function initProfile() {
  const form = document.getElementById('profile');
  const button = form.querySelector('button');
  const note = form.querySelector('.account__note');
  const say = (text, ok = false) => { note.textContent = text; note.classList.toggle('is-ok', ok); };
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) { button.disabled = true; return say('Please log in to edit your profile.'); }

  const { data, error } = await supabase.from('profiles').select('name, role, phone, state, organisation').eq('id', auth.user.id).single();
  if (error) { button.disabled = true; return say('We could not load your profile. Please reload the page.'); }
  for (const [key, value] of Object.entries(data)) form.elements[key].value = value || '';
  form.elements.email.value = auth.user.email;

  form.onsubmit = async (event) => {
    event.preventDefault();
    const v = (key) => form.elements[key].value.trim();
    const phone = v('phone').replace(/[\s()-]/g, '');
    if (!/^(\+234|0)[789][01]\d{8}$/.test(phone)) return say('Enter a Nigerian number, like 08012345678.');
    button.disabled = true;
    button.textContent = 'Saving…';
    const saved = await supabase.rpc('update_my_profile', {
      p_name: v('name'), p_role: v('role'), p_phone: phone, p_state: v('state'), p_org: v('organisation'),
    });
    let failed = saved.error;
    const newEmail = v('email').toLowerCase() !== auth.user.email.toLowerCase();
    if (!failed) {
      const change = { data: { name: v('name'), role: v('role'), phone, state: v('state'), organisation: v('organisation') } };
      if (newEmail) change.email = v('email');
      failed = (await supabase.auth.updateUser(change)).error;
    }
    button.disabled = false;
    button.textContent = 'Save profile';
    if (failed) return say(failed.message);
    say(newEmail ? 'Saved. Check your email to confirm the new address.' : 'Your profile has been saved.', true);
  };
}

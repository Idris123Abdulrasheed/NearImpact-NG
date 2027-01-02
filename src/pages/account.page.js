import { initPasswordToggle, renderPasswordToggle } from '../modules/ui/password-toggle.js';
import { mountPage } from './page-shell.js';
import { supabase } from '../modules/supabase.js';
import { RULES } from '../modules/ui/register-checks.js';
import { ROLES } from '../modules/auth-form.js';
import { initProfile, profileHtml } from '../modules/profile-form.js';
import '../modules/styles/account.css';
import { deleteAccountHtml, initDeleteAccount } from '../modules/ui/delete-account.js';

// The emailed reset link adds ?reset=1; then only the password card is shown.
const resetting = new URLSearchParams(location.search).has('reset');

const field = (name, label, autocomplete = 'new-password') => `<label>${label}
  <span class="pw-field"><input name="${name}" type="password" autocomplete="${autocomplete}" placeholder="●●●●●●●●" required>${renderPasswordToggle()}</span></label>`;

mountPage({
  title: resetting ? 'Reset password' : 'My profile',
  html: `<main class="account">${resetting ? '' : profileHtml(ROLES)}<div class="account__card">
    <h1>${resetting ? 'Reset password' : 'Change password'}</h1><p class="account__intro">Choose a new password for your account.</p>
    <form id="reset" novalidate>
      ${resetting ? '' : field('current', 'Current password', 'current-password')}
      ${field('password', 'New password')}
      <div class="account__bar"><i></i></div>
      <ul>${RULES.map(([text]) => `<li>${text}</li>`).join('')}</ul>
      ${field('confirm', 'Confirm new password')}
      <p class="account__match"></p>
      <button type="submit">${resetting ? 'Reset password' : 'Change password'}</button>
      <p class="account__note" role="status"></p>
    </form>
  </div>${resetting ? '' : deleteAccountHtml()}</main>`,
  onMounted: async () => {
    if (!resetting) { initProfile(); initDeleteAccount(); }
    const form = document.getElementById('reset');
    const { password, confirm } = form.elements;
    const button = form.querySelector('button[type="submit"]'); // not the show-password buttons
    const note = form.querySelector('.account__note');
    const label = button.textContent;
    const match = form.querySelector('.account__match');
    const score = () => RULES.filter(([, test]) => test(password.value)).length;
    const say = (text, ok = false) => { note.textContent = text; note.classList.toggle('is-ok', ok); };

    form.addEventListener('input', () => {
      const bar = form.querySelector('.account__bar i');
      bar.style.width = `${(score() / RULES.length) * 100}%`;
      bar.style.background = `hsl(${(score() / RULES.length) * 120} 65% 40%)`;
      form.querySelectorAll('li').forEach((li, i) => li.classList.toggle('is-met', RULES[i][1](password.value)));
      const same = password.value === confirm.value;
      match.textContent = confirm.value ? (same ? '✓ Passwords match' : '✗ Passwords do not match') : '';
      match.classList.toggle('is-ok', same);
    });
    form.querySelectorAll('.pw-field').forEach((wrap) => initPasswordToggle(wrap.querySelector('input'), wrap.querySelector('.password-toggle')));

    const { data } = await supabase.auth.getSession();
    if (!data.session) {
      button.disabled = true;
      say(resetting ? 'This link has expired. Use “Forgot password” on the login page to get a new one.' : 'Please log in to manage your account.');
      return;
    }
    form.onsubmit = async (event) => {
      event.preventDefault();
      if (score() < RULES.length) return say('Meet all the password points first.');
      if (password.value !== confirm.value) return say('Passwords do not match.');
      button.disabled = true;
      button.textContent = resetting ? 'Resetting…' : 'Changing…';
      if (!resetting) {
        const check = await supabase.auth.signInWithPassword({ email: data.session.user.email, password: form.elements.current.value });
        if (check.error) {
          button.disabled = false;
          button.textContent = label;
          return say('Your current password is not correct. If you have forgotten it, log out and use Forgot password.');
        }
      }
      const { error } = await supabase.auth.updateUser({ password: password.value });
      if (error) {
        button.disabled = false;
        button.textContent = label;
        return say(error.message);
      }
      say(resetting ? 'Password changed. Taking you to your account…' : 'Password changed.', true);
      if (resetting) setTimeout(() => location.replace('/'), 1500); // already signed in by the reset link
      else { button.disabled = false; button.textContent = label; form.reset(); }
    };
  },
});

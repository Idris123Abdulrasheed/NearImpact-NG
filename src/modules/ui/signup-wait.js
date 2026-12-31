import { dismissable } from './dismissable.js';
// "Check your email" screen after sign-up. The typed details stay in the form behind it.
import { supabase } from '../supabase.js';
import { renderLoader } from './loader.js';
import { escapeHtml } from './escape-html.js';

export function showSignupWait(email, emailInput) {
  const dialog = document.createElement('dialog');
  dialog.className = 'ux-wait';
  dialog.innerHTML = `${renderLoader({ size: 'lg', label: 'Waiting for your confirmation' })}
    <h2>Check your email</h2><p>We've sent a confirmation link to <strong>${escapeHtml(email)}</strong>. Open it to finish. Look in spam too.</p>
    <p><small>Already registered with this email? Log in or use Forgot password instead.</small></p>
    <p role="status"></p><button type="button" data-resend>Resend email</button><button type="button" data-other>Use another email</button><p><a href="/login.html">I've confirmed, log in</a></p>`;
  dialog.addEventListener('cancel', () => dialog.remove());
  dismissable(dialog, () => dialog.remove());
  document.body.append(dialog);
  dialog.showModal();
  const note = dialog.querySelector('[role="status"]');
  const resend = dialog.querySelector('[data-resend]');
  resend.onclick = async () => {
    resend.disabled = true;
    const { error } = await supabase.auth.resend({ type: 'signup', email, options: { emailRedirectTo: `${location.origin}/` } });
    note.textContent = error ? error.message : 'Sent again. You can resend once a minute.';
    setTimeout(() => (resend.disabled = false), 60000);
  };
  dialog.querySelector('[data-other]').onclick = () => { dialog.remove(); emailInput.value = ''; emailInput.focus(); };
}

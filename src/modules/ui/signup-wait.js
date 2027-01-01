// "Check your email" screen after sign-up. The typed details stay in the form behind it.
import { supabase } from '../supabase.js';
import { dismissable } from './dismissable.js';
import { escapeHtml } from './escape-html.js';
import logo from '../../assets/brand/logo.png';
import '../styles/signup-wait.css';

const ARROWS = '<svg class="ux-wait__arrows" viewBox="0 0 32 40" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9h23m-6-6 6 6-6 6M28 31H5m6-6-6 6 6 6"/></svg>';
const MAIL = '<svg class="ux-wait__mail" viewBox="0 0 64 48" aria-hidden="true"><linearGradient id="ni-mail" x1="0" y1="1" x2="1" y2="0"><stop stop-color="#0c5831"/><stop offset="1" stop-color="#499e16"/></linearGradient><rect width="64" height="48" rx="7" fill="url(#ni-mail)"/><path d="M5 8l27 21L59 8" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>';

// idrisadeiza2005@gmail.com is shown as idris.....a2005@gmail.com
function maskEmail(email) {
  const [name, domain] = email.split('@');
  return name.length > 10 ? `${name.slice(0, 5)}.....${name.slice(-5)}@${domain}` : email;
}

// Where the person was before they came to sign up (same-site paths only).
export function returnPath() {
  const next = new URLSearchParams(location.search).get('next');
  return next && /^\/(?![/\\])/.test(next) ? next : '/';
}

export function showSignupWait(email, emailInput) {
  const dialog = document.createElement('dialog');
  dialog.className = 'ux-wait';
  dialog.innerHTML = `<div class="ux-wait__art"><img src="${logo}" alt="NearImpact">${ARROWS}${MAIL}</div>
    <h2>Check your email.</h2><p>We've sent a confirmation link to <strong>${escapeHtml(maskEmail(email))}</strong>. Click it to finish. Look in spam too.</p>
    <p role="status"></p>
    <div class="ux-wait__buttons"><button type="button" data-resend>Resend</button><button type="button" data-other>Use another email</button></div>
    <p class="ux-wait__foot">If you are already registered with this email click <a href="/login.html">login</a> or <a href="/login.html?mode=forgot">forgotten password</a> instead</p>`;
  document.body.append(dialog);
  dialog.showModal();
  // Once the emailed link is opened in this browser, leave this screen for good.
  const { data: watch } = supabase.auth.onAuthStateChange((event, session) => {
    if (session) location.replace(returnPath());
  });
  const close = () => { watch.subscription.unsubscribe(); dialog.remove(); };
  dialog.addEventListener('cancel', close);
  dismissable(dialog, close);
  const note = dialog.querySelector('[role="status"]');
  const resend = dialog.querySelector('[data-resend]');
  resend.onclick = async () => {
    resend.disabled = true;
    const { error } = await supabase.auth.resend({ type: 'signup', email, options: { emailRedirectTo: location.origin + returnPath() } });
    note.textContent = error ? error.message : 'Sent again. You can resend once a minute.';
    setTimeout(() => (resend.disabled = false), 60000);
  };
  dialog.querySelector('[data-other]').onclick = () => { close(); emailInput.value = ''; emailInput.focus(); };
}

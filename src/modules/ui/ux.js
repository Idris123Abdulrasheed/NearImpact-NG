// Site-wide comforts: friendly errors, a loading bar, sign-in messages, and results in view.
import { supabase } from '../supabase.js';
import '../styles/ux.css';

const OFFLINE = "We couldn't connect. Check your internet and try again.";
const FRIENDLY = [
  [/failed to fetch|networkerror|load failed/i, OFFLINE],
  [/different from the old/i, 'Oooh! That is still your old password. Please choose a different one.'],
  [/invalid login credentials/i, "That email or password doesn't match. Try again, or reset your password."],
  [/email not confirmed/i, 'Please open the confirmation email we sent you, then log in.'],
  [/rate limit|security purposes/i, 'Too many tries. Please wait a minute and try again.'],
  [/violates|permission denied|jwt|schema cache|typeerror|is not a function|cannot read|unexpected token/i, 'Something went wrong on our side. Please try again.'],
];
const friendly = (text) => FRIENDLY.find(([re]) => re.test(text))?.[1] || text;

// A thin bar at the top whenever a request takes a moment.
const bar = Object.assign(document.createElement('div'), { className: 'ux-bar', hidden: true });
document.body.append(bar);
let waiting = 0;
const realFetch = window.fetch.bind(window);
window.fetch = async (...args) => {
  waiting += 1;
  const timer = setTimeout(() => { bar.hidden = waiting === 0; }, 300);
  try { return await realFetch(...args); }
  catch (error) { if (error.name === 'AbortError') throw error; throw new TypeError(OFFLINE); }
  finally { waiting -= 1; clearTimeout(timer); if (!waiting) bar.hidden = true; }
};

// Kept for a few seconds so it is still shown on the page you are taken to.
function announce(message) {
  sessionStorage.setItem('ni-toast', message);
  toast(message);
}

export function toast(message) {
  const box = Object.assign(document.createElement('div'), { className: 'ux-toast', role: 'status' });
  const close = Object.assign(document.createElement('button'), { type: 'button', textContent: '×', ariaLabel: 'Close' });
  close.onclick = () => box.remove();
  box.append(message, close);
  document.body.append(box);
  setTimeout(() => box.remove(), 6000);
  setTimeout(() => sessionStorage.removeItem('ni-toast'), 4500);
}

const pending = sessionStorage.getItem('ni-toast');
if (pending) toast(pending);

const seen = new WeakSet();
new MutationObserver(() => {
  document.querySelectorAll('[role="status"], [role="alert"], [class*="error"], #admin-message').forEach((el) => {
    if (el.childElementCount) return;
    const better = friendly(el.textContent);
    if (better !== el.textContent) el.textContent = better;
  });
  // "Received" panels replace long forms, so bring them into view.
  document.querySelectorAll('[class$="__done"]').forEach((el) => {
    if (seen.has(el)) return;
    seen.add(el);
    el.scrollIntoView({ block: 'center' });
  });
}).observe(document.body, { childList: true, subtree: true, characterData: true });
const realAlert = window.alert.bind(window);
window.alert = (message) => realAlert(friendly(String(message)));

// Stay signed in between visits, but not after a week away.
const WEEK = 7 * 24 * 60 * 60 * 1000;
supabase?.auth.onAuthStateChange((event, session) => {
  if (!['INITIAL_SESSION', 'SIGNED_IN', 'SIGNED_OUT'].includes(event)) return;
  const was = localStorage.getItem('ni-signed-in') === '1';
  if (session) {
    const last = Number(localStorage.getItem('ni-last-seen'));
    if (event === 'INITIAL_SESSION' && last && Date.now() - last > WEEK) {
      localStorage.removeItem('ni-last-seen');
      setTimeout(() => supabase.auth.signOut());
      return;
    }
    localStorage.setItem('ni-last-seen', String(Date.now()));
    localStorage.setItem('ni-signed-in', '1');
    if (!was) announce("You have signed in. You're now viewing NearImpact as a registered user.");
  } else if (was) {
    localStorage.removeItem('ni-signed-in');
    localStorage.removeItem('ni-last-seen');
    announce("You have signed out. You're now viewing NearImpact as a guest.");
  }
});

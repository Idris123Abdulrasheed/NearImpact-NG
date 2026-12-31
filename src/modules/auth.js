import { returnPath } from "./ui/signup-wait.js";
import { dismissable } from "./ui/dismissable.js";
/* The one place the site handles sign-in, now backed by Supabase Auth.
   Other files keep using the same functions as before. */
import { supabase, setRememberSession } from "./supabase.js";

let user = null; // { id, name, email, role } | null
let started = false;
const listeners = new Set();

function toUser(authUser) {
  if (!authUser) return null;
  const meta = authUser.user_metadata || {};
  return {
    id: authUser.id,
    email: authUser.email,
    name: meta.name || authUser.email.split("@")[0],
    role: meta.role || null, // display only: never use this for permissions
  };
}

function setUser(authUser) {
  user = toUser(authUser);
  for (const fn of listeners) fn(user);
}

function client() {
  if (!supabase) throw new Error("Sign-in is not set up yet. Check .env.local.");
  return supabase;
}

export function getCurrentUser() {
  return user;
}

export function isLoggedIn() {
  return user !== null;
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

// Runs once per page. Supabase restores a saved session, then tells us
// about every later change (sign in, sign out, token refresh).
export function initAuth() {
  if (!supabase || started) return;
  started = true;
  supabase.auth.onAuthStateChange((_event, session) => setUser(session?.user));
}

export async function login(email, password, remember = false) {
  setRememberSession(remember);
  const { data, error } = await client().auth.signInWithPassword({ email, password });
  if (error) throw new Error(error.message);
  setUser(data.user);
  return user;
}

export async function register(name, email, role, password, details = {}) {
  setRememberSession(true);
  const { data, error } = await client().auth.signUp({
    email,
    password,
    options: { data: { name, role, ...details }, emailRedirectTo: location.origin + returnPath() }, // the database trigger copies these to profiles
  });
  if (error) throw new Error(error.message);
  // Supabase returns no identities when the email is already registered.
  if (data.user?.identities?.length === 0) throw new Error("An account with this email already exists. Log in, or use Forgot password.");
  // With "Confirm email" on (at launch) there is no session yet.
  if (!data.session) throw new Error("Check your email to confirm your account, then log in.");
  setUser(data.user);
  return user;
}

// Asks first, so a stray tap does not sign anyone out.
function confirmLogout() {
  return new Promise((resolve) => {
    const dialog = document.createElement("dialog");
    dialog.style.cssText = "width:min(20rem,90vw);padding:2.5rem 1.5rem 1.5rem;border:0;border-radius:18px;text-align:center";
    dialog.innerHTML = `<h3>Log out?</h3><p>Are you sure you want to log out?</p><button type="button" style="padding:12px 28px;border:0;border-radius:999px;background:#2b5a47;color:#fff;font:inherit;cursor:pointer">Yes, log out</button>`;
    const done = (answer) => { dialog.remove(); resolve(answer); };
    dialog.querySelector("button").onclick = () => done(true);
    dialog.addEventListener("cancel", () => done(false));
    dismissable(dialog, () => done(false));
    document.body.append(dialog);
    dialog.showModal();
  });
}

export async function logout() {
  if (!(await confirmLogout())) return false;
  const { error } = await client().auth.signOut({ scope: "local" });
  if (error) console.error("Logout failed:", error);
  setUser(null);
  return true;
}

export function goToAuth(mode = "login") {
  const params = new URLSearchParams();
  if (mode !== "login") params.set("mode", mode);

  if (!window.location.pathname.endsWith("/login.html")) {
    params.set("next", window.location.pathname + window.location.search + window.location.hash);
  }

  const query = params.toString();
  window.location.assign(`/login.html${query ? `?${query}` : ""}`);
}

export function requireAuth(onAuthenticated) {
  if (isLoggedIn()) {
    onAuthenticated();
    return;
  }
  goToAuth("login");
}

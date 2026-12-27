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
    options: { data: { name, role, ...details } }, // the database trigger copies these to profiles
  });
  if (error) throw new Error(error.message);
  // With "Confirm email" on (at launch) there is no session yet.
  if (!data.session) throw new Error("Check your email to confirm your account, then log in.");
  setUser(data.user);
  return user;
}

export async function logout() {
  const { error } = await client().auth.signOut({ scope: "local" });
  if (error) console.error("Logout failed:", error);
  setUser(null);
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

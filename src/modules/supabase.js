import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
// Ticked "Remember me" (the normal choice) keeps people signed in until they log out.
// Unticked, the session ends when the browser closes.
let remember = null; // null = leave the session where it already is
const authStorage = {
  getItem: (name) => localStorage.getItem(name) || sessionStorage.getItem(name),
  setItem: (name, value) => {
    const brief = remember === null ? sessionStorage.getItem(name) !== null : !remember;
    (brief ? sessionStorage : localStorage).setItem(name, value);
    (brief ? localStorage : sessionStorage).removeItem(name);
  },
  removeItem: (name) => {
    localStorage.removeItem(name);
    sessionStorage.removeItem(name);
  },
};

export function setRememberSession(value) {
  remember = Boolean(value);
}

if (!url || !key) {
  console.warn('NearImpact Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY to .env.local.');
}

export const supabase = url && key
  ? createClient(url, key, {
      auth: {
        storage: authStorage,
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

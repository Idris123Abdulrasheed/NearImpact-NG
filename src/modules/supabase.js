import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
let persistentSession = true;

// Supabase Auth storage adapter preserves the existing Remember me choice:
// checked = localStorage; unchecked = sessionStorage (cleared when the tab closes).
const authStorage = {
  getItem: (name) => localStorage.getItem(name) || sessionStorage.getItem(name),
  setItem: (name, value) => {
    if (persistentSession) {
      localStorage.setItem(name, value);
      sessionStorage.removeItem(name);
    } else {
      sessionStorage.setItem(name, value);
      localStorage.removeItem(name);
    }
  },
  removeItem: (name) => {
    localStorage.removeItem(name);
    sessionStorage.removeItem(name);
  },
};

export function setRememberSession(remember) {
  persistentSession = Boolean(remember);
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

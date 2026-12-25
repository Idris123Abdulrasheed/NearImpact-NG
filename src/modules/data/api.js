import { supabase } from '../supabase.js';

// Adds the current Supabase access token to NearImpact API requests.
// Public requests still work without a signed-in user.
export async function apiFetch(url, options = {}) {
  const headers = new Headers(options.headers || {});
  if (supabase) {
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    if (token) headers.set('Authorization', `Bearer ${token}`);
  }
  if (options.body && !(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  return fetch(url, { ...options, headers });
}

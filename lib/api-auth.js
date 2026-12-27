import { createPublicClient } from './supabase.js';

export function bearerToken(req) {
  const header = req.headers?.authorization || req.headers?.Authorization || '';
  const match = /^Bearer\s+(.+)$/i.exec(header);
  return match ? match[1].trim() : null;
}

export async function getAuthContext(req) {
  const token = bearerToken(req);
  if (!token) return { error: 'Please log in to continue.', status: 401 };
  const client = createPublicClient(token);
  const { data, error } = await client.auth.getUser(token);
  if (error || !data.user) return { error: 'Your session has expired. Please log in again.', status: 401 };
  return { client, user: data.user, token };
}

export async function requireAdmin(req) {
  const context = await getAuthContext(req);
  if (context.error) return context;
  const { data, error } = await context.client.rpc('is_nearimpact_admin');
  if (error) return { error: 'Could not verify administrator access.', status: 500 };
  if (data !== true) return { error: 'Administrator access required.', status: 403 };
  // The token was verified above; this reads whether the authenticator code was entered.
  const claims = JSON.parse(Buffer.from(context.token.split('.')[1], 'base64url').toString());
  if (claims.aal !== 'aal2') return { error: 'Enter your admin code on the dashboard.', status: 403 };
  return context;
}

export function sendError(res, error, fallback = 'Request failed.') {
  console.error(fallback, error);
  return res.status(500).json({ error: fallback });
}

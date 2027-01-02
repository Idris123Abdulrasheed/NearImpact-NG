// "Delete my account" on My profile. The person types their email to confirm.
import { apiFetch } from '../data/api.js';
import { supabase } from '../supabase.js';

export const deleteAccountHtml = () => `<div class="account__card">
  <h1>Delete account</h1><p class="account__intro">This removes your account, applications and listings waiting for review. Published listings stay. It cannot be undone.</p>
  <form id="delete-account" novalidate>
    <label>Type your email to confirm<input name="email" type="email" autocomplete="off" required></label>
    <button type="submit">Delete my account</button>
    <p class="account__note" role="status"></p>
  </form></div>`;

export function initDeleteAccount() {
  const form = document.getElementById('delete-account');
  if (!form) return;
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const button = form.querySelector('button');
    const note = form.querySelector('[role="status"]');
    button.disabled = true;
    note.textContent = 'Deleting…';
    try {
      const response = await apiFetch('/api/account', { method: 'DELETE', body: JSON.stringify({ email: form.elements.email.value }) });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || 'Please log in again, then retry.');
      localStorage.removeItem('ni-had-account');
      await supabase.auth.signOut({ scope: 'local' });
      location.assign('/');
    } catch (error) {
      note.textContent = error.message;
      button.disabled = false;
    }
  });
}

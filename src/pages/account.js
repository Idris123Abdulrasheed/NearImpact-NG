import { mountPage } from './page-shell.js';
import { supabase } from '../modules/supabase.js';
import '../modules/styles/showcase.css';

mountPage({
  title: 'My account',
  html: `<main class="showcase"><h1>My account</h1><form id="account" style="max-width:360px;margin:auto;display:grid;gap:12px">
    <label>Name <input name="name" maxlength="100" style="width:100%;padding:10px"></label>
    <label>New password (leave empty to keep it) <input name="password" type="password" minlength="8" autocomplete="new-password" style="width:100%;padding:10px"></label>
    <button type="submit" style="padding:12px">Save</button><p role="status"></p></form></main>`,
  onMounted: async () => {
    const form = document.getElementById('account');
    const note = form.querySelector('[role="status"]');
    const { data } = await supabase.auth.getSession();
    if (!data.session) { note.textContent = 'Sign in first, or open the newest password reset link from your email.'; return; }
    form.elements.name.value = data.session.user.user_metadata.name || data.session.user.user_metadata.full_name || '';
    form.onsubmit = async (event) => {
      event.preventDefault();
      const password = form.elements.password.value;
      const { error } = await supabase.auth.updateUser({ data: { name: form.elements.name.value.trim() }, ...(password ? { password } : {}) });
      note.textContent = error ? error.message : 'Saved.';
    };
  },
});

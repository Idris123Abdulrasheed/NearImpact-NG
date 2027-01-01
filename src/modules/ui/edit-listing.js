// "Review your listing": the sender can correct it for 15 minutes.
import { supabase } from '../supabase.js';
import { STATE_LGAS } from '../data/state-lgas.js';
import { dismissable } from './dismissable.js';
import { escapeHtml } from './escape-html.js';
import { cardPreview } from './card-preview.js';

const FIELDS = [['title', 'Title', true], ['organisation', 'Organisation', true], ['state', 'State', true], ['lga', 'LGA'],
  ['description', 'Description', true], ['benefits', 'Benefits'], ['apply_url', 'Apply link'], ['contact_email', 'Contact email', true], ['contact_phone', 'Contact phone']];
const STATES = ['International', ...Object.keys(STATE_LGAS)];
const options = (list, value) => ['', ...list].map((x) => `<option value="${x}"${x === value ? ' selected' : ''}>${x || 'Select'}</option>`).join('');

function control([key, , required], row) {
  const value = escapeHtml(row[key] || '');
  const need = required ? ' required' : '';
  if (key === 'state') return `<select name="state"${need}>${options(STATES, row.state)}</select>`;
  if (key === 'lga') return `<select name="lga">${options(STATE_LGAS[row.state] || [], row.lga)}</select>`;
  if (key === 'description') return `<textarea name="description" rows="5"${need}>${value}</textarea>`;
  return `<input name="${key}" type="${key === 'contact_email' ? 'email' : key === 'apply_url' ? 'url' : 'text'}" value="${value}"${need}>`;
}

async function open(id) {
  const { data: row, error } = await supabase.from('listing_submissions').select('*').eq('id', id).single();
  const dialog = document.createElement('dialog');
  dialog.className = 'ux-review ux-edit';
  dialog.innerHTML = error ? '<p>We could not open your listing. Please try again.</p>'
    : `<h2>Review your listing</h2><p>You can make changes for 15 minutes after sending. This is how your card will look.</p>${cardPreview(row)}<form>
      ${FIELDS.map((f) => `<label>${f[1]}${control(f, row)}</label>`).join('')}
      <p role="status"></p><button type="submit">Save changes</button></form>`;
  const close = () => dialog.remove();
  dialog.addEventListener('cancel', close);
  dismissable(dialog, close);
  document.body.append(dialog);
  dialog.showModal();
  dialog.scrollTop = 0;
  const form = dialog.querySelector('form');
  if (!form) return;
  form.elements.state.onchange = () => { form.elements.lga.innerHTML = options(STATE_LGAS[form.elements.state.value] || []); };
  form.onsubmit = async (event) => {
    event.preventDefault();
    const values = Object.fromEntries(FIELDS.map(([key]) => [key, form.elements[key].value.trim()]));
    const saved = await supabase.rpc('update_my_listing', { p_id: id, p: values });
    form.querySelector('[role="status"]').textContent = saved.error?.message || (saved.data === 'ok' ? 'Your changes are saved.' : saved.data);
  };
}

export function offerListingEdit(id) {
  const actions = document.querySelector('.list-project__done-actions');
  if (!id || !actions) return;
  const button = Object.assign(document.createElement('button'), { type: 'button', textContent: 'Review your listing', className: 'list-project__done-btn glass-btn glass-btn--ghost' });
  button.onclick = () => open(id);
  actions.firstElementChild.after(button);
}

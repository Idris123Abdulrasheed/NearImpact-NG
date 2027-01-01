import { shrinkImage } from './ui/shrink-image.js';
import { dismissable } from './ui/dismissable.js';
// One simple form that edits any dashboard record.
import { supabase } from './supabase.js';
import { STATE_LGAS } from './data/state-lgas.js';
import { escapeHtml } from './ui/escape-html.js';

// [column, label, input type]
const FORMS = {
  faq: [['q', 'Question'], ['a', 'Answer', 'textarea']],
  partner: [['name', 'Name'], ['logo', 'Logo', 'image'], ['about', 'About', 'textarea'], ['url', 'Website (https://…)']],
  story: [['name', 'Person’s name'], ['role', 'Role and place'], ['outcome', 'Headline'], ['quote', 'Their words', 'textarea'], ['photo', 'Photo', 'image']],
  team: [['name', 'Name'], ['role', 'Role'], ['bio', 'About', 'textarea'], ['photo', 'Photo', 'image'], ['url', 'Profile link (https://…)']],
  media: [['title', 'Title'], ['description', 'Description', 'textarea'], ['image', 'Picture', 'image'], ['video', 'Video link (optional)'], ['activity', 'Belongs to activity', 'activity']],
  activity: [['title', 'Title'], ['description', 'Description', 'textarea'], ['image', 'Main picture', 'image'], ['hours', 'Impact hours spent (total)', 'number']],
  impactmaker_profiles: [['full_name', 'Name'], ['role', 'Role'], ['organisation', 'Organisation'], ['location', 'Location'], ['bio', 'Bio', 'textarea'], ['position', 'Display order (1 shows first)', 'number'], ['status', 'Status', 'status']],
  projects: [['title', 'Title'], ['organisation', 'Organisation'], ['state', 'State'], ['lga', 'LGA'], ['description', 'Description', 'textarea'], ['benefits', 'Benefits']],
  opportunities: [['title', 'Title'], ['organisation', 'Organisation'], ['location', 'Location'], ['state', 'State or International', 'state'], ['reward', 'Benefit'], ['closes_on', 'Closes on', 'date'], ['description', 'Description', 'textarea'], ['apply_url', 'Apply link']],
};
const isContent = (kind) => ['faq', 'partner', 'story', 'team', 'media', 'activity'].includes(kind);

function field([key, label, type = 'text'], value, activities = []) {
  const v = escapeHtml(String(value ?? ''));
  const input = type === 'activity' ? `<select name="${key}"><option value="">None</option>${activities.map((a) => `<option value="${a.id}"${String(a.id) === String(value) ? ' selected' : ''}>${escapeHtml(a.data.title)}</option>`).join('')}</select>`
    : type === 'state' ? `<select name="${key}"><option value="">Not set</option>${['International', ...Object.keys(STATE_LGAS)].map((s) => `<option${s === value ? ' selected' : ''}>${s}</option>`).join('')}</select>`
    : type === 'textarea' ? `<textarea name="${key}" rows="5">${v}</textarea>`
    : type === 'status' ? `<select name="${key}">${['pending', 'approved', 'rejected'].map((s) => `<option${s === value ? ' selected' : ''}>${s}</option>`).join('')}</select>`
    : type === 'image' ? `<input type="url" name="${key}" value="${v}" placeholder="Paste a link, or upload below"><input type="file" accept="image/png,image/jpeg,image/webp" data-for="${key}">`
    : `<input type="${type}" name="${key}" value="${v}">`;
  return `<label>${label}${input}</label>`;
}

export async function openEditor(kind, row, done) {
  const { data: activities } = kind === 'media' ? await supabase.from('site_content').select('id,data').eq('kind', 'activity') : { data: [] };
  const content = isContent(kind);
  const values = content ? { ...row?.data, position: row?.position ?? 0 } : row;
  const fields = content ? [...FORMS[kind], ['position', 'Display order', 'number']] : FORMS[kind];
  const dialog = document.createElement('dialog');
  dialog.className = 'admin-editor';
  dialog.innerHTML = `<form><h2>${row ? 'Edit' : 'Add new'}</h2>${fields.map((f) => field(f, values?.[f[0]], activities || [])).join('')}
    <p role="status"></p><div><button type="submit">Save</button>
    ${content && row ? '<button type="button" data-delete class="is-danger">Delete</button>' : ''}</div></form>`;
  document.body.append(dialog);
  dialog.showModal();
  const form = dialog.querySelector('form');
  const note = dialog.querySelector('[role="status"]');
  const save = form.querySelector('[type="submit"]');
  const close = () => dialog.remove();
  dialog.addEventListener('cancel', close);
  dismissable(dialog, close);
  const finish = ({ error }) => {
    if (error) { note.textContent = error.message; return; }
    close();
    done();
  };
  const remove = dialog.querySelector('[data-delete]');
  if (remove) remove.onclick = async () => {
    if (remove.textContent !== 'Confirm delete') { remove.textContent = 'Confirm delete'; return; }
    finish(await supabase.from('site_content').delete().eq('id', row.id));
  };
  form.onchange = async (event) => {
    let file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 15e6) { note.textContent = 'Choose a picture under 15 MB.'; return; }
    save.disabled = true;
    note.textContent = 'Resizing and uploading…';
    try {
      // Logos and faces need less width than gallery and activity pictures.
      file = await shrinkImage(file, ['logo', 'photo'].includes(event.target.dataset.for) ? 400 : 800);
    } catch {
      note.textContent = 'This picture could not be read. Try a JPG or PNG.';
      save.disabled = false;
      return;
    }
    const path = `${Date.now()}-${file.name.replace(/[^a-z0-9.]+/gi, '-')}`;
    const { error } = await supabase.storage.from('site').upload(path, file);
    if (!error) form.elements[event.target.dataset.for].value = supabase.storage.from('site').getPublicUrl(path).data.publicUrl;
    note.textContent = error ? error.message : `Uploaded (${Math.round(file.size / 1024)} KB). Press Save.`;
    save.disabled = false;
  };
  form.onsubmit = async (event) => {
    event.preventDefault();
    const input = Object.fromEntries(fields.map(([key, , type]) => [key, form.elements[key].value.trim() || (type === 'number' ? 0 : null)]));
    const { position, ...data } = input;
    const record = content ? { kind, position: Number(position), data: Object.fromEntries(Object.entries(data).map(([k, v]) => [k, v || ''])) } : input;
    if (content && !data[FORMS[kind][0][0]]) { note.textContent = `${FORMS[kind][0][1]} is required.`; return; }
    const table = supabase.from(content ? 'site_content' : kind);
    finish(await (row ? table.update(record).eq('id', row.id).select().single() : table.insert(record)));
  };
}

// List screen for FAQ, partners, stories and impactmakers.
export async function loadEditable(root, kind) {
  const content = isContent(kind);
  let query = supabase.from(content ? 'site_content' : kind).select('*').order('position').order('id');
  if (content) query = query.eq('kind', kind);
  const { data, error } = await query;
  if (error) { root.textContent = error.message; return; }
  const reload = () => loadEditable(root, kind);
  root.innerHTML = `${content ? '<p class="admin-page__empty">Once you add one item here, your list replaces the built-in one.</p><button type="button" class="admin-add">+ Add new</button>' : ''}
    ${data.map((r, i) => `<article class="admin-record"><div class="admin-record__main"><h2>${escapeHtml(content ? r.data.q || r.data.name || r.data.title : r.full_name)}</h2></div>
      <div class="admin-record__actions"><button type="button" data-edit="${i}">Edit</button>${content ? "" : `<button type="button" class="is-danger" data-delete="${r.id}">Delete</button>`}</div></article>`).join('')}`;
  root.querySelector('.admin-add')?.addEventListener('click', () => openEditor(kind, null, reload));
  root.querySelectorAll('[data-edit]').forEach((b) => (b.onclick = () => openEditor(kind, data[b.dataset.edit], reload)));
}

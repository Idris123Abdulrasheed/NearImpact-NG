// Shows a listing exactly as its public card will look, and lets an admin position the picture.
import '../styles/card-preview.css';
import { renderProjectCard } from './project-card.js';
import { renderOpportunityCard } from './opportunity-card.js';
import { readFrame, writeFrame, frameStyle } from './frame.js';

const PROJECT_TYPES = ['project', 'volunteer', 'training'];
export const kindOf = (type) => (PROJECT_TYPES.includes(type) ? 'project' : 'opportunity');

// r uses database names (title, organisation, state, lga, ...).
export function cardPreview(r, kind = kindOf(r.type)) {
  const card = kind === 'project'
    ? renderProjectCard({ id: 'preview', name: r.title, orgName: r.organisation || '', state: r.state || '', lga: r.lga || r.state || '',
      types: r.types || [r.type || 'project'], sdgs: r.sdgs || [], volunteers: r.volunteers || 0, image: r.image })
    : renderOpportunityCard({ id: 'preview', type: r.type, title: r.title, state: r.state,
      location: r.location || [r.lga, r.state].filter(Boolean).join(', '), sdgs: r.sdgs || [],
      reward: r.reward || r.benefits, closesOn: r.closes_on || r.deadline, image: r.image });
  return `<div class="card-preview" inert>${card}</div>`;
}

// Preview plus picture controls. save(address) runs after each change.
export function framingBox(box, record, kind, save) {
  box.innerHTML = cardPreview(record, kind);
  if (!record.image) {
    box.insertAdjacentHTML('beforeend', '<p class="card-preview__note">No picture yet.</p>');
    return;
  }
  const { fill, x, y } = readFrame(record.image);
  box.insertAdjacentHTML('beforeend', `<div class="card-preview__tools">
    <label>Picture <select><option value="">Show the whole picture</option><option value="fill"${fill ? ' selected' : ''}>Fill the box</option></select></label>
    <label data-move>Left ↔ right <input type="range" min="0" max="100" value="${x}"></label>
    <label data-move>Top ↕ bottom <input type="range" min="0" max="100" value="${y}"></label>
    <p role="status"></p></div>`);
  const mode = box.querySelector('select');
  const [across, down] = box.querySelectorAll('input[type="range"]');
  const note = box.querySelector('[role="status"]');
  const address = () => writeFrame(record.image, { fill: mode.value === 'fill', x: across.value, y: down.value });
  const show = () => {
    box.querySelectorAll('[data-move]').forEach((el) => { el.hidden = mode.value !== 'fill'; });
    const img = box.querySelector('.card-preview img');
    if (img) img.setAttribute('style', frameStyle(address()).slice(8, -1));
  };
  box.querySelector('.card-preview__tools').addEventListener('input', show);
  box.querySelector('.card-preview__tools').addEventListener('change', async () => {
    note.textContent = 'Saving…';
    try { await save(address()); record.image = address(); note.textContent = 'Saved.'; }
    catch (error) { note.textContent = error.message; }
  });
  show();
}

// Shows a listing exactly as its public card will look, and lets an admin position the picture.
import '../styles/card-preview.css';
import { renderProjectCard } from './project-card.js';
import { renderOpportunityCard } from './opportunity-card.js';
import { readFrame, writeFrame, frameCss } from './frame.js';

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

// Preview the admin can drag with a finger or mouse. save(address) runs after each change.
export function framingBox(box, record, kind, save) {
  box.innerHTML = cardPreview(record, kind);
  if (!record.image) {
    box.insertAdjacentHTML('beforeend', '<p class="card-preview__note">No picture yet.</p>');
    return;
  }
  if (!save) return; // already reviewed: look only
  const card = box.querySelector('.card-preview');
  card.removeAttribute('inert'); // it has to feel the finger
  card.classList.add('card-preview--edit');
  box.insertAdjacentHTML('beforeend', `<div class="card-preview__tools">
    <p>Drag the picture on the card to move it.</p>
    <label>Enlarge <input type="range" min="100" max="300" step="5"></label>
    <label><input type="checkbox"> Show the whole picture</label>
    <p role="status"></p></div>`);
  const slider = box.querySelector('input[type="range"]');
  const whole = box.querySelector('input[type="checkbox"]');
  const note = box.querySelector('[role="status"]');
  const frame = readFrame(record.image);
  slider.value = frame.zoom;
  whole.checked = frame.whole;
  const img = () => card.querySelector('img');
  const address = () => writeFrame(record.image, frame);
  const show = () => img()?.setAttribute('style', frameCss(address()));
  const store = async () => {
    const next = address();
    if (next === record.image) return;
    note.textContent = 'Saving…';
    try { await save(next); record.image = next; note.textContent = 'Saved.'; }
    catch (error) { note.textContent = error.message; }
  };

  let last = null;
  card.addEventListener('dragstart', (event) => event.preventDefault());
  card.addEventListener('pointerdown', (event) => {
    if (!img() || frame.whole) return;
    last = [event.clientX, event.clientY];
    card.setPointerCapture(event.pointerId);
  });
  card.addEventListener('pointermove', (event) => {
    if (!last) return;
    const picture = img();
    const { offsetWidth: w, offsetHeight: h, naturalWidth, naturalHeight } = picture;
    const size = Math.max(w / naturalWidth, h / naturalHeight) * (frame.zoom / 100);
    const move = (value, by, spare) => (spare > 1 ? Math.min(100, Math.max(0, value - (by / spare) * 100)) : value);
    frame.x = move(frame.x, event.clientX - last[0], naturalWidth * size - w);
    frame.y = move(frame.y, event.clientY - last[1], naturalHeight * size - h);
    last = [event.clientX, event.clientY];
    show();
  });
  const drop = () => { if (last) { last = null; store(); } };
  card.addEventListener('pointerup', drop);
  card.addEventListener('pointercancel', drop);
  slider.addEventListener('input', () => { frame.zoom = Number(slider.value); frame.whole = false; whole.checked = false; show(); });
  slider.addEventListener('change', store);
  whole.addEventListener('change', () => { frame.whole = whole.checked; show(); store(); });
}

// Shows what was picked in any file box, on every page.
import { UNREADABLE } from './shrink-image.js';
document.addEventListener('change', (event) => {
  const input = event.target;
  if (input.type !== 'file') return;
  if (input.nextElementSibling?.classList.contains('file-preview')) input.nextElementSibling.remove();
  const file = input.files[0];
  if (!file?.type.startsWith('image/')) return; // the box itself already shows the file name
  const box = document.createElement('figure');
  box.className = 'file-preview';
  const img = document.createElement('img');
  img.alt = 'Preview of the chosen picture';
  img.src = URL.createObjectURL(file);
  img.onload = () => URL.revokeObjectURL(img.src);
  img.onerror = () => { // say so now, not after the form is sent
    box.textContent = UNREADABLE;
    input.value = '';
  };
  box.append(img);
  input.after(box);
});

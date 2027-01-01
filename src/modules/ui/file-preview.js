// Shows what was picked in any file box, on every page.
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
  box.append(img);
  input.after(box);
});

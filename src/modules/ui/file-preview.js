// Shows what was picked in any file box, on every page.
document.addEventListener('change', (event) => {
  const input = event.target;
  if (input.type !== 'file') return;
  if (input.nextElementSibling?.classList.contains('file-preview')) input.nextElementSibling.remove();
  const file = input.files[0];
  input.classList.toggle('has-file', Boolean(file));
  if (!file) return;
  const box = document.createElement('figure');
  box.className = 'file-preview';
  if (file.type.startsWith('image/')) {
    const img = document.createElement('img');
    img.alt = 'Preview of the chosen picture';
    img.src = URL.createObjectURL(file);
    img.onload = () => URL.revokeObjectURL(img.src);
    box.append(img);
  }
  box.append(Object.assign(document.createElement('figcaption'), { textContent: file.name }));
  input.after(box);
});

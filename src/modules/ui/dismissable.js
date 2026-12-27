// Gives a pop-up an X in its top right corner and closes it on a click outside.
export function dismissable(dialog, close) {
  const x = document.createElement('button');
  x.type = 'button';
  x.setAttribute('aria-label', 'Close');
  x.textContent = '×';
  x.style.cssText = 'position:absolute;top:8px;right:10px;width:36px;height:36px;margin:0;padding:0;border:0;background:none;color:inherit;font-size:26px;line-height:1;cursor:pointer';
  x.onclick = close;
  dialog.append(x);
  dialog.addEventListener('pointerdown', (e) => {
    const r = dialog.getBoundingClientRect();
    if (e.target === dialog && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) close();
  });
}

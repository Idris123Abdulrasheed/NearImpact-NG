// Before a listing or application is sent, show what was typed so it can still be edited.
import { dismissable } from './dismissable.js';
import { escapeHtml } from './escape-html.js';

export function reviewBeforeSend(form, preview) {
  let confirmed = false;
  form.addEventListener('submit', (event) => {
    if (confirmed) { confirmed = false; return; }
    if (!form.checkValidity()) { event.preventDefault(); event.stopImmediatePropagation(); form.reportValidity(); return; }
    event.preventDefault();
    event.stopImmediatePropagation();
    const rows = [...form.elements].filter((el) => el.name !== 'consent' && !['submit', 'button', 'checkbox'].includes(el.type) && el.value)
      .map((el) => {
        const label = el.closest('label')?.querySelector('span')?.textContent || el.name || 'Picture';
        const value = el.type === 'file' ? el.files[0]?.name : el.value;
        return `<p><strong>${escapeHtml(label)}</strong><br>${escapeHtml(value || '')}</p>`;
      }).join('');
    const dialog = document.createElement('dialog');
    dialog.className = 'ux-review';
    dialog.innerHTML = `<h2>Check before sending</h2>${preview ? `<p>This is how your card will look.</p>${preview()}` : ''}<div class="ux-review__rows">${rows}</div>
      <button type="button" data-send>Send</button> <button type="button" data-edit>Edit</button>`;
    const close = () => dialog.remove();
    dialog.querySelector('[data-edit]').onclick = close;
    dialog.querySelector('[data-send]').onclick = () => { close(); confirmed = true; form.requestSubmit(); };
    dialog.addEventListener('cancel', close);
    dismissable(dialog, close);
    document.body.append(dialog);
    dialog.showModal();
    dialog.scrollTop = 0; // start at the card preview, not at the buttons
  }, true);
}

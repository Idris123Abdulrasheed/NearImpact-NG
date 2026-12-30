// Asks before any approve, reject, delete or restore button does its work.
import { dismissable } from './dismissable.js';

const RISKY = '.admin-page :is([data-status][data-item], [data-delete], [data-review], [data-trash])';

document.addEventListener('click', (event) => {
  const button = event.target.closest(RISKY);
  if (!button || button.dataset.confirmed) { if (button) delete button.dataset.confirmed; return; }
  event.preventDefault();
  event.stopImmediatePropagation();
  const action = button.textContent.trim();
  const warning = /forever/i.test(action) ? 'This cannot be undone.'
    : /delete|reject|unpublish/i.test(action) ? 'Please check this is the right record. It can be restored from the Trash by the master admin.'
    : 'Please check the details first.';
  const dialog = document.createElement('dialog');
  dialog.className = 'admin-editor';
  dialog.innerHTML = `<h2>Are you sure?</h2><p><strong></strong></p><p>${warning}</p>
    <button type="button" data-yes>Yes, continue</button> <button type="button" data-no>Cancel</button>`;
  dialog.querySelector('strong').textContent = `${action}: ${button.closest('article')?.querySelector('h2')?.textContent || 'this item'}`;
  const close = () => dialog.remove();
  dialog.querySelector('[data-no]').onclick = close;
  dialog.querySelector('[data-yes]').onclick = () => { close(); button.dataset.confirmed = '1'; button.click(); };
  dialog.addEventListener('cancel', close);
  dismissable(dialog, close);
  document.body.append(dialog);
  dialog.showModal();
}, true);

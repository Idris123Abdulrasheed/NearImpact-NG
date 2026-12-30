// Keeps what was typed in a long form, so it is still there after leaving and coming back.
export function keepDraft(form, key) {
  const store = `ni-keep-${key}`;
  const fields = () => [...form.elements].filter((el) => el.name && !['file', 'password', 'submit', 'button'].includes(el.type));
  const id = (el) => (['checkbox', 'radio'].includes(el.type) ? `${el.name}=${el.value}` : el.name);
  // Wait a moment so the form's own setup has finished.
  setTimeout(() => {
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem(store)) || {}; } catch {}
    for (const el of fields()) { // state comes before LGA, so its list is filled first
      const value = saved[id(el)];
      if (value === undefined || el.name === 'consent') continue;
      if (['checkbox', 'radio'].includes(el.type)) el.checked = value; else el.value = value;
      el.dispatchEvent(new Event('change', { bubbles: true }));
    }
    form.addEventListener('input', () => {
      try { localStorage.setItem(store, JSON.stringify(Object.fromEntries(fields().map((el) => [id(el), ['checkbox', 'radio'].includes(el.type) ? el.checked : el.value])))); } catch {}
    });
    // The form is replaced by the "received" panel once it has been sent.
    const watch = new MutationObserver(() => {
      if (form.isConnected) return;
      localStorage.removeItem(store);
      watch.disconnect();
    });
    watch.observe(document.body, { childList: true, subtree: true });
  });
}

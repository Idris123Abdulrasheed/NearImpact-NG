// Keeps the chosen picture of an unfinished listing on this device, beside the typed words.
const run = (mode, work) => new Promise((resolve) => {
  try {
    const open = indexedDB.open('ni-drafts', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('files');
    open.onerror = () => resolve(null);
    open.onsuccess = () => {
      const request = work(open.result.transaction('files', mode).objectStore('files'));
      request.onsuccess = () => { resolve(request.result); open.result.close(); };
      request.onerror = () => resolve(null);
    };
  } catch { resolve(null); } // private browsing: the picture is simply chosen again
});

export const forgetPhoto = (key) => run('readwrite', (store) => store.delete(key));

export async function keepPhoto(input, key) {
  input.addEventListener('change', () => {
    const file = input.files[0];
    if (file) run('readwrite', (store) => store.put(file, key));
    else forgetPhoto(key);
  });
  const saved = await run('readonly', (store) => store.get(key));
  if (!saved || input.files.length) return;
  try {
    const list = new DataTransfer();
    list.items.add(saved);
    input.files = list.files;
    input.dispatchEvent(new Event('change', { bubbles: true }));
  } catch { /* very old browsers cannot refill a file box */ }
}

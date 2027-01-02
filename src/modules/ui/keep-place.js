// The phone's Back button returns to the same part of the page.
// Pages here draw their lists after loading, so the browser's own memory of the place comes too early.
const key = `ni-place:${location.pathname}${location.search}`;
const TABS = 'button[data-type], button[data-category]';

window.addEventListener('pagehide', () => {
  try {
    const tabs = [...document.querySelectorAll(TABS)].flatMap((b, i) => (b.classList.contains('active') ? [i] : []));
    sessionStorage.setItem(key, JSON.stringify({ y: window.scrollY, tabs }));
  } catch { /* storage blocked: the browser does what it can */ }
});

function goBackToPlace({ y, tabs }) {
  let touched = false;
  ['touchstart', 'wheel', 'keydown', 'pointerdown'].forEach((type) =>
    window.addEventListener(type, () => { touched = true; }, { once: true, passive: true }));

  let settled = 0, tries = 0;
  const timer = setInterval(() => {
    tries += 1;
    // reopen the chosen tab first, because it changes how tall the page is
    const buttons = document.querySelectorAll(TABS);
    tabs.forEach((i) => { if (buttons[i] && !buttons[i].classList.contains('active')) buttons[i].click(); });
    const tallEnough = document.documentElement.scrollHeight - window.innerHeight >= y;
    if (!touched && (tallEnough || tries >= 60)) {
      window.scrollTo({ top: y, behavior: 'instant' });
      settled += 1;
    }
    // stop as soon as the person takes over, or once late pictures have had time to load
    if (touched || settled >= 15 || tries >= 80) clearInterval(timer);
  }, 100);
}

if (performance.getEntriesByType('navigation')[0]?.type === 'back_forward') {
  try {
    const saved = JSON.parse(sessionStorage.getItem(key));
    if (saved?.y > 0) goBackToPlace(saved);
  } catch { /* nothing saved */ }
}

// Team and gallery pages, filled from the dashboard.
import './styles/showcase.css';
import { siteContent } from './data/site-content.js';

const link = (url, text) => /^https:\/\//i.test(url || '') ? `<a href="${url}" target="_blank" rel="noopener noreferrer">${text}</a>` : '';
// A YouTube link plays on the page; any other video link opens in a new tab.
const video = (url) => {
  const id = String(url || '').match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|shorts\/))([\w-]{11})/)?.[1];
  return id ? `<iframe src="https://www.youtube-nocookie.com/embed/${id}" title="Video" loading="lazy" allowfullscreen></iframe>` : link(url, 'Watch video');
};
const pages = {
  activity: ['Our Activities & Projects', 'What we do. Open one to see its pictures and videos.', (p) => `${p.image ? `<img src="${p.image}" alt="${p.title}" loading="lazy">` : ''}
    <h3>${p.title}</h3><p>${p.description || ''}</p>${Number(p.hours) ? `<strong>${Number(p.hours)} impact hours</strong>` : ''}
    <p><a href="/gallery.html?activity=${p.id}">See pictures and videos</a></p>`],
  team: ['Meet Our Team', 'The people behind NearImpact Nigeria.', (p) => `${p.photo ? `<img src="${p.photo}" alt="${p.name}" loading="lazy">` : ''}
    <h3>${p.name}</h3><strong>${p.role || ''}</strong><p>${p.bio || ''}</p>${link(p.url, 'Profile')}`],
  media: ['Media & Gallery', 'Moments from our projects and community.', (p) => `${p.image ? `<img src="${p.image}" alt="${p.title}" loading="lazy">` : ''}
    <h3>${p.title}</h3><p>${p.description || ''}</p>${video(p.video)}`],
};

export function renderShowcase(kind) {
  let [title, intro, card] = pages[kind];
  let items = siteContent(kind, []);
  const wanted = Number(new URLSearchParams(window.location.search).get('activity'));
  const activity = kind === 'media' && siteContent('activity', []).find((a) => a.id === wanted);
  if (activity) {
    title = activity.title;
    intro = `${activity.description || ''} <a href="/activities.html">All activities</a>`;
    items = items.filter((m) => Number(m.activity) === wanted);
    if (activity.image) items = [{ title: activity.title, image: activity.image }, ...items];
  }
  return `<main class="showcase showcase--${kind}"><h1>${title}</h1><p>${intro}</p>
    <div class="showcase__grid">${items.map((p) => `<article>${card(p)}</article>`).join('') || '<p>Coming soon.</p>'}</div></main>`;
}

// Team and gallery pages, filled from the dashboard.
import './styles/showcase.css';
import { siteContent } from './data/site-content.js';

const link = (url, text) => /^https:\/\//i.test(url || '') ? `<a href="${url}" target="_blank" rel="noopener noreferrer">${text}</a>` : '';
const pages = {
  team: ['Meet Our Team', 'The people behind NearImpact Nigeria.', (p) => `${p.photo ? `<img src="${p.photo}" alt="${p.name}" loading="lazy">` : ''}
    <h3>${p.name}</h3><strong>${p.role || ''}</strong><p>${p.bio || ''}</p>${link(p.url, 'Profile')}`],
  media: ['Media & Gallery', 'Moments from our projects and community.', (p) => `${p.image ? `<img src="${p.image}" alt="${p.title}" loading="lazy">` : ''}
    <h3>${p.title}</h3><p>${p.description || ''}</p>${link(p.video, 'Watch video')}`],
};

export function renderShowcase(kind) {
  const [title, intro, card] = pages[kind];
  const items = siteContent(kind, []);
  return `<main class="showcase showcase--${kind}"><h1>${title}</h1><p>${intro}</p>
    <div class="showcase__grid">${items.map((p) => `<article>${card(p)}</article>`).join('') || '<p>Coming soon.</p>'}</div></main>`;
}

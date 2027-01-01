import "../styles/opportunities.css";
import "../styles/projects.css";
import "../styles/project-list-controls.css";
import { icon } from "../data/icons.js";
import { getTypeMeta } from "../data/type-meta.js";
import { escapeHtml } from "./escape-html.js";
import { frameStyle } from "./frame.js";
// ONE card renderer shared by the landing section and the
// all-opportunities page. DEVELOPERS NOTE at the bottom.

// ① HELPERS:
// closesOn is "YYYY-MM-DD" | null. Built from parts (not new Date(string))
// so the browser's timezone can't shift the day.
export function formatClosing(closesOn, { withYear = false } = {}) {
  if (!closesOn) return "Open now";

  const [year, month, day] = closesOn.split("-").map(Number);
  const closing = new Date(year, month - 1, day);
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  if (closing < today) return "Closed";

  const label = closing.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    ...(withYear ? { year: "numeric" } : {}),
  });
  return `Closes ${label}`;
}

export function detailUrl(kind, id) {
  return `/detail.html?type=${kind}&id=${encodeURIComponent(id)}`;
}

// ② RENDERING — CARD:
export function renderOpportunityCard(opp) {
  const meta = getTypeMeta(opp.type);
  const url = detailUrl("opportunity", opp.id);
  const place = escapeHtml(opp.location || (opp.state === "International" ? "International" : "Nigeria"));
  const title = escapeHtml(opp.title);
  // Only the essentials: the reward, organisation and the rest are on the detail page.
  const tags = (opp.sdgs || []).slice(0, 2).map((n) => `<span>SDG ${escapeHtml(String(n))}</span>`).join("");
  const picture = opp.image
    ? `<img src="${escapeHtml(opp.image)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()"${frameStyle(opp.image)}>`
    : `<span class="project-list__card-image-icon" aria-hidden="true">${icon(meta.icon)}</span>`;

  return `
    <article class="project-list__card project-list__card--opportunity">
      <div class="project-list__card-image project-list__card-image--${meta.img} project-list__card-cover">
        ${picture}
        <span class="project-list__card-type project-list__card-type--${meta.badge}">${escapeHtml(meta.label)}</span>
        <div class="project-list__card-overlay">
          <div class="project-list__card-meta">${icon("pin")}<span class="project-list__card-place" title="${place}">${place}</span></div>
          <h3 title="${title}"><a href="${url}">${title}</a></h3>
        </div>
      </div>
      <div class="project-list__card-content">
        <div class="project-list__card-footer">
          <div class="project-list__card-sdg-tags" aria-label="Sustainable Development Goals">${tags}</div>
          <div class="project-list__card-volunteers">${escapeHtml(formatClosing(opp.closesOn))}</div>
        </div>
        <a class="project-list__view-btn" href="${url}">View</a>
      </div>
    </article>
  `;
}

/*
  ▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣DEVELOPERS NOTE▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣
  ▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣DEVELOPERS NOTE▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣

  ARCHITECTURE OVERVIEW:
  One card, shaped like the project card, shared so the
  landing preview and the all-opportunities page render the exact same
  markup (DRY: change the card once, both places update). It imports
  opportunities.css itself, so any page using the card gets the card
  styles without remembering a second import.

  What changed vs the old card: icons are now added here instead of
  living inside the data (the data holds plain text), every API value
  goes through escapeHtml(), the title is a link, and "Apply" leads to
  the detail page, where the register box lives.

  BLOCKS DEFINITIONS:
  ① HELPERS          — formatClosing() turns a date into "Closes 12 Oct" /
                       "Open now" / "Closed"; detailUrl() builds the
                       detail-page link in one place.
  ② RENDERING — CARD — renderOpportunityCard(opp) returns one article.

  CLASS NAME GLOSSARY:
  All classes belong to the "opportunities" block; see the glossary in
  opportunities.js. New here: .opportunities__card-title (the title link).
*/

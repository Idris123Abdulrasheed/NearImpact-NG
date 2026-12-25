// Pure mock data in here; schema's documented below, full field
// list is in the DEVELOPERS NOTE at the bottom if you need more detail.


// ① PROJECT SCHEMA:
// Every object in PROJECTS below must match this shape 

// ② PROJECT DATA:
// Approved projects from the database (the API sends at most 24 per page).
async function loadProjects() {
  const all = [];
  try {
    for (let page = 1; ; page++) {
      const res = await fetch(`/api/projects?pageSize=24&page=${page}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      all.push(...data.items);
      if (page >= data.totalPages) break;
    }
  } catch (err) {
    console.error("Could not load projects:", err);
  }
  return all.map((p) => ({
    ...p,
    benefits: p.benefits || "",
    benefitTags: /certificate/i.test(p.benefits || "") ? ["certificate"] : [],
  }));
}

export const PROJECTS = await loadProjects();

export { STATE_LGAS } from "./state-lgas.js";






/*
  ▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣DEVELOPERS NOTE▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣
  ▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣DEVELOPERS NOTE▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣

  ARCHITECTURE OVERVIEW:
  Pure mock data — our eventual real backend/database is expected to
  replace this file wholesale, so nothing here does any logic. Every
  consumer (projects-query.js, and through it map.js and
  project-list.js) only ever reads PROJECTS and STATE_LGAS; nothing
  mutates them.



  BLOCKS DEFINITIONS:
  ① PROJECT SCHEMA  — documents the shape every object in PROJECTS
                      must match. Full field list:
                        id                string   unique id, e.g. "p001"
                        name              string   project title
                        orgName           string   organisation running it
                        state             string   Nigerian state, e.g. "Ondo"
                        lga               string   Local Government Area
                        lat, lng          number   coordinates for map
                                                    placement + distance calc
                        types             array    opportunity kind(s):
                                                    "volunteer" | "internship" |
                                                    "grant" | "job" | "training" |
                                                    "fellowship"
                        sdgs              array    SDG numbers this project
                                                    maps to, e.g. [13, 15, 11]
                        volunteers        number   headcount — social proof +
                                                    "popular" sort
                        rating            number   0-5
                        benefits          string   short line on what the user
                                                    gets, DISPLAY only, free text
                        benefitTags       array    structured tags for a FUTURE
                                                    benefits module: "stipend" |
                                                    "grant" | "certificate" |
                                                    "mentorship" | "goods" |
                                                    "employment" (kept for later
                                                    use, not currently filtered
                                                    on anywhere)
                        image             string|null  path under /public for
                                                    the card photo. null is
                                                    valid — the card falls back
                                                    to a colored panel + icon.
                        description       string   1-2 sentences
                        isDefaultFeatured boolean  shown when the user hasn't
                                                    picked a state/LGA yet (the
                                                    "popular nationwide" set)
                        requiresAuth      boolean  true = clicking View/Apply
                                                    triggers the login gate
  ② PROJECT DATA    — the actual mock project records, matching the
                      schema above.
  ③ LGA REFERENCE   — the State -> LGA lookup used by location-filter.js's
                      dropdown. Kept independent from PROJECTS so the
                      dropdown always shows every LGA option for a
                      state, even ones with no mock project in them yet.


*/
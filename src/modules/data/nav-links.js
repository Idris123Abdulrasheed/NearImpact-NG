// The links shown in the top bar and the drawer menu.

export const NAV_LINKS = [
  { key: "discover", label: "Discover", href: "/#discover", section: "discover", desktop: true },
  { key: "map", label: "View Map", href: "/#map", section: "map", desktop: true },
  { key: "opportunities", label: "Opportunities", href: "/all-opportunities.html", section: "opportunities", desktop: true },
  { key: "sdgs", label: "Learn SDGs", href: "/sdgs.html", pages: ["sdgs", "sdg"], desktop: true },
  { key: "impactmakers", label: "Impactmakers", href: "/impactmakers.html", pages: ["impactmakers", "impactmaker"] },
  { key: "list-project", label: "List Your Project", href: "/list-project.html", pages: ["list-project"] },
  { key: "about", label: "About", href: "/about.html", pages: ["about"] },
];

// Feeds the DRAWER only. "link" = a plain row, "group" = a dropdown.
// An item with no href is a page that isn't built yet: it renders as a
// "Soon" label instead of a dead link. `key` (optional) hooks the item
// into the active-link highlight (same keys as NAV_LINKS).
export const DRAWER_MENU = [
  {
    type: "group",
    label: "Discover",
    items: [
      { label: "Projects", href: "/all-projects.html" },
      { label: "Opportunities", href: "/all-opportunities.html" },
    ],
  },

  {
    type: "group",
    label: "Who We Are",
    items: [
      { key: "about", label: "About NearImpact Nigeria", href: "/about.html" },
      { label: "Meet Our Team", href: "/team.html" },
      { label: "Contact Us", href: "/about.html#get-in-touch" },
    ],
  },

  {
    type: "group",
    label: "What We Do",
    items: [
      { label: "Our Activities & Projects", href: "/activities.html" },
      { label: "Our Partners", href: "/#partners" },
    ],
  },

  {
    type: "group",
    label: "Quick Actions",
    items: [
      { key: "map", label: "View Map", href: "/#map" },
      { key: "sdgs", label: "Learn SDGs", href: "/sdgs.html" },
      { key: "impactmakers", label: "Our Impactmakers", href: "/impactmakers.html" },
      { key: "list-project", label: "List Your Project", href: "/list-project.html" },
    ],
  },

  {
    type: "group",
    label: "Media & Gallery",
    items: [
      { label: "Pictures", href: "/gallery.html" },
      { label: "Videos", href: "/gallery.html" },
      // though our footer's newsletter field exists on every page
      { label: "Our Newsletter", href: "#footer-newsletter-email" },
    ],
  },

  {
    type: "group",
    label: "Get Involved",
    items: [
      { label: "Volunteer", href: "/all-projects.html?type=volunteer" },
      { label: "Become an Impactmaker", href: "/become-impactmaker.html" },
      { label: "Support Us", href: "/about.html#get-in-touch" },
      { label: "Donate for a Project" },
    ],
  },
];

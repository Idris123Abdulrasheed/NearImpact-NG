import { defineConfig } from "vite";
import devApi from "./dev-api.js";
import { fileURLToPath } from "node:url";

// Every HTML page must be listed here, or `npm run build` leaves it out.
// If you already have a vite.config.js, keep your existing settings and
// only add the build.rollupOptions.input block.
const page = (file) => fileURLToPath(new URL(file, import.meta.url));

// Puts the rotating logo inside #app; the page replaces it when it is ready.
function bootLoader() {
  const html = `<div id="app"><style>@keyframes boot-spin{to{transform:rotate(360deg)}}</style>
<div role="status" aria-label="Loading" style="display:grid;place-items:center;min-height:100vh">
<img src="/loaders/sdg-loader.png" alt="" width="72" height="72" style="animation:boot-spin 1s linear infinite"></div>
<script>
(function () {
  var key = "boot-retry:" + location.pathname;
  setTimeout(function () {
    var el = document.querySelector('#app [role="status"][aria-label="Loading"]');
    try {
      if (!el) return sessionStorage.removeItem(key);
      if (!sessionStorage.getItem(key)) { sessionStorage.setItem(key, "1"); return location.reload(); }
    } catch (e) {}
    if (el) el.innerHTML = '<div style="margin:1.5rem;max-width:340px;padding:2rem;text-align:center;font-family:Inter,system-ui,sans-serif;color:#12241c;background:#fff;border:1px solid #d8e0d2;border-radius:18px;box-shadow:0 18px 40px -24px rgba(18,36,28,.45)">'
      + '<img src="/loaders/sdg-loader.png" alt="" width="56" height="56">'
      + '<h2 style="margin:1rem 0 .4rem;font-size:1.2rem">This page is taking too long</h2>'
      + '<p style="margin:0 0 1.25rem;color:#5b6b5f">Check your connection, then try again.</p>'
      + '<a href="" style="display:inline-block;padding:.75rem 1.6rem;border-radius:999px;background:#1f5c3f;color:#fff;font-weight:700;text-decoration:none">Reload page</a></div>';
  }, 8000);
})();
</script></div>`;
  return {
    name: "boot-loader",
    transformIndexHtml: (page) => page.replace('<div id="app"></div>', () => html),
  };
}

export default defineConfig({
  optimizeDeps: { include: ["@supabase/supabase-js"] }, // avoids a reload on first visit
  plugins: [devApi(), bootLoader()], // makes /api work with `npm run dev`
  build: {
    rollupOptions: {
      input: {
        main: page("./index.html"),
        about: page("./about.html"),
        privacy: page("./privacy.html"),
        terms: page("./terms.html"),
        admin: page("./admin.html"),
        login: page("./login.html"),
        impactmakers: page("./impactmakers.html"),
        impactmaker: page("./impactmaker.html"),
        becomeImpactmaker: page("./become-impactmaker.html"),
        listProject: page("./list-project.html"),

        "all-opportunities": page("./all-opportunities.html"),
        "all-projects": page("./all-projects.html"),
        detail: page("./detail.html"),
        sdgs: page("./sdgs.html"), 
        sdg: page("./sdg.html"),
        team: page("./team.html"),
        account: page("./account.html"),
        activities: page("./activities.html"),
        gallery: page("./gallery.html"),
      },
    },
  },
});

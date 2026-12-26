import { createPublicClient } from "../lib/supabase.js";

const LIMIT = 5;
const OPPORTUNITY_TYPES = ["fellowship", "grant", "internship", "job", "scholarship", "training"];

export default async function handler(req, res) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const raw = String(req.query.q || "").trim();
  if (raw.length > 100) return res.status(400).json({ error: "Query too long" });

  // Remove characters that have a special meaning inside a Supabase filter.
  const term = raw.replace(/[,()"\\%_*]/g, " ").trim();
  if (!term) return res.status(200).json({ projects: [], opportunities: [], impactmakers: [] });

  const match = (columns) => columns.map((c) => `${c}.ilike.%${term}%`);

  try {
    const db = createPublicClient();
    const find = async (table, columns, filters) => {
      const { data, error } = await db
        .from(table)
        .select(columns)
        .eq("status", "approved")
        .or(filters.join(","))
        .limit(LIMIT);
      if (error) throw error;
      return data;
    };

    const typeFilters = OPPORTUNITY_TYPES.filter((t) => t.includes(term.toLowerCase())).map(
      (t) => `type.eq.${t}`
    );

    const [projects, opportunities, impactmakers] = await Promise.all([
      find("projects", "id, slug, title, organisation, state, lga", match(["title", "organisation", "state", "lga"])),
      find("opportunities", "id, title, type, location", [...match(["title", "location"]), ...typeFilters]),
      find("impactmaker_profiles", "id, slug, full_name, role, organisation", match(["full_name", "role", "organisation"])),
    ]);

    return res.status(200).json({
      projects: projects.map((p) => ({ ...p, location: `${p.lga}, ${p.state}` })),
      opportunities,
      impactmakers,
    });
  } catch (err) {
    console.error("Search query failed:", err);
    return res.status(500).json({ error: "Search failed" });
  }
}

import { createPublicClient } from "../lib/supabase.js";

// GET /api/opportunities            -> filtered, paginated list of APPROVED listings
// GET /api/opportunities?id=7        -> one approved listing (404 if missing/not approved)
// DEVELOPERS NOTE at the bottom has the response shape and why it is coupled to the frontend.

// ① CONFIG:
const TYPES = ["fellowship", "grant", "internship", "job", "scholarship", "training"];
const STATUSES = ["open", "closed"];
const DEFAULT_PAGE_SIZE = 6;
const MAX_PAGE_SIZE = 24;
const MAX_STATE_LENGTH = 60;

// Static SQL fragments only; every VALUE reaches MySQL through a ? placeholder.
const LIST_COLUMNS =
  "id, title, type, organisation, location, state, sdgs, reward, image, closesOn:closes_on";
const DETAIL_COLUMNS = `${LIST_COLUMNS}, description, applyUrl:apply_url`;

// ② HELPERS:
function first(value) {
  return Array.isArray(value) ? value[0] : value;
}

function clampInt(value, fallback, min, max) {
  const n = Number.parseInt(value, 10);
  if (Number.isNaN(n)) return fallback;
  return Math.min(Math.max(n, min), max);
}


// ③ DETAIL:
async function handleDetail(idParam, res) {
  const id = Number(idParam);
  if (!Number.isInteger(id) || id < 1) {
    return res.status(400).json({ error: "Invalid id" });
  }

  try {
    const { data, error } = await createPublicClient()
      .from("opportunities")
      .select(DETAIL_COLUMNS)
      .eq("id", id)
      .eq("status", "approved")
      .maybeSingle();
    if (error) throw error;
    if (!data) return res.status(404).json({ error: "Opportunity not found" });
    return res.status(200).json({ item: data });
  } catch (err) {
    console.error("Opportunity lookup failed:", err);
    return res.status(500).json({ error: "Could not load opportunity" });
  }
}

// ④ LIST:
async function handleList(req, res) {
  const type = String(first(req.query.type) ?? "").trim();
  const state = String(first(req.query.state) ?? "").trim();
  const status = String(first(req.query.status) ?? "").trim();
  const sdgRaw = String(first(req.query.sdg) ?? "").trim();
  const page = clampInt(first(req.query.page), 1, 1, 100000);
  const pageSize = clampInt(first(req.query.pageSize), DEFAULT_PAGE_SIZE, 1, MAX_PAGE_SIZE);

  if (type && !TYPES.includes(type)) {
    return res.status(400).json({ error: "Invalid type" });
  }
  if (status && !STATUSES.includes(status)) {
    return res.status(400).json({ error: "Invalid status" });
  }
  if (state.length > MAX_STATE_LENGTH) {
    return res.status(400).json({ error: "Invalid state" });
  }
  let sdg = null;
  if (sdgRaw) {
    sdg = Number(sdgRaw);
    if (!Number.isInteger(sdg) || sdg < 1 || sdg > 17) {
      return res.status(400).json({ error: "Invalid sdg" });
    }
  }

  try {
    let query = createPublicClient()
      .from("opportunities")
      .select(LIST_COLUMNS, { count: "exact" })
      .eq("status", "approved");
    if (type) query = query.eq("type", type);
    if (state === "International") {
      const words = ["international", "global", "worldwide", "abroad", "africa"];
      query = query.or(["state.eq.International", ...words.map((w) => `location.ilike.%${w}%`)].join(","));
    } else if (state) query = query.eq("state", state);
    if (sdg) query = query.contains("sdgs", [sdg]);
    const today = new Date().toISOString().slice(0, 10);
    if (status === "open") query = query.or(`closes_on.is.null,closes_on.gte.${today}`);
    if (status === "closed") query = query.lt("closes_on", today);

    const from = (page - 1) * pageSize;
    const { data, count, error } = await query
      .order("is_closed") // open ones first (function from migration 003)
      .order("created_at", { ascending: false })
      .order("id")
      .range(from, from + pageSize - 1);
    if (error && error.code !== "PGRST103") throw error;

    const total = count ?? 0;
    return res.status(200).json({
      items: data ?? [],
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    });
  } catch (err) {
    console.error("Opportunities list failed:", err);
    return res.status(500).json({ error: "Could not load opportunities" });
  }
}

// ⑤ REQUEST HANDLING:
export default async function handler(req, res) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const idParam = first(req.query.id);
  if (idParam !== undefined) return handleDetail(idParam, res);
  return handleList(req, res);
}





/*
  ▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣DEVELOPERS NOTE▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣
  ▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣DEVELOPERS NOTE▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣

  ARCHITECTURE OVERVIEW:
  Read-only endpoint behind the landing-page opportunities preview,
  the all-opportunities page and the detail page. Same discipline as
  search.js: method guard first, then validate every query value, and
  only then call getPool(). Filters are validated against whitelists
  (type, status) or ranges (sdg, page) and are passed as filter values,
  never string-built into SQL. Only status = 'approved' rows are ever
  returned; pending/rejected listings stay invisible until you approve
  them in TablePlus.

  RESPONSE SHAPE COUPLING: list -> { items, total, page, pageSize,
  totalPages }; detail -> { item }. Each row has id, title, type,
  organisation, location, state, sdgs (array of numbers), reward,
  closesOn ("YYYY-MM-DD" or null); detail adds description and
  applyUrl. data/opportunities.js, ui/opportunity-card.js and
  detail.js read exactly these names. Rename one here and those files
  change in the same edit. DATE_FORMAT in SQL keeps the date a plain
  string, so no timezone shift can move a deadline by a day.

  The sdgs column is a comma-separated string with no spaces because
  FIND_IN_SET needs that. It is simple and enough for now; a join
  table would be the upgrade if SDG filtering gets heavier.

  BLOCKS DEFINITIONS:
  ① CONFIG           — whitelists, page-size limits, column lists.
  ② HELPERS          — query-string normalising and row shaping.
  ③ DETAIL           — GET ?id= for one approved listing.
  ④ LIST             — validation, WHERE building, count + page query.
  ⑤ REQUEST HANDLING — method guard, then picks detail or list.

  CLASS NAME GLOSSARY:
  No CSS here — server file.
*/

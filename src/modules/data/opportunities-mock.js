// Despite the old file name, this now loads real opportunities from the database.
let items = [];
try {
  const res = await fetch("/api/opportunities?pageSize=24");
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  items = (await res.json()).items;
} catch (err) {
  console.error("Could not load opportunities:", err);
}

export function getMockOpportunities() {
  return items;
}

export function getMockOpportunity(id) {
  return items.find((o) => o.id === Number(id)) || null;
}

import type { ProjectDetail } from "./types";

// Suggestions only. People can type any species they like.
export const SPECIES = ["cedar", "pine", "oak", "walnut", "maple", "poplar", "birch", "cherry", "ash", "hickory", "mahogany", "cypress", "redwood", "spruce", "fir", "hemlock", "beech", "elm", "basswood", "aspen", "teak", "reclaimed", "scrap"];

// Lowercase, trim and collapse spaces. Returns null if it isn't a plausible wood name (letters, spaces, hyphens, apostrophes).
export function normSpecies(raw: string): string | null {
  const s = raw.trim().toLowerCase().replace(/\s+/g, " ");
  return /^[a-z][a-z '\-]{1,39}$/.test(s) ? s : null;
}

// "white oak" and "western red cedar" satisfy a project that asks for "oak" or "cedar" (whole words only).
export function speciesMatches(have: string, need: string): boolean {
  const h = have.toLowerCase().trim(), n = need.toLowerCase().trim();
  if (h === n) return true;
  return h.split(/[^a-z]+/).filter(Boolean).includes(n);
}
export const MATERIAL_TYPES = ["lumber", "log", "slab", "plywood", "reclaimed", "scrap"];
export const STANDARD_TOOLS = ["Circular saw", "Miter saw", "Table saw", "Jigsaw", "Bandsaw", "Router", "Drill", "Impact driver", "Sander", "Chisels", "Hand saw", "Clamps", "Carving knife", "Tape measure"];

export type WorkshopItem = { id: number; species: string; material_type: string; length_in: number; width_in: number; thickness_in: number | null; quantity: number; condition: string | null; notes: string | null };

// Accepts "48", "3.5", "3 1/2" or "1/2" and returns inches, or null if it isn't a sensible number.
export function parseInches(raw: string): number | null {
  const s = raw.trim().replace(/"|in$/gi, "").trim();
  if (!s) return null;
  let m = s.match(/^(\d+(?:\.\d+)?)$/);
  if (m) return Number(m[1]);
  m = s.match(/^(\d+)\s+(\d+)\/(\d+)$/);
  if (m && Number(m[3]) > 0) return Number(m[1]) + Number(m[2]) / Number(m[3]);
  m = s.match(/^(\d+)\/(\d+)$/);
  if (m && Number(m[2]) > 0) return Number(m[1]) / Number(m[2]);
  return null;
}

// How far under the requested size still counts as a "close fit": up to 2 inches, but never more than 40% of the requirement.
export const CLOSE_FIT_IN = 2;
const tol = (need: number) => Math.min(CLOSE_FIT_IN, 0.4 * need);
const n1 = (x: number) => String(Math.round(x * 10) / 10);

export type Match = {
  score: number; mf: number; tf: number; woodExact: number; woodClose: number; woodTotal: number; woodMissing: string[]; closeNotes: string[]; supplies: string[]; suppliesOwned: string[];
  toolsHave: number; toolsTotal: number; missingTools: string[]; requiredMissing: string[]; extraCost: number;
};

// Deterministic matching: no AI, no guessing. Wood must be the right species. A board at least as big as asked is a full match
// (it can be cut down). A board slightly too small is a "close fit" worth half credit and is reported with the exact shortfall.
// The same board is never counted for two different parts. Hardware and finishes are listed as "to buy".
export function matchProject(p: ProjectDetail, items: WorkshopItem[], tools: string[], supplyNames: string[] = [], canon: (s: string) => string = (s) => s.trim().toLowerCase().replace(/\s+/g, " ")): Match {
  const owned = new Set(tools.map(canon));
  const haveSupplies = new Set(supplyNames.map(canon));
  const left = new Map(items.map((i) => [i.id, i.quantity]));
  let woodExact = 0, woodClose = 0, woodTotal = 0, extraCost = 0;
  const woodMissing: string[] = [], supplies: string[] = [], suppliesOwned: string[] = [], closeNotes: string[] = [];
  const take = (list: WorkshopItem[], qty: number) => {
    let need = qty;
    for (const i of list) { const t = Math.min(need, left.get(i.id) ?? 0); left.set(i.id, (left.get(i.id) ?? 0) - t); need -= t; if (!need) break; }
  };
  for (const m of p.project_materials) {
    if (!m.species) {
      if (haveSupplies.has(canon(m.name))) suppliesOwned.push(m.name);
      else { supplies.push(m.name); extraCost += Number(m.est_price_usd); }
      continue;
    }
    woodTotal++;
    const anyWood = m.species === "any" || m.species === "scrap";
    const minL = Number(m.min_length_in), minW = Number(m.min_width_in);
    const sameSpecies = items.filter((i) => anyWood || speciesMatches(i.species, m.species!));
    const exact = sameSpecies.filter((i) => Number(i.length_in) >= minL && Number(i.width_in) >= minW);
    const close = sameSpecies.filter((i) => !exact.includes(i) && Number(i.length_in) >= minL - tol(minL) && Number(i.width_in) >= minW - tol(minW));
    const qty = (list: WorkshopItem[]) => list.reduce((a, i) => a + (left.get(i.id) ?? 0), 0);
    if (qty(exact) >= m.quantity) { woodExact++; take(exact, m.quantity); }
    else if (qty(exact) + qty(close) >= m.quantity) {
      woodClose++;
      const usable = close.filter((i) => (left.get(i.id) ?? 0) > 0);
      take([...exact, ...close], m.quantity);
      const i = usable[0];
      const shorts = [Number(i.length_in) < minL ? `${n1(minL - Number(i.length_in))}" too short` : "", Number(i.width_in) < minW ? `${n1(minW - Number(i.width_in))}" too narrow` : ""].filter(Boolean).join(" and ");
      closeNotes.push(`${m.name} needs ${n1(minL)}" × ${n1(minW)}"; your ${i.species} ${i.material_type} is ${n1(Number(i.length_in))}" × ${n1(Number(i.width_in))}" (${shorts})`);
    } else { woodMissing.push(m.name); extraCost += Number(m.est_price_usd); }
  }
  const toolsTotal = p.project_tools.length;
  const missing = p.project_tools.filter((t) => !owned.has(canon(t.tool_name)));
  const toolsHave = toolsTotal - missing.length;
  const mf = woodTotal ? (woodExact + 0.5 * woodClose) / woodTotal : 1;
  const tf = toolsTotal ? toolsHave / toolsTotal : 1;
  return {
    score: Math.round((100 * (35 * mf + 25 * tf)) / 60), mf, tf,
    woodExact, woodClose, woodTotal, woodMissing, closeNotes, supplies, suppliesOwned, toolsHave, toolsTotal,
    missingTools: missing.map((t) => t.tool_name),
    requiredMissing: missing.filter((t) => t.is_required).map((t) => t.tool_name),
    extraCost: Math.round(extraCost),
  };
}

import { CATEGORIES } from "./types";
import { normSpecies, parseInches } from "./workshop";

export type LumberRow = { name: string; species: string; len: string; wid: string; qty: string; price: string };
export type SupplyRow = { name: string; qty: string; price: string };
export type ToolRow = { name: string; req: string };
export type RawProject = {
  title: string; description: string; category: string; difficulty: string; hours: string; primary_wood: string; instructions: string;
  lumber: LumberRow[]; supplies: SupplyRow[]; tools: ToolRow[];
};
export type Parsed = {
  title: string; description: string; category: string; difficulty: number; hours: number; primary_wood: string; instructions: string;
  lumber: { name: string; species: string; len: number; wid: number; qty: number; price: number }[];
  supplies: { name: string; qty: number; price: number }[];
  tools: { name: string; required: boolean }[];
};

export const LIMITS = { lumber: 40, supplies: 40, tools: 30 };
export const emptyProject = (): RawProject => ({ title: "", description: "", category: CATEGORIES[0], difficulty: "1", hours: "", primary_wood: "", instructions: "", lumber: [{ name: "", species: "", len: "", wid: "", qty: "1", price: "" }], supplies: [{ name: "", qty: "1", price: "" }], tools: [{ name: "", req: "required" }] });

const s = (f: FormData, k: string) => String(f.get(k) ?? "");
const all = (f: FormData, k: string) => f.getAll(k).map((v) => String(v));

// Reads the posted form into plain strings (used both to validate and to refill the form after an error).
export function readRaw(f: FormData): RawProject {
  const ln = all(f, "l_name");
  const sn = all(f, "s_name");
  const tn = all(f, "t_name");
  return {
    title: s(f, "title"), description: s(f, "description"), category: s(f, "category"), difficulty: s(f, "difficulty"), hours: s(f, "hours"),
    primary_wood: s(f, "primary_wood"), instructions: s(f, "instructions"),
    lumber: ln.map((_, i) => ({ name: ln[i], species: all(f, "l_species")[i] ?? "", len: all(f, "l_len")[i] ?? "", wid: all(f, "l_wid")[i] ?? "", qty: all(f, "l_qty")[i] ?? "", price: all(f, "l_price")[i] ?? "" })),
    supplies: sn.map((_, i) => ({ name: sn[i], qty: all(f, "s_qty")[i] ?? "", price: all(f, "s_price")[i] ?? "" })),
    tools: tn.map((_, i) => ({ name: tn[i], req: all(f, "t_req")[i] ?? "required" })),
  };
}

// A row counts as untouched when every field is empty (the quantity box starts at 1).
const blank = (qty: string, ...v: string[]) => ["", "1"].includes(qty.trim()) && v.every((x) => x.trim() === "");
const money = (v: string): number | null => {
  const t = v.trim().replace(/^\$/, "");
  if (t === "") return 0;
  const n = Number(t);
  return Number.isFinite(n) && n >= 0 && n <= 100000 ? Math.round(n * 100) / 100 : null;
};
const whole = (v: string): number | null => {
  const n = Number(v.trim() === "" ? "1" : v);
  return Number.isInteger(n) && n >= 1 && n <= 999 ? n : null;
};

// Returns the first problem found as a plain-language message, or the cleaned data.
export function validateProject(raw: RawProject, publish: boolean): { ok: true; data: Parsed } | { ok: false; error: string } {
  const fail = (error: string) => ({ ok: false as const, error });
  const title = raw.title.trim().replace(/\s+/g, " ");
  if (title.length < 3 || title.length > 120) return fail("Give your project a title of 3 to 120 characters.");
  if (!CATEGORIES.includes(raw.category)) return fail("Choose a category.");
  const difficulty = Number(raw.difficulty);
  if (![1, 2, 3, 4].includes(difficulty)) return fail("Choose a difficulty.");
  const hours = Number(raw.hours.trim());
  if (raw.hours.trim() === "" || !Number.isFinite(hours) || hours < 0 || hours > 500) return fail("Enter the working time in hours (0 to 500). Use a decimal like 2.5 if needed.");
  const description = raw.description.trim();
  const instructions = raw.instructions.trim();
  if (description.length > 2000) return fail("The description is too long. Keep it under 2,000 characters.");
  if (instructions.length > 8000) return fail("The instructions are too long. Keep them under 8,000 characters.");

  const lumber: Parsed["lumber"] = [];
  for (const [i, r] of raw.lumber.entries()) {
    if (blank(r.qty, r.name, r.species, r.len, r.wid, r.price)) continue;
    const n = `Lumber row ${i + 1}`;
    const name = r.name.trim().replace(/\s+/g, " ");
    if (name.length < 1 || name.length > 80) return fail(`${n}: describe the part, like "Cedar board 1x6".`);
    const species = normSpecies(r.species);
    if (!species) return fail(`${n}: enter the wood species using letters, like cedar or black walnut.`);
    const len = parseInches(r.len), wid = parseInches(r.wid);
    if (len === null || len <= 0 || len > 600) return fail(`${n}: enter the minimum length in inches, like 48 or 36 1/2.`);
    if (wid === null || wid <= 0 || wid > 200) return fail(`${n}: enter the minimum width or diameter in inches, like 3.5.`);
    const qty = whole(r.qty);
    if (qty === null) return fail(`${n}: quantity must be a whole number from 1 to 999.`);
    const price = money(r.price);
    if (price === null) return fail(`${n}: the price estimate should be a number in dollars.`);
    lumber.push({ name, species, len: Math.round(len * 100) / 100, wid: Math.round(wid * 100) / 100, qty, price });
  }
  const supplies: Parsed["supplies"] = [];
  for (const [i, r] of raw.supplies.entries()) {
    if (blank(r.qty, r.name, r.price)) continue;
    const n = `Supply row ${i + 1}`;
    if (r.name.trim().length < 2) return fail(`${n}: enter the supply name, like wood screws.`);
    const qty = whole(r.qty);
    if (qty === null) return fail(`${n}: quantity must be a whole number from 1 to 999.`);
    const price = money(r.price);
    if (price === null) return fail(`${n}: the price estimate should be a number in dollars.`);
    supplies.push({ name: r.name.trim(), qty, price });
  }
  const tools: Parsed["tools"] = [];
  for (const [i, r] of raw.tools.entries()) {
    if (r.name.trim() === "") continue;
    if (r.name.trim().length < 2) return fail(`Tool row ${i + 1}: enter the tool name.`);
    tools.push({ name: r.name.trim(), required: r.req !== "optional" });
  }
  if (lumber.length > LIMITS.lumber || supplies.length > LIMITS.supplies || tools.length > LIMITS.tools) return fail("That's too many rows. Combine similar items.");
  const wood = raw.primary_wood.trim() ? normSpecies(raw.primary_wood) : lumber.find((l) => !["scrap", "any"].includes(l.species))?.species ?? "";
  if (raw.primary_wood.trim() && !wood) return fail("Main wood should be letters only, like cedar.");

  if (publish) {
    if (description.length < 20) return fail("To publish, add a description of at least 20 characters. (You can save a draft without one.)");
    if (lumber.length + supplies.length === 0) return fail("To publish, list at least one material.");
    if (instructions.length < 20) return fail("To publish, add instructions of at least 20 characters. (You can save a draft without them.)");
  }
  return { ok: true, data: { title, description, category: raw.category, difficulty, hours, primary_wood: wood ?? "", instructions, lumber, supplies, tools } };
}

export function slugify(title: string, suffix: string): string {
  const base = title.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60).replace(/-+$/g, "") || "project";
  return `${base}-${suffix}`;
}

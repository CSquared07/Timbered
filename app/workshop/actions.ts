"use server";
import { redirect } from "next/navigation";
import { supabaseSession } from "@/lib/supabase/ssr";
import { MATERIAL_TYPES, normSpecies, parseInches } from "@/lib/workshop";
import { norm } from "@/lib/catalog";
import { resolveNames } from "@/lib/catalogServer";

async function me() {
  const supabase = supabaseSession();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/workshop");
  return { supabase, user };
}
const go = (q: string) => redirect(`/workshop?${q}`);
const err = (m: string) => go(`error=${encodeURIComponent(m)}`);

export async function addItem(formData: FormData) {
  const { supabase, user } = await me();
  const species = normSpecies(String(formData.get("species") ?? ""));
  const type = String(formData.get("material_type") ?? "lumber");
  const len = parseInches(String(formData.get("length") ?? ""));
  const wid = parseInches(String(formData.get("width") ?? ""));
  const thRaw = String(formData.get("thickness") ?? "").trim();
  const th = thRaw ? parseInches(thRaw) : null;
  const qty = Number(formData.get("quantity") ?? 1);
  const notes = String(formData.get("notes") ?? "").trim().slice(0, 200);
  if (!species) err("Enter a wood species using letters only, like cedar or black walnut.");
  if (!MATERIAL_TYPES.includes(type)) err("Choose a material type.");
  if (len === null || len <= 0 || len > 600) err("Enter the length in inches, like 48 or 36 1/2.");
  if (wid === null || wid <= 0 || wid > 200) err("Enter the width (or diameter) in inches, like 3.5 or 3 1/2.");
  if (thRaw && (th === null || th <= 0 || th > 200)) err("Thickness should be a number of inches, or left blank.");
  if (!Number.isInteger(qty) || qty < 1 || qty > 999) err("Quantity should be a whole number from 1 to 999.");
  const { count } = await supabase.from("workshop_items").select("id", { count: "exact", head: true }).eq("user_id", user.id);
  if ((count ?? 0) >= 200) err("Your workshop is full (200 items). Remove something first.");
  const { error } = await supabase.from("workshop_items").insert({ species, material_type: type, length_in: len, width_in: wid, thickness_in: th, quantity: qty, notes: notes || null });
  if (error) err("We couldn't save that item. Try again.");
  go("saved=item");
}

export async function removeItem(formData: FormData) {
  const { supabase, user } = await me();
  const id = Number(formData.get("id"));
  if (!Number.isInteger(id)) err("That item wasn't found.");
  await supabase.from("workshop_items").delete().eq("id", id).eq("user_id", user.id);
  go("saved=removed");
}

// Shared by tools and supplies: tick boxes + one typed name. Typed names are matched to the shared catalog;
// new names are kept as typed and sent to the admin for review.
async function saveNames(kind: "tool" | "supply", table: "workshop_tools" | "workshop_supplies", col: "tool_name" | "name", formData: FormData, saved: string) {
  const { supabase, user } = await me();
  const raw = formData.getAll(kind).map((t) => String(t));
  const custom = String(formData.get("custom") ?? "").trim();
  if (custom) raw.push(custom);
  if (raw.length > 80) err("That's a lot. Keep it to 80 or fewer.");
  const resolved = await resolveNames(supabase, user.id, kind, raw);
  if ("error" in resolved) err(resolved.error);
  const picked = new Map<string, string>();
  if ("names" in resolved) for (const n of resolved.names) picked.set(norm(n), n);
  const { data: current } = await supabase.from(table).select(col).eq("user_id", user.id);
  const have = new Map((current ?? []).map((r) => [norm(String((r as unknown as Record<string, string>)[col])), String((r as unknown as Record<string, string>)[col])]));
  const toRemove = [...have.entries()].filter(([k]) => !picked.has(k)).map(([, v]) => v);
  const toAdd = [...picked.entries()].filter(([k]) => !have.has(k)).map(([, v]) => v);
  if (toRemove.length) await supabase.from(table).delete().eq("user_id", user.id).in(col, toRemove);
  if (toAdd.length) {
    const { error } = await supabase.from(table).insert(toAdd.map((n) => ({ [col]: n })));
    if (error) err("We couldn't save that. Try again.");
  }
  go(`saved=${saved}`);
}
export async function saveTools(formData: FormData) { await saveNames("tool", "workshop_tools", "tool_name", formData, "tools"); }
export async function saveSupplies(formData: FormData) { await saveNames("supply", "workshop_supplies", "name", formData, "supplies"); }

// For testing: fills an empty workshop with a few typical items and tools.
export async function loadSample() {
  const { supabase, user } = await me();
  const counts = await Promise.all([
    supabase.from("workshop_items").select("id", { count: "exact", head: true }).eq("user_id", user.id),
    supabase.from("workshop_tools").select("tool_name", { count: "exact", head: true }).eq("user_id", user.id),
    supabase.from("workshop_supplies").select("name", { count: "exact", head: true }).eq("user_id", user.id),
  ]);
  if (counts.reduce((a, c) => a + (c.count ?? 0), 0) > 0) err("The sample workshop only loads into an empty workshop.");
  await supabase.from("workshop_items").insert([
    { species: "cedar", material_type: "log", length_in: 60, width_in: 4, quantity: 1, notes: "Sample: five-foot cedar log" },
    { species: "pine", material_type: "lumber", length_in: 36, width_in: 9, thickness_in: 0.75, quantity: 1, notes: "Sample: 1x10 pine board" },
    { species: "scrap", material_type: "scrap", length_in: 30, width_in: 4, quantity: 2, notes: "Sample: offcuts" },
  ]);
  await supabase.from("workshop_tools").insert(["Drill", "Circular saw", "Sander", "Hand saw", "Tape measure", "Clamps"].map((tool_name) => ({ tool_name })));
  await supabase.from("workshop_supplies").insert(["Wood screws", "Wood glue", "Nails"].map((name) => ({ name })));
  go("saved=sample");
}

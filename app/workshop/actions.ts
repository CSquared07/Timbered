"use server";
import { redirect } from "next/navigation";
import { supabaseSession } from "@/lib/supabase/ssr";
import { MATERIAL_TYPES, normSpecies, parseInches } from "@/lib/workshop";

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

export async function saveTools(formData: FormData) {
  const { supabase, user } = await me();
  const picked = new Set(formData.getAll("tool").map((t) => String(t).trim()).filter((t) => t && t.length <= 40));
  const custom = String(formData.get("custom") ?? "").trim().slice(0, 40);
  if (custom) picked.add(custom);
  if (picked.size > 60) err("That's a lot of tools. Keep it to 60 or fewer.");
  const { data: current } = await supabase.from("workshop_tools").select("tool_name").eq("user_id", user.id);
  const have = new Set((current ?? []).map((r) => r.tool_name as string));
  const toRemove = [...have].filter((t) => !picked.has(t));
  const toAdd = [...picked].filter((t) => !have.has(t));
  if (toRemove.length) await supabase.from("workshop_tools").delete().eq("user_id", user.id).in("tool_name", toRemove);
  if (toAdd.length) {
    const { error } = await supabase.from("workshop_tools").insert(toAdd.map((tool_name) => ({ tool_name })));
    if (error) err("We couldn't save your tools. Try again.");
  }
  go("saved=tools");
}

// For testing: fills an empty workshop with a few typical items and tools.
export async function loadSample() {
  const { supabase, user } = await me();
  const [{ count: ic }, { count: tc }] = await Promise.all([
    supabase.from("workshop_items").select("id", { count: "exact", head: true }).eq("user_id", user.id),
    supabase.from("workshop_tools").select("tool_name", { count: "exact", head: true }).eq("user_id", user.id),
  ]);
  if ((ic ?? 0) + (tc ?? 0) > 0) err("The sample workshop only loads into an empty workshop.");
  await supabase.from("workshop_items").insert([
    { species: "cedar", material_type: "log", length_in: 60, width_in: 4, quantity: 1, notes: "Sample: five-foot cedar log" },
    { species: "pine", material_type: "lumber", length_in: 36, width_in: 9, thickness_in: 0.75, quantity: 1, notes: "Sample: 1x10 pine board" },
    { species: "scrap", material_type: "scrap", length_in: 30, width_in: 4, quantity: 2, notes: "Sample: offcuts" },
  ]);
  await supabase.from("workshop_tools").insert(["Drill", "Circular saw", "Sander", "Hand saw", "Tape measure", "Clamps"].map((tool_name) => ({ tool_name })));
  go("saved=sample");
}

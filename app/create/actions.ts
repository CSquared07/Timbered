"use server";
import { randomBytes } from "crypto";
import { redirect } from "next/navigation";
import { supabaseSession } from "@/lib/supabase/ssr";
import { readRaw, slugify, validateProject, type RawProject } from "@/lib/projectForm";
import { resolveNames } from "@/lib/catalogServer";
import { COVER_PATH_RE } from "@/lib/photos";

export type FormState = { error?: string; values?: RawProject; nonce?: number };

export async function saveProject(_prev: FormState, formData: FormData): Promise<FormState> {
  const supabase = supabaseSession();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/create");
  const raw = readRaw(formData);
  const nonce = Date.now();
  const fail = (error: string): FormState => ({ error, values: raw, nonce });

  const idRaw = String(formData.get("id") ?? "");
  const id = idRaw ? Number(idRaw) : null;
  if (id !== null && !Number.isInteger(id)) return fail("That project wasn't found.");
  const publish = formData.get("intent") === "publish";

  const v = validateProject(raw, publish);
  if (!v.ok) return fail(v.error);
  const d = v.data;

  if (formData.get("cover_busy")) return fail("Your photo is still uploading. Wait a moment, then save again.");
  const cover = String(formData.get("cover_path") ?? "");
  if (cover && !(COVER_PATH_RE.test(cover) && cover.startsWith(user.id + "/"))) return fail("That photo isn't valid. Choose it again.");

  const toolNames = await resolveNames(supabase, user.id, "tool", d.tools.map((t) => t.name));
  if ("error" in toolNames) return fail(toolNames.error);
  const supplyNames = await resolveNames(supabase, user.id, "supply", d.supplies.map((t) => t.name));
  if ("error" in supplyNames) return fail(supplyNames.error);

  const payload = {
    title: d.title, description: d.description, category: d.category, difficulty: d.difficulty, active_hours: d.hours,
    primary_wood: d.primary_wood, instructions: d.instructions, status: publish ? "published" : "draft",
    materials: [
      ...d.lumber.map((l) => ({ name: l.name, species: l.species, min_length_in: l.len, min_width_in: l.wid, quantity: l.qty, est_price_usd: l.price })),
      ...d.supplies.map((s, i) => ({ name: supplyNames.names[i], species: "", min_length_in: 0, min_width_in: 0, quantity: s.qty, est_price_usd: s.price })),
    ],
    tools: d.tools.map((t, i) => ({ tool_name: toolNames.names[i], is_required: t.required })),
  };

  let pid: number | null = null;
  let slug = "";
  for (let attempt = 0; attempt < 4 && pid === null; attempt++) {
    slug = slugify(d.title, randomBytes(2).toString("hex"));
    const { data, error } = await supabase.rpc("save_project", { p_id: id, p: { ...payload, slug } });
    if (!error) { pid = data as number; break; }
    if (id !== null || error.code !== "23505") return fail(/not found/i.test(error.message) ? "That project wasn't found, or it isn't yours." : "We couldn't save your project. Check the numbers and try again.");
  }
  if (pid === null) return fail("We couldn't save your project. Try again.");

  // attach (or remove) the cover photo, and tidy up the file it replaces
  const { data: before } = await supabase.from("projects").select("cover_path").eq("id", pid).maybeSingle();
  if ((before?.cover_path ?? "") !== cover) {
    await supabase.from("projects").update({ cover_path: cover || null }).eq("id", pid);
    if (before?.cover_path) await supabase.storage.from("covers").remove([before.cover_path]);
  }

  if (publish) {
    const { data: row } = await supabase.from("projects").select("slug").eq("id", pid).maybeSingle();
    redirect(`/projects/${row?.slug ?? slug}`);
  }
  redirect(`/create/${pid}?saved=draft`);
}

export async function deleteProject(formData: FormData) {
  const supabase = supabaseSession();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/create");
  const id = Number(formData.get("id"));
  if (Number.isInteger(id) && formData.get("confirm") === "yes") {
    const { data: row } = await supabase.from("projects").select("cover_path").eq("id", id).eq("author_id", user.id).maybeSingle();
    await supabase.from("projects").delete().eq("id", id).eq("author_id", user.id);
    if (row?.cover_path) await supabase.storage.from("covers").remove([row.cover_path]);
  }
  redirect("/create?deleted=1");
}

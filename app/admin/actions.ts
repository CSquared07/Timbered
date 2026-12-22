"use server";
import { redirect } from "next/navigation";
import { supabaseSession } from "@/lib/supabase/ssr";
import { norm } from "@/lib/catalog";

// Every action re-checks the admin role on the server. The database enforces it too, so these are belt and braces.
async function admin() {
  const supabase = supabaseSession();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/admin");
  const { data } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (data?.role !== "admin") redirect("/");
  return supabase;
}
const done = (m: string) => redirect(`/admin?done=${encodeURIComponent(m)}`);
const id = (f: FormData, k = "id") => { const n = Number(f.get(k)); return Number.isInteger(n) ? n : null; };

export async function approveItem(f: FormData) {
  const supabase = await admin(); const i = id(f);
  if (i !== null) await supabase.from("catalog_items").update({ status: "approved" }).eq("id", i);
  done("Approved.");
}
export async function rejectItem(f: FormData) {
  const supabase = await admin(); const i = id(f);
  if (i !== null) await supabase.from("catalog_items").delete().eq("id", i).eq("status", "pending");
  done("Rejected.");
}
// "Same thing as an existing item": the suggested name becomes an alias, so everyone's saved entries now match.
export async function mergeItem(f: FormData) {
  const supabase = await admin(); const i = id(f), target = id(f, "target");
  if (i === null || target === null || i === target) done("Choose an item to merge into.");
  const { data: pending } = await supabase.from("catalog_items").select("name,kind").eq("id", i!).eq("status", "pending").maybeSingle();
  const { data: tgt } = await supabase.from("catalog_items").select("aliases,kind").eq("id", target!).eq("status", "approved").maybeSingle();
  if (!pending || !tgt || pending.kind !== tgt.kind) done("Couldn't merge. Check both items.");
  const aliases = [...new Set([...((tgt!.aliases as string[]) ?? []), norm(pending!.name as string)])];
  await supabase.from("catalog_items").update({ aliases }).eq("id", target!);
  await supabase.from("catalog_items").delete().eq("id", i!);
  done("Merged. Everyone's saved entries with that name now match.");
}
export async function setProjectStatus(f: FormData) {
  const supabase = await admin(); const i = id(f);
  const status = f.get("status") === "removed" ? "removed" : "draft"; // restoring puts it back as a draft for the author
  if (i !== null) await supabase.from("projects").update({ status }).eq("id", i);
  done(status === "removed" ? "Project removed." : "Project restored as a draft.");
}

import type { SupabaseClient } from "@supabase/supabase-js";
import { norm } from "./catalog";

const NAME_RE = /^[A-Za-z0-9][A-Za-z0-9 ,.'()\/&+\-]{1,59}$/;
export const cleanName = (s: string) => s.trim().replace(/\s+/g, " ");

// Maps typed names onto the shared catalog. Known names and aliases become the official name.
// Anything new is kept as typed and queued as a suggestion for the site admin to review.
export async function resolveNames(supabase: SupabaseClient, userId: string, kind: "tool" | "supply", raws: string[]): Promise<{ names: string[] } | { error: string }> {
  const cleaned = raws.map(cleanName);
  const bad = cleaned.find((n) => !NAME_RE.test(n));
  if (bad !== undefined) return { error: `"${bad.slice(0, 40)}" isn't a valid name. Use letters, numbers and basic punctuation, 2 to 60 characters.` };
  const { data } = await supabase.from("catalog_items").select("name,aliases").eq("kind", kind);
  const found = new Map<string, string>();
  for (const i of data ?? []) found.set(norm(i.name as string), i.name as string);
  for (const i of data ?? []) for (const a of (i.aliases as string[]) ?? []) if (!found.has(norm(a))) found.set(norm(a), i.name as string);
  const names: string[] = [];
  const fresh = new Map<string, string>();
  for (const n of cleaned) {
    const hit = found.get(norm(n));
    if (hit) names.push(hit);
    else { names.push(n); fresh.set(norm(n), n); }
  }
  for (const n of fresh.values()) {
    const { error } = await supabase.from("catalog_items").insert({ kind, name: n, created_by: userId });
    if (error && /too many/i.test(error.message)) return { error: "You already have 30 new items waiting for review. Try again after they've been reviewed." };
    // a duplicate (someone else suggested it first) is fine: keep the name as typed
  }
  return { names };
}

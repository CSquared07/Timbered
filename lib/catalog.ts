import { supabase } from "./supabase/server";

export type CatalogItem = { id: number; kind: "tool" | "supply"; name: string; aliases: string[]; status: "approved" | "pending"; created_by?: string | null };

export const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");

// Turns any known spelling or alias into one canonical key ("orbital sander" -> "sander").
// Unknown names stay as they are (just lowercased), so two people typing the same unknown thing still match.
export function makeCanon(items: Pick<CatalogItem, "name" | "aliases">[]): (s: string) => string {
  const m = new Map<string, string>();
  for (const i of items) m.set(norm(i.name), norm(i.name));
  for (const i of items) for (const a of i.aliases ?? []) if (!m.has(norm(a))) m.set(norm(a), norm(i.name));
  return (s) => m.get(norm(s)) ?? norm(s);
}

export async function loadCatalog() {
  const { data } = await supabase().from("catalog_items").select("id,kind,name,aliases,status").eq("status", "approved").order("name");
  const all = (data ?? []) as CatalogItem[];
  return {
    tools: all.filter((i) => i.kind === "tool"),
    supplies: all.filter((i) => i.kind === "supply"),
    canon: makeCanon(all),
  };
}

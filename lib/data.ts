import { supabase } from "./supabase/server";
import type { Project, ProjectDetail } from "./types";

export type Filters = { q?: string; cat?: string; diff?: string; maxcost?: string; maxhours?: string; plan?: string; sort?: string };

export async function listProjects(f: Filters = {}, limit = 60): Promise<Project[]> {
  let q = supabase().from("projects").select("*, profiles!author_id(username)").eq("status", "published");
  const text = (f.q ?? "").replace(/[,()%*]/g, " ").trim();
  if (text) q = q.or(`title.ilike.%${text}%,description.ilike.%${text}%,primary_wood.ilike.%${text}%,category.ilike.%${text}%`);
  if (f.cat) q = q.eq("category", f.cat);
  if (f.diff && Number(f.diff) > 0) q = q.eq("difficulty", Number(f.diff));
  if (f.maxcost && Number(f.maxcost) >= 0) q = q.lte("est_cost_usd", Number(f.maxcost));
  if (f.maxhours && Number(f.maxhours) >= 0) q = q.lte("active_hours", Number(f.maxhours));
  if (f.plan === "free") q = q.eq("is_paid", false);
  if (f.plan === "paid") q = q.eq("is_paid", true);
  if (f.sort === "saved") q = q.order("save_count", { ascending: false });
  else if (f.sort === "cost") q = q.order("est_cost_usd", { ascending: true });
  else if (f.sort === "time") q = q.order("active_hours", { ascending: true });
  else q = q.order("published_at", { ascending: false });
  const { data, error } = await q.limit(limit);
  if (error) throw new Error(error.message);
  return (data ?? []) as Project[];
}

export async function getProject(slug: string): Promise<ProjectDetail | null> {
  const { data, error } = await supabase()
    .from("projects").select("*, project_materials(*), project_tools(*), profiles!author_id(username)")
    .eq("slug", slug).eq("status", "published").maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return null;
  const d = data as ProjectDetail;
  d.project_materials.sort((a, b) => a.sort_order - b.sort_order);
  return d;
}

export async function listProjectsDetailed(): Promise<ProjectDetail[]> {
  const { data, error } = await supabase().from("projects").select("*, project_materials(*), project_tools(*)").eq("status", "published");
  if (error) throw new Error(error.message);
  return (data ?? []) as ProjectDetail[];
}

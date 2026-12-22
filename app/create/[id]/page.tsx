import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import ProjectForm from "@/components/ProjectForm";
import { supabaseSession } from "@/lib/supabase/ssr";
import { loadCatalog } from "@/lib/catalog";
import type { RawProject } from "@/lib/projectForm";
import { SPECIES } from "@/lib/workshop";
import { deleteProject } from "../actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Edit project" };
const n = (x: number | string | null) => (x === null ? "" : String(Number(x)));

export default async function EditProject({ params, searchParams }: { params: { id: string }; searchParams: { saved?: string } }) {
  const id = Number(params.id);
  if (!Number.isInteger(id)) notFound();
  const supabase = supabaseSession();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/login?next=/create/${id}`);
  const { data: p } = await supabase.from("projects").select("*, project_materials(*), project_tools(*)").eq("id", id).eq("author_id", user.id).maybeSingle();
  if (!p) notFound();
  if (p.status === "removed") return <div className="wrap"><section className="sec"><h2>Removed</h2><p>An admin removed this project, so it can't be edited. <Link href="/create">Back to your projects</Link></p></section></div>;
  const mats = [...(p.project_materials ?? [])].sort((a: { sort_order: number }, b: { sort_order: number }) => a.sort_order - b.sort_order);
  const initial: RawProject = {
    title: p.title, description: p.description ?? "", category: p.category, difficulty: String(p.difficulty), hours: n(p.active_hours),
    primary_wood: p.primary_wood ?? "", instructions: p.instructions ?? "",
    lumber: mats.filter((m: { species: string | null }) => m.species).map((m: { name: string; species: string; min_length_in: number; min_width_in: number; quantity: number; est_price_usd: number }) => ({ name: m.name, species: m.species, len: n(m.min_length_in), wid: n(m.min_width_in), qty: String(m.quantity), price: n(m.est_price_usd) })),
    supplies: mats.filter((m: { species: string | null }) => !m.species).map((m: { name: string; quantity: number; est_price_usd: number }) => ({ name: m.name, qty: String(m.quantity), price: n(m.est_price_usd) })),
    tools: (p.project_tools ?? []).map((t: { tool_name: string; is_required: boolean }) => ({ name: t.tool_name, req: t.is_required ? "required" : "optional" })),
  };
  if (!initial.lumber.length) initial.lumber = [{ name: "", species: "", len: "", wid: "", qty: "1", price: "" }];
  if (!initial.supplies.length) initial.supplies = [{ name: "", qty: "1", price: "" }];
  if (!initial.tools.length) initial.tools = [{ name: "", req: "required" }];
  const catalog = await loadCatalog();
  return (
    <div className="wrap"><section className="sec">
      <h2>Edit project</h2>
      <p className="sub">{p.status === "published" ? <>Published. <Link href={`/projects/${p.slug}`}>View it</Link>. Saving a draft would hide it again.</> : "Draft. Only you can see it."}</p>
      <ProjectForm initial={initial} initialCover={p.cover_path ?? ""} projectId={id} species={SPECIES} tools={catalog.tools.map((t) => t.name)} supplies={catalog.supplies.map((t) => t.name)} notice={searchParams.saved ? "Draft saved." : undefined} />
      <form action={deleteProject} className="form" style={{ marginTop: 40, borderTop: "1px solid var(--tan)", paddingTop: 20 }}>
        <input type="hidden" name="id" value={id} />
        <label className="chk" style={{ alignSelf: "flex-start" }}><input type="checkbox" name="confirm" value="yes" required />Delete this project permanently</label>
        <button className="btn sm alt" style={{ alignSelf: "flex-start" }}>Delete project</button>
      </form>
    </section></div>
  );
}

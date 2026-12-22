import { redirect } from "next/navigation";
import ProjectForm from "@/components/ProjectForm";
import { supabaseSession } from "@/lib/supabase/ssr";
import { loadCatalog } from "@/lib/catalog";
import { emptyProject } from "@/lib/projectForm";
import { SPECIES } from "@/lib/workshop";

export const dynamic = "force-dynamic";
export const metadata = { title: "New project" };

export default async function NewProject() {
  const { data: { user } } = await supabaseSession().auth.getUser();
  if (!user) redirect("/login?next=/create/new");
  const catalog = await loadCatalog();
  return (
    <div className="wrap"><section className="sec">
      <h2>New project</h2>
      <p className="sub">Fill in what you can and save a draft any time. Publishing needs a description, at least one material and instructions.</p>
      <ProjectForm initial={emptyProject()} species={SPECIES} tools={catalog.tools.map((t) => t.name)} supplies={catalog.supplies.map((t) => t.name)} />
    </section></div>
  );
}

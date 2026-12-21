import Link from "next/link";
import ProjectCard from "@/components/ProjectCard";
import { listProjects, type Filters } from "@/lib/data";
import { CATEGORIES } from "@/lib/types";

export const dynamic = "force-dynamic";
export const metadata = { title: "Discover projects" };

export default async function Discover({ searchParams }: { searchParams: Filters }) {
  const f = searchParams;
  const projects = await listProjects(f);
  return (
    <div className="wrap"><section className="sec">
      <h2>Discover</h2>
      <p className="sub">{projects.length} project{projects.length === 1 ? "" : "s"}</p>
      <form className="tools" action="/discover">
        <label>Search<input name="q" defaultValue={f.q ?? ""} /></label>
        <label>Category<select name="cat" defaultValue={f.cat ?? ""}><option value="">All</option>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></label>
        <label>Difficulty<select name="diff" defaultValue={f.diff ?? "0"}><option value="0">Any</option><option value="1">Beginner</option><option value="2">Intermediate</option><option value="3">Advanced</option></select></label>
        <label>Max cost ($)<input name="maxcost" type="number" min="0" defaultValue={f.maxcost ?? ""} /></label>
        <label>Max hours<input name="maxhours" type="number" min="0" defaultValue={f.maxhours ?? ""} /></label>
        <label>Plans<select name="plan" defaultValue={f.plan ?? ""}><option value="">Free or paid</option><option value="free">Free</option><option value="paid">Paid</option></select></label>
        <label>Sort<select name="sort" defaultValue={f.sort ?? ""}><option value="">Newest</option><option value="saved">Most saved</option><option value="cost">Lowest cost</option><option value="time">Quickest</option></select></label>
        <button className="btn sm">Apply</button>
        <Link href="/discover" className="btn sm alt">Clear filters</Link>
      </form>
      {projects.length ? <div className="masonry">{projects.map((p) => <ProjectCard key={p.id} p={p} />)}</div>
        : <div className="empty">No projects match these filters. <Link href="/discover">Clear filters</Link> to see everything.</div>}
    </section></div>
  );
}

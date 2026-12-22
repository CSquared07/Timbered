import Link from "next/link";
import ProjectCard from "@/components/ProjectCard";
import { listProjects } from "@/lib/data";

export const dynamic = "force-dynamic";

const IDEAS = ["cedar", "outdoor", "beginner", "shelf"];

export default async function Home() {
  const all = await listProjects({ sort: "saved" }, 60);
  const weekend = all.filter((p) => p.active_hours <= 8).slice(0, 6);
  const cheap = all.filter((p) => p.est_cost_usd < 50).slice(0, 6);
  return (
    <>
      <section className="hero"><div className="wrap">
        <h1>What will you build next?</h1>
        <p>Tell Timbered what lumber, tools, budget and weekend you have. It finds projects you can actually start.</p>
        <form className="ask" action="/discover"><input name="q" aria-label="Search projects" placeholder="Try: cedar, shelf, birdhouse" /><button>Search</button></form>
        <div className="chips">{IDEAS.map((i) => <Link key={i} href={`/discover?q=${i}`}>{i}</Link>)}</div>
        <Link href="/discover" className="btn brass">Explore projects</Link> <Link href="/finder" className="btn alt">See what I can build</Link>
      </div></section>
      <div className="wrap">
        <section className="sec"><h2>Weekend projects</h2><p className="sub">Eight working hours or less.</p><div className="masonry">{weekend.map((p) => <ProjectCard key={p.id} p={p} />)}</div></section>
        <section className="sec"><h2>Under $50</h2><p className="sub">Estimated costs, not live prices.</p><div className="masonry">{cheap.map((p) => <ProjectCard key={p.id} p={p} />)}</div></section>
      </div>
    </>
  );
}

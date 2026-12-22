import Link from "next/link";
import Art from "./Art";
import { coverUrl } from "@/lib/photos";
import { DIFFICULTY, type Project } from "@/lib/types";

export default function ProjectCard({ p }: { p: Project }) {
  return (
    <Link href={`/projects/${p.slug}`} className="card">
      {p.cover_path ? <img className="cover" src={coverUrl(p.cover_path)} alt={p.title} loading="lazy" /> : <Art id={p.id} wood={p.primary_wood} title={p.title} />}
      <div className="b">
        <h3>{p.title}</h3>
        <div className="meta">{p.profiles?.username && <span>by {p.profiles.username}</span>}<span>~${Math.round(p.est_cost_usd)}</span><span>{DIFFICULTY[p.difficulty]}</span><span>{p.active_hours} h</span></div>
        <div style={{ marginTop: 8 }}>
          <span className={`tag ${p.is_paid ? "paid" : ""}`}>{p.is_paid ? "Paid plan" : "Free plan"}</span>
          {p.is_demo && <span className="tag">Demo</span>}
        </div>
      </div>
    </Link>
  );
}

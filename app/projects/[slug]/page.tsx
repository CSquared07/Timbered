import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { coverUrl } from "@/lib/photos";
import Art from "@/components/Art";
import { getProject } from "@/lib/data";
import { DIFFICULTY } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const p = await getProject(params.slug);
  return p ? { title: p.title, description: p.description ?? undefined } : { title: "Project not found" };
}

export default async function ProjectPage({ params }: { params: { slug: string } }) {
  const p = await getProject(params.slug);
  if (!p) notFound();
  const total = p.project_materials.reduce((a, m) => a + Number(m.est_price_usd), 0);
  return (
    <div className="wrap"><article className="sec">
      <Link href="/discover">← All projects</Link>
      <h1 style={{ fontSize: 40, margin: "10px 0" }}>{p.title}</h1>
      <p className="meta">{p.profiles?.username && <span>by {p.profiles.username}</span>}<span>{p.category}</span><span>{DIFFICULTY[p.difficulty]}</span><span>{p.active_hours} working hours</span><span>~${Math.round(p.est_cost_usd)} estimated</span><span>{p.is_paid ? "Paid plan" : "Free plan"}</span></p>
      <div style={{ maxWidth: 560, margin: "16px 0" }}>{p.cover_path ? <img className="cover big" src={coverUrl(p.cover_path)} alt={p.title} /> : <Art id={p.id} wood={p.primary_wood} title={p.title} />}</div>
      <p>{p.description}</p>
      {p.is_demo && <p className="note">Demonstration project. Building instructions are unverified and prices are illustrative estimates, not current store prices.</p>}
      <div className="grid2">
        <div className="panel"><h3>Materials</h3>
          <table><thead><tr><th>Item</th><th>Qty</th><th>Min size</th><th>Est.</th></tr></thead><tbody>
            {p.project_materials.map((m) => (
              <tr key={m.id}><td>{m.name}</td><td>{m.quantity}</td>
                <td>{m.species ? `${m.min_length_in}" × ${m.min_width_in}"` : "—"}</td><td>${Number(m.est_price_usd).toFixed(0)}</td></tr>
            ))}</tbody></table>
          <p><b>Materials estimate: ${total.toFixed(0)}</b></p>
        </div>
        <div className="panel"><h3>Tools</h3>
          <ul className="cl">{p.project_tools.map((t) => <li key={t.id}>{t.tool_name} <span className="meta" style={{ display: "inline" }}>{t.is_required ? "required" : "optional"}</span></li>)}</ul>
        </div>
      </div>
      {p.instructions && (
        <div className="panel" style={{ marginTop: 28 }}><h3>Instructions</h3>
          <ol className="steps">{p.instructions.split("\n").map((l) => l.replace(/^\s*\d+[.)]\s*/, "").trim()).filter(Boolean).map((l, i) => <li key={i}>{l}</li>)}</ol>
          {!p.is_demo && <p className="note">Written by the project's creator and not reviewed by Timbered. Use your own judgment and wear eye and ear protection.</p>}
        </div>
      )}
    </article></div>
  );
}

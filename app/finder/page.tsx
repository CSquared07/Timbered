import Link from "next/link";
import { supabaseSession } from "@/lib/supabase/ssr";
import { listProjectsDetailed } from "@/lib/data";
import { loadCatalog } from "@/lib/catalog";
import { DIFFICULTY } from "@/lib/types";
import { SKILL_NAMES, WEIGHTS, keywords, rankProjects } from "@/lib/finder";
import type { WorkshopItem } from "@/lib/workshop";

export const dynamic = "force-dynamic";
export const metadata = { title: "Project Finder" };

type SP = { budget?: string; skill?: string; hours?: string; q?: string; all?: string };
const num = (v: string | undefined, min: number, max: number): number | null => {
  if (v === undefined || v.trim() === "") return null;
  const n = Number(v);
  return Number.isFinite(n) && n >= min && n <= max ? n : null;
};

export default async function Finder({ searchParams }: { searchParams: SP }) {
  const supabase = supabaseSession();
  const { data: { user } } = await supabase.auth.getUser();
  let items: WorkshopItem[] = [], tools: string[] = [], supplies: string[] = [];
  if (user) {
    const [i, t, s] = await Promise.all([supabase.from("workshop_items").select("*"), supabase.from("workshop_tools").select("tool_name"), supabase.from("workshop_supplies").select("name")]);
    items = (i.data ?? []) as WorkshopItem[];
    tools = (t.data ?? []).map((r) => r.tool_name as string);
    supplies = (s.data ?? []).map((r) => r.name as string);
  }
  const useWorkshop = items.length + tools.length + supplies.length > 0;
  const searched = Object.keys(searchParams).length > 0;
  const prefs = {
    budget: num(searchParams.budget, 0, 100000),
    skill: num(searchParams.skill, 1, 4) ?? 1,
    hours: num(searchParams.hours, 1, 1000),
    q: String(searchParams.q ?? "").slice(0, 200),
  };
  const showAll = searchParams.all === "1";
  const catalog = searched ? await loadCatalog() : null;
  const ranked = searched && catalog ? rankProjects(await listProjectsDetailed(), items, tools, prefs, useWorkshop, supplies, catalog.canon) : [];
  const shown = ranked.filter((r) => showAll || !r.blocked);
  const hidden = ranked.length - shown.length;
  const kws = keywords(prefs.q);

  return (
    <div className="wrap"><section className="sec">
      <h2>Project Finder</h2>
      <p className="sub">What can you build with what you already have?</p>

      {!user && <p className="note">You're not logged in, so results use your budget, skill, time and words only. <Link href="/login?next=/finder">Log in</Link> to include the lumber and tools in <b>My Workshop</b>, which is where this works best.</p>}
      {user && !useWorkshop && <p className="note">Your workshop is empty, so results use budget, skill, time and words only. <Link href="/workshop">Add lumber and tools</Link> for much better matches.</p>}
      {useWorkshop && <p className="note">Using your workshop: {items.length} lumber item{items.length === 1 ? "" : "s"}, {tools.length} tool{tools.length === 1 ? "" : "s"} and {supplies.length} suppl{supplies.length === 1 ? "y" : "ies"}. <Link href="/workshop">Edit</Link></p>}

      <form className="tools" action="/finder">
        <label style={{ flex: "1 1 260px" }}>What do you want to make? (keywords)<input name="q" defaultValue={prefs.q} placeholder="rustic shelf, outdoor, cedar…" style={{ width: "100%" }} /></label>
        <label>Budget ($)<input name="budget" type="number" min="0" defaultValue={prefs.budget ?? ""} placeholder="30" /></label>
        <label>Hours available<input name="hours" type="number" min="1" defaultValue={prefs.hours ?? ""} placeholder="8" /></label>
        <label>Your skill<select name="skill" defaultValue={String(prefs.skill)}>{[1, 2, 3, 4].map((n) => <option key={n} value={n}>{DIFFICULTY[n]}</option>)}</select></label>
        <label className="chk" style={{ alignSelf: "end" }}><input type="checkbox" name="all" value="1" defaultChecked={showAll} />Include projects needing tools I lack</label>
        <button className="btn">Find projects</button>
      </form>
      <p className="meta" style={{ marginBottom: 18 }}>
        These are existing community projects from the site, not AI-made ideas. Plain-language and photo input will come later and need an AI service. For now the finder searches by the keywords you type.
        Scoring: lumber {WEIGHTS.materials}, tools {WEIGHTS.tools}, budget {WEIGHTS.budget}, skill {WEIGHTS.skill}, time {WEIGHTS.time}, your words {WEIGHTS.prefs}{useWorkshop ? "" : " (lumber and tools are left out until you have a workshop)"}.
      </p>

      {!searched ? <div className="empty">Set your budget, time and skill above, then choose <b>Find projects</b>. Leave a box blank if it doesn't matter.</div>
        : shown.length === 0 ? <div className="empty">Nothing matched. Try a higher budget or more hours, or include projects that need tools you don't have.</div>
        : shown.slice(0, 12).map(({ p, m, parts, score, reasons, blocked, max }) => (
          <div className="res" key={p.id}>
            <div className="score">{score}%</div>
            <div>
              <h3 style={{ fontSize: 20 }}><Link href={`/projects/${p.slug}`}>{p.title}</Link>{p.is_demo && <span className="tag" style={{ marginLeft: 8 }}>Demo</span>}</h3>
              <p className="meta">Existing project · {p.category} · {DIFFICULTY[p.difficulty]} · {p.active_hours} h · {p.is_paid ? "Paid plan" : "Free plan"} · about ${m.extraCost} still to buy</p>
              {blocked && <p className="msg err" style={{ margin: "8px 0" }}>Needs a tool you haven't added: {m.requiredMissing.join(", ")}.</p>}
              <ul className="why">{reasons.map((r) => <li key={r}>{r}</li>)}</ul>
              {useWorkshop && m.closeNotes.map((c) => <p key={c} className="note" style={{ margin: "6px 0 0" }}>Close fit: {c}. Based on the size you entered.</p>)}
              <p className="meta" style={{ margin: "6px 0 0" }}>
                {useWorkshop && m.woodMissing.length ? `Lumber missing: ${m.woodMissing.join(", ")}. ` : ""}
                {m.suppliesOwned.length ? `You have: ${m.suppliesOwned.join(", ")}. ` : ""}
                {m.supplies.length ? `To buy: ${m.supplies.join(", ")}. ` : ""}
                {useWorkshop && m.missingTools.length ? `Tools you lack: ${m.missingTools.join(", ")}.` : ""}
              </p>
              <details><summary className="meta">How this score was worked out</summary>
                <table><tbody>
                  {useWorkshop && <><tr><td>Lumber</td><td>{parts.materials.toFixed(1)} / {WEIGHTS.materials}</td></tr><tr><td>Tools</td><td>{parts.tools.toFixed(1)} / {WEIGHTS.tools}</td></tr></>}
                  <tr><td>Budget</td><td>{parts.budget.toFixed(1)} / {WEIGHTS.budget}</td></tr>
                  <tr><td>Skill</td><td>{parts.skill.toFixed(1)} / {WEIGHTS.skill}</td></tr>
                  <tr><td>Time</td><td>{parts.time.toFixed(1)} / {WEIGHTS.time}</td></tr>
                  <tr><td>Your words{kws.length ? "" : " (none given)"}</td><td>{parts.prefs.toFixed(1)} / {WEIGHTS.prefs}</td></tr>
                  <tr><td><b>Total</b></td><td><b>{(Object.values(parts).reduce((a, b) => a + b, 0)).toFixed(1)} / {max}</b> = {score}%</td></tr>
                </tbody></table>
              </details>
            </div>
          </div>
        ))}
      {searched && hidden > 0 && !showAll && <p className="meta">{hidden} project{hidden === 1 ? "" : "s"} hidden because they need a tool you haven't added. Tick "Include projects needing tools I lack" to see them.</p>}
    </section></div>
  );
}

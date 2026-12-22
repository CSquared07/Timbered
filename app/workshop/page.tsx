import Link from "next/link";
import { redirect } from "next/navigation";
import { supabaseSession } from "@/lib/supabase/ssr";
import { listProjectsDetailed } from "@/lib/data";
import { loadCatalog, norm } from "@/lib/catalog";
import { DIFFICULTY } from "@/lib/types";
import { MATERIAL_TYPES, SPECIES, STANDARD_TOOLS, matchProject, type WorkshopItem } from "@/lib/workshop";
import SuggestInput from "@/components/SuggestInput";
import { addItem, loadSample, removeItem, saveSupplies, saveTools } from "./actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "My Workshop" };

const NOTICE: Record<string, string> = { item: "Added to your workshop.", removed: "Removed.", tools: "Tools saved.", supplies: "Supplies saved.", sample: "Sample workshop loaded. Remove anything you like." };
const fmt = (n: number) => (Number.isInteger(Number(n)) ? String(Number(n)) : String(Number(n)));

export default async function Workshop({ searchParams }: { searchParams: { error?: string; saved?: string } }) {
  const supabase = supabaseSession();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/workshop");
  const [itemsRes, toolsRes, suppliesRes, projects, catalog] = await Promise.all([
    supabase.from("workshop_items").select("*").order("created_at", { ascending: false }),
    supabase.from("workshop_tools").select("tool_name"),
    supabase.from("workshop_supplies").select("name"),
    listProjectsDetailed(),
    loadCatalog(),
  ]);
  const items = (itemsRes.data ?? []) as WorkshopItem[];
  const tools = (toolsRes.data ?? []).map((t) => t.tool_name as string);
  const supplies = (suppliesRes.data ?? []).map((t) => t.name as string);
  const { canon } = catalog;
  // checkbox lists: every approved catalog name, plus anything the user saved that isn't in the catalog yet
  const options = (approved: { name: string }[], mine: string[]) => {
    const keys = new Set(approved.map((a) => norm(a.name)));
    const have = new Set(mine.map(canon));
    return [
      ...approved.map((a) => ({ name: a.name, checked: have.has(norm(a.name)) })),
      ...mine.filter((m) => !keys.has(canon(m))).map((m) => ({ name: m, checked: true })),
    ];
  };
  const toolOptions = options(catalog.tools, tools);
  const supplyOptions = options(catalog.supplies, supplies);
  const empty = items.length === 0 && tools.length === 0 && supplies.length === 0;
  const results = projects.map((p) => ({ p, m: matchProject(p, items, tools, supplies, canon) }));
  const ready = results.filter((r) => r.m.requiredMissing.length === 0 && (r.m.woodExact + r.m.woodClose) > 0).sort((a, b) => b.m.score - a.m.score || a.m.extraCost - b.m.extraCost);
  const blocked = results.filter((r) => r.m.requiredMissing.length > 0 && (r.m.woodExact + r.m.woodClose) > 0).length;

  return (
    <div className="wrap"><section className="sec">
      <h2>My Workshop</h2>
      <p className="sub">Private to you. Nothing here is ever removed automatically. Sizes are in inches.</p>
      {searchParams.error && <p className="msg err" role="alert">{searchParams.error}</p>}
      {searchParams.saved && NOTICE[searchParams.saved] && <p className="msg ok" role="status">{NOTICE[searchParams.saved]}</p>}

      <div className="grid2">
        <div className="panel" id="lumber"><h3>Lumber and materials</h3>
          <form action={addItem} className="form">
            <div className="row2">
              <label>Species<SuggestInput name="species" suggestions={SPECIES} placeholder="Start typing: cedar, black walnut, hickory…" required maxLength={40} /></label>
              <label>Type<select name="material_type">{MATERIAL_TYPES.map((s) => <option key={s}>{s}</option>)}</select></label>
            </div>
            <div className="row2">
              <label>Length (in)<input name="length" inputMode="decimal" placeholder="60 or 36 1/2" required /></label>
              <label>Width or diameter (in)<input name="width" inputMode="decimal" placeholder="3.5 or 3 1/2" required /></label>
            </div>
            <div className="row2">
              <label>Thickness (in, optional)<input name="thickness" inputMode="decimal" placeholder="0.75" /></label>
              <label>Quantity<input name="quantity" type="number" min="1" max="999" defaultValue="1" required /></label>
            </div>
            <label>Notes (optional)<input name="notes" maxLength={200} placeholder="Dry, straight, one knot" /></label>
            <button className="btn">Add to workshop</button>
          </form>
          {items.length ? (
            <table><thead><tr><th>Item</th><th>Size</th><th>Qty</th><th></th></tr></thead><tbody>
              {items.map((i) => (
                <tr key={i.id}><td>{i.species} {i.material_type}{i.notes ? <><br /><span className="meta">{i.notes}</span></> : null}</td>
                  <td>{fmt(i.length_in)}" × {fmt(i.width_in)}"</td><td>{i.quantity}</td>
                  <td><form action={removeItem}><input type="hidden" name="id" value={i.id} /><button className="btn sm alt" aria-label={`Remove ${i.species} ${i.material_type}`}>Remove</button></form></td></tr>
              ))}</tbody></table>
          ) : <div className="empty">No lumber yet. Add a board, log or scrap above.</div>}
        </div>

        <div>
          <div className="panel" id="tools"><h3>Tools</h3>
            <form action={saveTools} className="form">
              <div className="toolgrid">{toolOptions.map((t) => <label key={t.name} className="chk"><input type="checkbox" name="tool" value={t.name} defaultChecked={t.checked} />{t.name}</label>)}</div>
              <label>Add another tool<SuggestInput name="custom" suggestions={catalog.tools.map((t) => t.name)} placeholder="Spokeshave, froe, lathe…" label="Add another tool" /></label>
              <p className="meta">Tools with another name, like "orbital sander", are matched to the official one. A brand-new tool is saved as you typed it and sent for review.</p>
              <button className="btn">Save tools</button>
            </form>
          </div>
          <div className="panel" id="supplies" style={{ marginTop: 20 }}><h3>Supplies and hardware</h3>
            <form action={saveSupplies} className="form">
              <div className="toolgrid">{supplyOptions.map((t) => <label key={t.name} className="chk"><input type="checkbox" name="supply" value={t.name} defaultChecked={t.checked} />{t.name}</label>)}</div>
              <label>Add another supply<SuggestInput name="custom" suggestions={catalog.supplies.map((t) => t.name)} placeholder="Brass hinges, dowels…" label="Add another supply" /></label>
              <button className="btn">Save supplies</button>
            </form>
            {empty && <form action={loadSample} style={{ marginTop: 18 }}><p className="meta">Just want to see how it works?</p><button className="btn sm alt">Load a sample workshop</button></form>}
          </div>
        </div>
      </div>

      <div className="panel" style={{ marginTop: 28 }}>
        <h3>Projects you can start</h3>
        {empty ? <p className="meta">Add lumber and tools above and matching projects appear here.</p>
          : ready.length === 0 ? <div className="empty">No project matches yet. Add more lumber (check the species and sizes) or tools.{blocked ? ` ${blocked} project${blocked === 1 ? "" : "s"} would match your lumber but need a tool you haven't added.` : ""}</div>
          : <>
            <p className="meta" style={{ marginBottom: 12 }}>Ranked by lumber (35 points) and tools (25 points), scaled to 100. Only the sizes you entered are counted. A "close fit" is a board up to 2" under the size a project asks for; it earns half credit and the project may need adjusting. Hardware and finishes are counted as things to buy. Costs are estimates, not live prices.</p>
            {ready.slice(0, 10).map(({ p, m }) => (
              <div className="res" key={p.id}>
                <div className="score">{m.score}%</div>
                <div>
                  <h3 style={{ fontSize: 19 }}><Link href={`/projects/${p.slug}`}>{p.title}</Link></h3>
                  <p className="meta">{DIFFICULTY[p.difficulty]} · {p.active_hours} h · about ${m.extraCost} still to buy</p>
                  <p style={{ margin: "6px 0 0" }}>Lumber: {m.woodExact} exact fit{m.woodClose ? `, ${m.woodClose} close fit` : ""} of {m.woodTotal}. Tools: {m.toolsHave} of {m.toolsTotal}.</p>
                  {m.closeNotes.map((c) => <p key={c} className="note" style={{ margin: "6px 0 0" }}>Close fit: {c}. Based on the size you entered.</p>)}
                  <p className="meta" style={{ margin: "4px 0 0" }}>
                    {m.woodMissing.length ? `Lumber missing: ${m.woodMissing.join(", ")}. ` : ""}
                    {m.suppliesOwned.length ? `You have: ${m.suppliesOwned.join(", ")}. ` : ""}
                    {m.supplies.length ? `To buy: ${m.supplies.join(", ")}. ` : ""}
                    {m.missingTools.length ? `Optional tools you lack: ${m.missingTools.join(", ")}.` : ""}
                  </p>
                </div>
              </div>
            ))}
          </>}
      </div>
    </section></div>
  );
}

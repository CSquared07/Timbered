import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { supabaseSession } from "@/lib/supabase/ssr";
import AdminCover from "@/components/AdminCover";
import { approveItem, mergeItem, rejectItem, setProjectStatus } from "./actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin" };

type Pending = { id: number; kind: "tool" | "supply"; name: string; profiles: { username: string } | null };

export default async function Admin({ searchParams }: { searchParams: { done?: string } }) {
  const supabase = supabaseSession();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/admin");
  const { data: me } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (me?.role !== "admin") notFound();

  const [{ data: pend }, { data: approved }, { data: projs }, { data: demos }] = await Promise.all([
    supabase.from("catalog_items").select("id,kind,name,profiles!created_by(username)").eq("status", "pending").order("created_at"),
    supabase.from("catalog_items").select("id,kind,name").eq("status", "approved").order("name"),
    supabase.from("projects").select("id,slug,title,status,profiles!author_id(username)").eq("is_demo", false).order("updated_at", { ascending: false }).limit(50),
    supabase.from("projects").select("id,title,cover_path").eq("is_demo", true).order("id"),
  ]);
  const pending = (pend ?? []) as unknown as Pending[];
  const ok = (approved ?? []) as { id: number; kind: string; name: string }[];

  return (
    <div className="wrap"><section className="sec">
      <h2>Admin</h2>
      {searchParams.done && <p className="msg ok" role="status">{searchParams.done}</p>}

      <h3 style={{ margin: "24px 0 6px" }}>New tools and supplies to review ({pending.length})</h3>
      <p className="sub">Approve it as a new official name, merge it into an existing one if it's just another name for the same thing, or reject it.</p>
      {pending.length === 0 ? <div className="empty">Nothing waiting.</div> : (
        <table><thead><tr><th>Suggested</th><th>Type</th><th>By</th><th>Action</th></tr></thead><tbody>
          {pending.map((p) => (
            <tr key={p.id}>
              <td><b>{p.name}</b></td><td>{p.kind}</td><td>{p.profiles?.username ?? "—"}</td>
              <td>
                <div className="rowf" style={{ margin: 0, alignItems: "center" }}>
                  <form action={approveItem}><input type="hidden" name="id" value={p.id} /><button className="btn sm">Approve</button></form>
                  <form action={mergeItem} className="rowf" style={{ margin: 0 }}>
                    <input type="hidden" name="id" value={p.id} />
                    <select name="target" aria-label={`Merge ${p.name} into`} defaultValue="">
                      <option value="" disabled>Same as…</option>
                      {ok.filter((o) => o.kind === p.kind).map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
                    </select>
                    <button className="btn sm alt">Merge</button>
                  </form>
                  <form action={rejectItem}><input type="hidden" name="id" value={p.id} /><button className="btn sm alt">Reject</button></form>
                </div>
              </td>
            </tr>
          ))}</tbody></table>
      )}

      <h3 style={{ margin: "36px 0 6px" }}>Member projects</h3>
      <p className="sub">Sample projects are hidden here. Removing a project hides it from the site and the author can't bring it back. Restoring puts it back as a draft.</p>
      {(projs ?? []).length === 0 ? <div className="empty">No member projects yet.</div> : (
        <table><thead><tr><th>Title</th><th>By</th><th>Status</th><th></th></tr></thead><tbody>
          {(projs ?? []).map((p) => {
            const author = (p.profiles as unknown as { username: string } | null)?.username ?? "—";
            return (
              <tr key={p.id}>
                <td>{p.status === "published" ? <Link href={`/projects/${p.slug}`}>{p.title}</Link> : p.title}</td><td>{author}</td><td>{p.status}</td>
                <td><form action={setProjectStatus}><input type="hidden" name="id" value={p.id} /><input type="hidden" name="status" value={p.status === "removed" ? "restore" : "removed"} /><button className="btn sm alt">{p.status === "removed" ? "Restore" : "Remove"}</button></form></td>
              </tr>
            );
          })}</tbody></table>
      )}

      <h3 style={{ margin: "36px 0 6px" }}>Sample project photos</h3>
      <p className="sub">Add a real photo to each sample project. Only use photos you own or made. If a photo is computer-generated, say so on the project page.</p>
      <div className="admin-covers">{(demos ?? []).map((d) => <AdminCover key={d.id} id={d.id} title={d.title} initial={d.cover_path ?? ""} />)}</div>
    </section></div>
  );
}

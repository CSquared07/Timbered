import Link from "next/link";
import { redirect } from "next/navigation";
import { supabaseSession } from "@/lib/supabase/ssr";

export const dynamic = "force-dynamic";
export const metadata = { title: "Create" };

const LABEL: Record<string, string> = { draft: "Draft", published: "Published", removed: "Removed by an admin" };

export default async function Create({ searchParams }: { searchParams: { deleted?: string } }) {
  const supabase = supabaseSession();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/create");
  const { data } = await supabase.from("projects").select("id,slug,title,status,updated_at").eq("author_id", user.id).order("updated_at", { ascending: false });
  const mine = data ?? [];
  return (
    <div className="wrap"><section className="sec">
      <h2>Create</h2>
      <p className="sub">Share something you've built. Drafts are private until you publish.</p>
      {searchParams.deleted && <p className="msg ok" role="status">Project deleted.</p>}
      <Link href="/create/new" className="btn">Start a new project</Link>
      <h3 style={{ margin: "32px 0 8px" }}>Your projects</h3>
      {mine.length === 0 ? <div className="empty">Nothing yet. Start a project above. You can save a draft at any point.</div> : (
        <table><thead><tr><th>Title</th><th>Status</th><th></th></tr></thead><tbody>
          {mine.map((p) => (
            <tr key={p.id}>
              <td>{p.status === "published" ? <Link href={`/projects/${p.slug}`}>{p.title}</Link> : p.title}</td>
              <td>{LABEL[p.status as string] ?? p.status}</td>
              <td>{p.status !== "removed" && <Link href={`/create/${p.id}`} className="btn sm alt">Edit</Link>}</td>
            </tr>
          ))}</tbody></table>
      )}
    </section></div>
  );
}

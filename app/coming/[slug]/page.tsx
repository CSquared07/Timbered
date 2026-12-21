import Link from "next/link";
import { notFound } from "next/navigation";

const PAGES: Record<string, [string, string]> = {
  workshop: ["My Workshop", "Your private inventory of lumber and tools. Needs login, which is the next feature."],
  finder: ["Project Finder", "Ranks projects against your workshop. Arrives right after My Workshop."],
  marketplace: ["Marketplace", "Paid plans and creator payouts arrive in Phase 3 and need Stripe Connect."],
  community: ["Community", "Following, comments and Built It posts arrive in Phase 2."],
  create: ["Create", "The guided project uploader arrives after login."],
};

export default function Coming({ params }: { params: { slug: string } }) {
  const p = PAGES[params.slug];
  if (!p) notFound();
  return <div className="wrap"><section className="sec"><h2>{p[0]}</h2><div className="empty"><p>{p[1]}</p><Link href="/discover" className="btn sm">Browse projects meanwhile</Link></div></section></div>;
}

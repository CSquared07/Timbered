import Link from "next/link";
export default function NotFound() {
  return <div className="wrap"><section className="sec"><h2>Page not found</h2><p>That page doesn't exist. <Link href="/discover">Browse all projects</Link>.</p></section></div>;
}

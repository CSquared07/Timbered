import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import ToolStrip from "@/components/ToolStrip";

export const metadata: Metadata = {
  title: { default: "Timbered — Discover. Build. Share.", template: "%s | Timbered" },
  description: "Find woodworking and DIY projects you can build with the lumber and tools you already own.",
};

const NAV: [string, string][] = [["/", "Home"], ["/discover", "Discover"], ["/coming/workshop", "My Workshop"], ["/coming/finder", "Project Finder"], ["/coming/marketplace", "Marketplace"], ["/coming/community", "Community"], ["/coming/create", "Create"]];

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,700&family=Work+Sans:wght@400;500;600&display=swap" />
      </head>
      <body>
        <div className="demo">Development build. Projects marked Demo are sample content with unverified plans and illustrative prices.</div>
        <header>
          <div className="bar">
            <Link href="/" className="logo">Timbered</Link>
            <nav aria-label="Main">{NAV.map(([h, l]) => <Link key={h} href={h}>{l}</Link>)}</nav>
            <form className="usearch" action="/discover" role="search">
              <input name="q" placeholder="Search projects" aria-label="Search projects" />
              <button>Go</button>
            </form>
          </div>
        </header>
        <main>{children}</main>
        <footer><ToolStrip /><p>Timbered · Discover. Build. Share.</p></footer>
      </body>
    </html>
  );
}

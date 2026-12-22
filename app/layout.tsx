import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import { supabaseSession } from "@/lib/supabase/ssr";
import { logOut } from "@/app/auth/actions";

export const metadata: Metadata = {
  title: { default: "Timbered — Discover. Build. Share.", template: "%s | Timbered" },
  description: "Find woodworking and DIY projects you can build with the lumber and tools you already own.",
};

const NAV: [string, string][] = [["/", "Home"], ["/discover", "Discover"], ["/coming/workshop", "My Workshop"], ["/coming/finder", "Project Finder"], ["/coming/marketplace", "Marketplace"], ["/coming/community", "Community"], ["/coming/create", "Create"]];

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { data: { user } } = await supabaseSession().auth.getUser();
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
            <nav aria-label="Main">
              {NAV.map(([h, l]) => <Link key={h} href={h}>{l}</Link>)}
              {user ? (<><Link href="/account">Account</Link><form action={logOut} className="inl"><button>Log out</button></form></>)
                : (<><Link href="/login">Log in</Link><Link href="/signup">Sign up</Link></>)}
            </nav>
            <form className="usearch" action="/discover" role="search">
              <input name="q" placeholder="Search projects" aria-label="Search projects" />
              <button>Go</button>
            </form>
          </div>
        </header>
        <main>{children}</main>
        <footer>Timbered · Discover. Build. Share.</footer>
      </body>
    </html>
  );
}

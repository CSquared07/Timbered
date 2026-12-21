import Link from "next/link";
import Glyph from "./Glyph";
import { CATEGORIES } from "@/lib/types";

export default function CategoryTiles() {
  return (
    <div className="tiles">
      {CATEGORIES.map((c) => (
        <Link key={c} href={`/discover?cat=${encodeURIComponent(c)}`} className="tile">
          <svg viewBox="0 40 320 170" aria-hidden="true"><Glyph cat={c} /></svg>
          <span>{c}</span>
        </Link>
      ))}
    </div>
  );
}

import ProjectGlyph from "./ProjectGlyph";

const COL: Record<string, string> = { cedar: "#a96a45", pine: "#c9a56a", oak: "#a98a5c", walnut: "#5b3d2a", reclaimed: "#8a7a63", birch: "#d9c79c", maple: "#d4b283", scrap: "#b79a70", poplar: "#b8b080" };

// Illustration placeholder until real photos are uploaded.
export default function Art({ id, wood, title, cat, slug }: { id: number; wood: string | null; title: string; cat: string; slug?: string }) {
  const c = COL[wood ?? ""] ?? "#8d7556";
  const h = 240;
  const lines = Array.from({ length: 11 }, (_, i) => 12 + i * 22 + ((id * 7 + i * 5) % 9));
  return (
    <svg className="art" viewBox={`0 0 320 ${h}`} role="img" aria-label={`Sample illustration for ${title}`}>
      <rect width="320" height={h} fill={c} />
      {lines.map((y, i) => <path key={i} d={`M0 ${y}q80 ${i % 2 ? -8 : 8} 160 0t160 0`} stroke="rgba(0,0,0,.13)" fill="none" />)}
      <rect width="320" height={h} fill="rgba(20,44,36,.28)" />
      <ProjectGlyph slug={slug} cat={cat} />
      <text x="310" y="232" textAnchor="end" fill="#F6F3EB" fillOpacity=".75" fontFamily="Georgia,serif" fontSize="10">Sample illustration</text>
    </svg>
  );
}

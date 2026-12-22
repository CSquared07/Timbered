const COL: Record<string, string> = { cedar: "#a96a45", pine: "#c9a56a", oak: "#a98a5c", walnut: "#5b3d2a", reclaimed: "#8a7a63", birch: "#d9c79c", maple: "#d4b283", scrap: "#b79a70", poplar: "#b8b080" };

// Placeholder artwork until real photos are uploaded. Clearly labelled as a sample illustration.
export default function Art({ id, wood, title }: { id: number; wood: string | null; title: string }) {
  const c = COL[wood ?? ""] ?? "#a98a5c";
  const h = 200 + (id % 3) * 40;
  const lines = Array.from({ length: 9 }, (_, i) => 20 + i * 26 + ((id * 7 + i * 5) % 12));
  return (
    <svg className="art" viewBox={`0 0 320 ${h}`} role="img" aria-label={`Sample illustration for ${title}`}>
      <rect width="320" height={h} fill={c} />
      {lines.map((y, i) => <path key={i} d={`M0 ${y}q80 ${i % 2 ? -9 : 9} 160 0t160 0`} stroke="rgba(0,0,0,.15)" fill="none" />)}
      <rect x="30" y="40" width="260" height={h - 90} fill="none" stroke="#F6F3EB" strokeOpacity=".6" strokeDasharray="4 3" />
      <text x="160" y={h / 2 + 6} textAnchor="middle" fill="#F6F3EB" fontFamily="Georgia,serif" fontSize="15">Sample illustration</text>
    </svg>
  );
}

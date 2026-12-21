import Glyph from "./Glyph";

const p = { stroke: "#F6F3EB", strokeWidth: 3, fill: "none", strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

// One drawing per sample project, keyed by slug. Projects without an entry use the category drawing.
const DRAWINGS: Record<string, React.ReactNode> = {
  "cedar-log-coat-rack": <g {...p}><rect x="140" y="46" width="40" height="150" rx="6" /><path d="M148 62h24M140 80h-26l-8-10M180 80h26l8-10M140 120h-26l-8-10M180 120h26l8-10" /></g>,
  "rustic-floating-arch-shelf": <g {...p}><rect x="70" y="104" width="180" height="16" /><path d="M96 120q64 58 128 0" /><rect x="108" y="70" width="14" height="34" /><rect x="126" y="78" width="12" height="26" /><path d="M200 104c-6-14-2-24 8-30M210 104c4-14 14-20 24-18" /></g>,
  "cedar-garden-planter": <g {...p}><path d="M70 110h180l-16 62H86z" /><path d="M100 110l8 62M130 110l4 62M160 110v62M190 110l-4 62M220 110l-8 62" /><path d="M120 110c-4-26 4-40 16-48M160 110v-58M200 110c4-26-4-40-16-48" /></g>,
  "cedar-birdhouse": <g {...p}><rect x="120" y="108" width="80" height="72" /><path d="M104 112L160 66l56 46z" /><circle cx="160" cy="140" r="11" /><path d="M146 162h28M160 180v16" /></g>,
  "reclaimed-wood-entryway-bench": <g {...p}><rect x="64" y="96" width="192" height="16" /><path d="M104 96v16M152 96v16M200 96v16M84 112v58M236 112v58M84 150h152" /></g>,
  "live-edge-walnut-coffee-table": <g {...p}><path d="M58 106c24-10 44 4 74-2 30-8 52 8 76 0 22-6 34 2 54-4l-8 18H66z" /><path d="M96 124v50M110 124v50M210 124v50M224 124v50" /></g>,
  "white-oak-cutting-board": <g {...p}><rect x="56" y="90" width="208" height="62" rx="14" /><path d="M84 106h130" /><circle cx="238" cy="121" r="8" /><path d="M90 126h100M90 138h120" strokeOpacity=".6" /></g>,
  "log-candle-holders": <g {...p}><rect x="70" y="132" width="50" height="58" rx="4" /><rect x="135" y="100" width="50" height="90" rx="4" /><rect x="200" y="152" width="50" height="38" rx="4" /><path d="M95 126c-6-8-6-14 0-20c6 6 6 12 0 20M160 94c-6-8-6-14 0-20c6 6 6 12 0 20M225 146c-6-8-6-14 0-20c6 6 6 12 0 20" /></g>,
  "natural-branch-hat-rack": <g {...p}><rect x="96" y="58" width="128" height="22" /><path d="M160 80v30M160 110l-44-20M160 110l44-20M160 110v60M160 150l-30-12M160 150l30-12" /></g>,
  "adirondack-chair": <g {...p}><path d="M92 62q68-26 136 0" /><path d="M104 64v86M132 56v94M160 54v96M188 56v94M216 64v86" /><path d="M80 150h160" /><rect x="58" y="114" width="46" height="8" /><rect x="216" y="114" width="46" height="8" /><path d="M96 150v44M224 150v44" /></g>,
  "rustic-firewood-storage-rack": <g {...p}><rect x="70" y="70" width="180" height="110" /><path d="M70 180v16M250 180v16M70 125h180" /><circle cx="92" cy="154" r="12" /><circle cx="119" cy="154" r="12" /><circle cx="146" cy="154" r="12" /><circle cx="173" cy="154" r="12" /><circle cx="200" cy="154" r="12" /><circle cx="227" cy="154" r="12" /><circle cx="105" cy="100" r="12" /><circle cx="132" cy="100" r="12" /><circle cx="159" cy="100" r="12" /><circle cx="186" cy="100" r="12" /><circle cx="213" cy="100" r="12" /></g>,
  "wooden-fishing-rod-holder": <g {...p}><rect x="64" y="148" width="192" height="14" /><path d="M96 148L84 62M140 148L130 52M184 148l8-96M228 148l18-84" /><path d="M84 62c-6-2-10 2-10 8" /></g>,
};

export default function ProjectGlyph({ slug, cat }: { slug?: string; cat: string }) {
  const d = slug ? DRAWINGS[slug] : undefined;
  if (!d) return <Glyph cat={cat} />;
  return (
    <g>
      {d}
      <g stroke="#F6F3EB" strokeWidth="1.5" strokeOpacity="0.7" fill="none"><path d="M60 196h200M60 190v12M260 190v12" /></g>
    </g>
  );
}

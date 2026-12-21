// Line-drawn "blueprint" illustrations, one per category. Drawn in a 320 x 240 box, centred at (160,120).
export default function Glyph({ cat }: { cat: string }) {
  const p = { stroke: "#F6F3EB", strokeWidth: 3, fill: "none", strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  const dim = { stroke: "#F6F3EB", strokeWidth: 1.5, strokeOpacity: 0.7, fill: "none" };
  let body: React.ReactNode;
  switch (cat) {
    case "Shelving":
      body = (<g {...p}><rect x="60" y="104" width="200" height="14" /><path d="M90 118v34l30-34M230 118v34l-30-34" /><path d="M110 104c0-26 8-34 18-34s18 8 18 34M190 104V82h36v22" /></g>);
      break;
    case "Outdoor furniture":
      body = (<g {...p}><path d="M92 64q68-24 136 0" /><path d="M104 66v84M132 58v92M160 56v94M188 58v92M216 66v84" /><path d="M80 150h160M96 150v42M224 150v42" /></g>);
      break;
    case "Garden":
      body = (<g {...p}><path d="M70 110h180l-16 62H86z" /><path d="M70 110h180" /><path d="M120 110c-4-26 4-40 16-48M160 110c0-30 0-46 0-58M200 110c4-26-4-40-16-48" /><path d="M136 62c-10-2-16 2-18 10M184 62c10-2 16 2 18 10" /></g>);
      break;
    case "Storage":
      body = (<g {...p}><rect x="64" y="96" width="192" height="18" /><path d="M84 114v56M236 114v56M120 114v30h80v-30" /></g>);
      break;
    case "Home decor":
      body = (<g {...p}><path d="M60 104h200l-10 14H70z" /><path d="M86 118l-14 52M234 118l14 52M120 118l-6 52M200 118l6 52" /><path d="M140 100c0-14 4-22 20-22s20 8 20 22" /></g>);
      break;
    case "Rustic":
      body = (<g {...p}><rect x="140" y="50" width="40" height="150" rx="6" /><path d="M148 70h24M148 100h24M158 150h4" /><path d="M140 90h-26l-8-10M180 90h26l8-10M140 130h-26l-8-10M180 130h26l8-10" /></g>);
      break;
    case "Gifts":
      body = (<g {...p}><rect x="56" y="92" width="208" height="56" rx="14" /><circle cx="86" cy="120" r="8" /><path d="M120 108h124M120 132h124" /></g>);
      break;
    case "Fishing and hunting":
      body = (<g {...p}><rect x="64" y="148" width="192" height="14" /><path d="M96 148L84 62M140 148L130 52M184 148l8-96M228 148l18-84" /><path d="M84 62c-6-2-10 2-10 8" /></g>);
      break;
    default:
      body = (<g {...p}><circle cx="160" cy="120" r="14" /><circle cx="160" cy="120" r="34" /><circle cx="160" cy="120" r="56" /></g>);
  }
  return (
    <g>
      {body}
      <g {...dim}><path d="M60 196h200M60 190v12M260 190v12" /></g>
    </g>
  );
}

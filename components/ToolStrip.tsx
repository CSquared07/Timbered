// Row of small tool drawings used as a decorative divider above the footer.
export default function ToolStrip() {
  const s = { stroke: "#B08D57", strokeWidth: 2, fill: "none", strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <svg className="toolstrip" viewBox="0 0 640 56" aria-hidden="true" preserveAspectRatio="xMidYMid meet">
      <g {...s}>
        <path d="M20 40l36-18M56 22l8 8-36 18z" />
        <path d="M110 20h44l6 8h-56zM116 28v18h36V28" />
        <path d="M210 18v28M200 18h20M200 46h20M192 32h36" />
        <path d="M280 44l30-30 10 10-30 30zM300 24l10 10" />
        <path d="M370 14v34M362 22h16M376 24l-8 6" />
        <path d="M430 40h60M440 40v-14h40v14M452 26v-8h16v8" />
        <path d="M530 14l14 28 14-28M520 46h48" />
        <circle cx="602" cy="30" r="14" /><circle cx="602" cy="30" r="7" />
      </g>
    </svg>
  );
}

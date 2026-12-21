// Decorative blueprint drawing for the home page hero.
export default function HeroArt() {
  const s = { stroke: "#F6F3EB", fill: "none", strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <svg className="heroart" viewBox="0 0 520 380" aria-hidden="true">
      <defs><pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" stroke="#F6F3EB" strokeOpacity=".08" fill="none" /></pattern></defs>
      <rect width="520" height="380" fill="url(#grid)" />
      <g {...s} strokeWidth="2" strokeOpacity=".85">
        <path d="M120 120l30 120M160 110l30 120M200 100l30 120" />
        <path d="M110 230h180l36 44M120 230l-20 76M280 230l-12 76M326 274l12 32" />
        <path d="M96 100l24 20M340 86l-60 18" />
        <circle cx="400" cy="120" r="14" /><circle cx="400" cy="120" r="34" /><circle cx="400" cy="120" r="56" />
      </g>
      <g {...s} strokeWidth="1" strokeOpacity=".55">
        <path d="M100 330h240M100 324v12M340 324v12M370 90v230M364 90h12M364 320h12" />
        <path d="M400 190v40M392 230h16M392 190h16" />
      </g>
      <g fill="#F6F3EB" fillOpacity=".6" fontFamily="Georgia,serif" fontSize="12">
        <text x="196" y="350">24 in</text><text x="378" y="210">seat height</text><text x="420" y="56">growth rings</text>
      </g>
    </svg>
  );
}

// A painted colonnade for the feature image: four fluted Doric columns under an entablature,
// on stepped stone, against a soft sky, lit from the upper left. Drawn as SVG so it stays sharp.

const MARBLE = { light: "#f7f4ee", mid: "#e2dbcf", dark: "#b3aa9c", deep: "#8f8678" };

function flutes(cx: number, top: number, bottom: number, wTop: number, wBottom: number) {
  // Flute lines spaced by a cosine, so they crowd toward the edges like on a cylinder.
  const lines: string[] = [];
  const count = 11;
  for (let i = 1; i < count; i++) {
    const t = Math.cos((Math.PI * i) / count);
    const x1 = cx + (t * wBottom) / 2;
    const x2 = cx + (t * wTop) / 2;
    const shade = 0.1 + 0.18 * Math.max(0, t);
    lines.push(`<path d="M${x1.toFixed(1)} ${bottom} L${x2.toFixed(1)} ${top}" stroke="#7d7466" stroke-opacity="${shade.toFixed(2)}" stroke-width="2.4"/>`);
    lines.push(`<path d="M${(x1 - 3).toFixed(1)} ${bottom} L${(x2 - 3).toFixed(1)} ${top}" stroke="#ffffff" stroke-opacity="0.35" stroke-width="1.2"/>`);
  }
  return lines.join("");
}

function column(cx: number) {
  const shaftTop = 250;
  const shaftBottom = 832;
  const wb = 122;
  const wt = 104;
  const shadow = `<path d="M${cx - 40} 880 L${cx + 70} 880 L${cx + 250} 1000 L${cx + 120} 1000 Z" fill="#5d564c" opacity="0.16"/>`;
  const plinth = `<rect x="${cx - 82}" y="852" width="164" height="28" fill="url(#stoneX)"/>`;
  const torus = `<rect x="${cx - 74}" y="832" width="148" height="22" rx="11" fill="url(#stoneX)"/>`;
  const shaft = `<path d="M${cx - wb / 2} ${shaftBottom} L${cx - wt / 2} ${shaftTop} L${cx + wt / 2} ${shaftTop} L${cx + wb / 2} ${shaftBottom} Z" fill="url(#shaft)"/>`;
  const neck = `<rect x="${cx - wt / 2 - 2}" y="${shaftTop - 8}" width="${wt + 4}" height="8" fill="url(#stoneX)"/>`;
  const echinus = `<path d="M${cx - 56} 242 C${cx - 70} 228 ${cx - 80} 222 ${cx - 82} 214 L${cx + 82} 214 C${cx + 80} 222 ${cx + 70} 228 ${cx + 56} 242 Z" fill="url(#stoneX)"/>`;
  const abacus = `<rect x="${cx - 86}" y="192" width="172" height="22" fill="url(#stoneX)"/><rect x="${cx - 86}" y="212" width="172" height="3" fill="${MARBLE.deep}" opacity="0.35"/>`;
  return shadow + plinth + torus + shaft + flutes(cx, shaftTop, shaftBottom, wt, wb) + neck + echinus + abacus;
}

function entablature() {
  const parts = [
    // Architrave and its thin band.
    `<rect x="40" y="124" width="920" height="68" fill="url(#stoneY)"/>`,
    `<rect x="40" y="124" width="920" height="10" fill="${MARBLE.light}"/>`,
    `<rect x="40" y="188" width="920" height="4" fill="${MARBLE.deep}" opacity="0.45"/>`,
    // Frieze with triglyphs.
    `<rect x="40" y="58" width="920" height="66" fill="url(#stoneY)"/>`,
  ];
  for (let x = 70; x < 920; x += 110) {
    parts.push(`<rect x="${x}" y="62" width="40" height="58" fill="${MARBLE.mid}"/>`);
    parts.push(`<rect x="${x + 11}" y="62" width="5" height="58" fill="${MARBLE.dark}" opacity="0.7"/>`);
    parts.push(`<rect x="${x + 24}" y="62" width="5" height="58" fill="${MARBLE.dark}" opacity="0.7"/>`);
  }
  // Cornice, overhanging, with its shadow on the frieze.
  parts.push(`<rect x="40" y="58" width="920" height="10" fill="#6d665b" opacity="0.25"/>`);
  parts.push(`<rect x="20" y="30" width="960" height="28" fill="url(#stoneY)"/>`);
  parts.push(`<rect x="20" y="30" width="960" height="6" fill="${MARBLE.light}"/>`);
  return parts.join("");
}

function steps() {
  return [
    `<rect x="0" y="880" width="1000" height="34" fill="url(#stepTop)"/>`,
    `<rect x="0" y="910" width="1000" height="4" fill="${MARBLE.deep}" opacity="0.35"/>`,
    `<rect x="0" y="914" width="1000" height="40" fill="url(#stepTop)"/>`,
    `<rect x="0" y="950" width="1000" height="4" fill="${MARBLE.deep}" opacity="0.35"/>`,
    `<rect x="0" y="954" width="1000" height="46" fill="url(#stepTop)"/>`,
  ].join("");
}

function clouds() {
  const puffs = [
    [140, 330, 190, 70], [330, 300, 160, 55], [760, 420, 220, 80], [560, 520, 240, 70],
    [90, 640, 260, 90], [880, 640, 200, 80], [480, 720, 320, 90], [250, 780, 300, 70],
  ];
  return puffs.map(([x, y, rx, ry]) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="url(#cloud)"/>`).join("");
}

export function pillarsSvg() {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" preserveAspectRatio="xMidYMid slice">
<defs>
<linearGradient id="skyG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7ea8d8"/><stop offset="0.6" stop-color="#b6d0ec"/><stop offset="0.88" stop-color="#e4edf6"/></linearGradient>
<radialGradient id="cloud"><stop offset="0" stop-color="#ffffff" stop-opacity="0.75"/><stop offset="0.6" stop-color="#ffffff" stop-opacity="0.25"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/></radialGradient>
<linearGradient id="shaft" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${MARBLE.mid}"/><stop offset="0.3" stop-color="${MARBLE.light}"/><stop offset="0.62" stop-color="${MARBLE.mid}"/><stop offset="1" stop-color="${MARBLE.dark}"/></linearGradient>
<linearGradient id="stoneX" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${MARBLE.mid}"/><stop offset="0.35" stop-color="${MARBLE.light}"/><stop offset="1" stop-color="${MARBLE.dark}"/></linearGradient>
<linearGradient id="stoneY" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${MARBLE.light}"/><stop offset="1" stop-color="${MARBLE.mid}"/></linearGradient>
<linearGradient id="stepTop" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${MARBLE.light}"/><stop offset="1" stop-color="${MARBLE.mid}"/></linearGradient>
<linearGradient id="haze" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff" stop-opacity="0"/><stop offset="1" stop-color="#ffffff" stop-opacity="0.45"/></linearGradient>
</defs>
<rect width="1000" height="1000" fill="url(#skyG)"/>
${clouds()}
<rect x="0" y="600" width="1000" height="280" fill="url(#haze)"/>
${steps()}
${[170, 390, 610, 830].map(column).join("")}
${entablature()}
</svg>`;
  return svg;
}

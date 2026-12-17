import { canPlace, stonePlay } from "./pool";
import type { Reeds } from "./reeds";

// Original creek residents. Keep the silhouettes readable even at book size:
// a ribbed paddle and webbed feet, or round ears beneath a cupped leaf.
const paint = (id: string, a: string, b: string, c: string) =>
  `<radialGradient id="cr-${id}" cx=".35" cy=".24" r=".8"><stop stop-color="#${a}"/><stop offset=".62" stop-color="#${b}"/><stop offset="1" stop-color="#${c}"/></radialGradient>`;

const eye = (x: number, y: number, w: number) =>
  `<g transform="translate(${x} ${y}) scale(${w} 1)" stroke-width="1.5">
  <ellipse rx="10.5" ry="14.5" fill="#fffcdf"/>
  <ellipse cx="-1" cy="1" rx="9.2" ry="13" fill="#593420"/>
  <path fill="#ffb130" stroke="none" d="M-8 5Q0 14 7 5Q-1 21 -8 5"/>
  <ellipse cy="-1" rx="7.6" ry="10.3" fill="#221729"/>
  <path d="M-11 -4Q-5 -22 12 -11" fill="none" stroke-width="3"/>
  <g fill="white" stroke="none"><circle cx="-3" cy="-6" r="4"/><circle cx="4" cy="3" r="2"/></g></g>`;

// Both animals share the cream muzzle and dark, warm outlines of the starters.
function resident(helper: boolean) {
  const coat = helper ? "caramel" : "teal";
  const dark = helper ? "#7d351a" : "#16394b";
  return `<g stroke-linecap="round" stroke-linejoin="round" stroke="${dark}" stroke-width="3" fill="url(#cr-${coat})">
   ${
     helper
       ? `
   <path d="M136 176C196 160 152 107 190 90C178 105 211 121 203 151Q198 189 143 190Z"/>
   <path d="M168 147Q181 149 191 130Q189 158 163 166" fill="#fff2ba" stroke="none"/>`
       : `
   <g class="paddleTail">
    <path d="M140 168Q153 153 155 98C151 21 207 3 227 34C252 71 195 127 166 150L155 177Z" fill="url(#cr-fin)"/>
    <path d="M162 134C162 64 172 33 203 29M170 132C188 74 193 63 217 41M174 136Q219 98 225 63" fill="none" stroke="#a3fff0" stroke-width="5"/>
    <path d="M163 142C170 80 179 56 195 42M169 142Q188 88 211 69M174 142Q207 112 221 83" stroke="#156293" stroke-width="2" fill="none"/>
    <path d="M171 59Q192 13 218 33M225 38l3 8" stroke="#fffde2" stroke-width="4" fill="none"/>
   </g>`
   }
   <path d="M79 132Q57 151 40 135Q24 120 23 136Q14 139 25 150Q25 164 48 166L83 160Z"/>
   <path d="M90 122C59 139 57 182 86 191Q123 207 159 183Q174 158 146 127L129 110Z"/>
   <path d="M92 125Q68 137 72 166Q75 194 107 192Q138 189 135 159Q133 133 109 123Z" fill="url(#cr-cream)" stroke="none"/>
   <path d="M77 175Q53 170 52 187Q48 193 57 195Q61 202 68 198Q79 201 85 191M145 174Q127 171 117 185Q110 198 122 197Q129 204 139 199Q151 200 156 188" fill="url(#cr-peach)"/>
   <path d="M60 194l2 -5m6 9l3 -6m51 4l5 -7m10 9l3 -6" fill="none" stroke="#923e2f" stroke-width="2"/>
   <path d="M51 73C21 55 34 ${helper ? 2 : 25} 73 45L83 60Z"/>
   <path d="M53 61Q40 44 50 38Q57 34 70 51Z" fill="#df8260" stroke-width="2"/>
   <path d="M40 94Q42 53 78 47L71 37Q88 33 105 44Q105 39 102 32Q123 35 133 54Q162 70 154 104L163 103Q159 115 145 120L153 124Q136 141 99 139Q47 136 40 105Z"/>
   <path d="M113 54C121 ${helper ? -14 : 17} 182 ${helper ? -5 : 29} 168 65Q163 84 145 89" />
   <path d="M124 57C129 ${helper ? 6 : 32} 170 ${helper ? 12 : 37} 159 64Q154 76 143 78" fill="url(#cr-peach)" stroke-width="2"/>
   <path d="M138 74l-3 -14l-5 5l-10 -11" fill="none" stroke="#fff4c4" stroke-width="3"/>
   <path d="M48 69Q57 50 79 51L85 57Q75 62 70 82Q61 67 48 69M79 45Q88 44 97 50L90 52Z" fill="#fff4ce" stroke="none"/>
   <path d="M90 117Q128 121 144 91L143 107L152 103Q148 117 136 118L142 122Q110 141 69 127Z" fill="#ffd999" stroke="none"/>
   <path d="M45 93Q53 81 69 95Q83 85 100 96Q121 110 139 109Q127 134 84 135Q41 135 35 111Q32 100 45 93Z" stroke-width="1.5" fill="url(#cr-cream)"/>
   ${eye(53, 85, 0.7)}${eye(101, 84, 1.15)}
   <path d="M38 77Q41 65 51 64M90 64Q99 55 111 64" stroke-width="3.6" fill="none"/>
   <path d="M54 96Q66 90 77 97Q74 106 65 106Q58 105 54 96Z" fill="#3a2022" stroke-width="2"/>
   <ellipse cx="62" cy="97" rx="4" ry="1.7" stroke="none" fill="#ffac92"/>
   <path d="M65 107Q66 116 58 111M66 110Q78 119 90 107Q88 129 73 122Q69 120 66 110Z" fill="#75202a" stroke-width="2"/>
   <path d="M73 119Q77 115 84 117Q77 126 73 119Z" fill="#ff9991" stroke="none"/>
   <g stroke="#864937" stroke-width="1.45"><path d="M107 107l29 -5M109 111l28 6M43 107l-19 -5M44 110l-18 5"/></g>
   <g fill="#fff0be" stroke="none"><path d="M124 89l13 -7l-4 7l9 -1l-14 7Z"/><circle cx="129" cy="81" r="2.5"/><circle cx="119" cy="95" r="2"/></g>
   <path d="M137 139C130 151 115 153 104 145C90 138 84 151 91 159Q88 167 105 170Q128 176 148 151"/>
   <path d="M100 154L96 160M108 158L105 165M31 145L26 150" fill="none" stroke-width="2"/>
   <path d="M133 144Q124 155 109 151" stroke="#fff9ba" stroke-width="2" fill="none"/>
   ${
     helper
       ? `<g class="filledLeaf">
     <path d="M43 141Q14 113 32 54" fill="none" stroke="#455218" stroke-width="7"/>
     <path d="M43 141Q14 113 32 54" fill="none" stroke="#c6cd28" stroke-width="3"/>
     <path d="M-23 36Q16 5 80 35Q68 66 28 66Q-12 63 -23 36Z" stroke="#32411d" fill="url(#cr-leaf)"/>
     <path d="M-19 34Q14 43 74 32Q54 57 26 55Q-7 54 -19 34Z" stroke="#318888" stroke-width="2" fill="url(#cr-water)"/>
     <path d="M-15 36Q26 50 68 34M-4 42L7 48M17 47L23 49" fill="none" stroke="#e2ffff" stroke-width="3"/>
     <path d="M-23 36Q27 69 80 35Q65 69 28 69Q-13 63 -23 36Z" fill="url(#cr-leaf)" stroke="#435213" stroke-width="2"/>
     <path d="M-12 48Q13 65 61 53M28 67L14 57M35 66L51 57" fill="none" stroke="#f3f874" stroke-width="2"/>
     <g stroke="#ffffff" stroke-width="1.5" fill="#59e3ff"><circle cx="16" cy="19" r="5"/><circle cx="3" cy="10" r="2.5"/></g>
   </g>`
       : ""
   }
  </g>`;
}
export const creekDefs =
  () => `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
  ${paint("teal", "a0fff6", "20a8bf", "1c466b")}${paint("caramel", "ffe497", "d5893c", "863b20")}
  ${paint("peach", "ffdab2", "fb9a75", "a05042")}${paint("cream", "ffffed", "ffebbe", "dfa76c")}
  ${paint("fin", "85f7ff", "28b1c7", "084371")}${paint("water", "deffff", "47e4ec", "2892c0")}
  ${paint("leaf", "eefa67", "92bd1e", "36692a")}
  ${paint("rock", "f1dba4", "b49372", "564139")}${paint("amber", "fff296", "f5b039", "9d4b20")}
  <radialGradient id="cr-reflection" cx=".32" cy=".18" r=".86">
    <stop stop-color="#fbfff2"/><stop offset=".24" stop-color="#80f2de"/>
    <stop offset=".58" stop-color="#25bec5"/><stop offset="1" stop-color="#165876"/>
  </radialGradient>
  <linearGradient id="cr-lip" x2="0" y2="1">
    <stop stop-color="#f8f299" stop-opacity=".44"/><stop offset=".5" stop-color="#f5bf74" stop-opacity="0"/>
    <stop offset="1" stop-color="#4b2f23" stop-opacity=".52"/>
  </linearGradient>
  <g id="cr-swimmer">${resident(false)}</g>
  <g id="cr-helper" transform="translate(213 4) scale(-1 1)">${resident(true)}</g>
</defs></svg>`;

export const animal = (kind: "leaf" | "swimmer", cls = "") =>
  `<svg aria-hidden="true" class="resident ${kind} ${cls}" viewBox="0 0 244 215">
    ${
      cls === "onPad"
        ? `<g transform="translate(110 195)">
      <ellipse rx="139" ry="32" fill="#28788988" stroke="#aefff6" stroke-width="3"/>
      <ellipse rx="155" ry="40" fill="none" stroke="#c4ffff" stroke-dasharray="99 16 60 45" stroke-width="2"/>
      <path d="M0 1L-57 23C-175 6 -96 -32 10 -26C150 -24 159 25 12 28Z" fill="url(#cr-leaf)" stroke="#346137" stroke-width="4"/>
      <path d="M-53 21L0 0L96 -8M0 0L69 17M0 0L-74 -12" fill="none" stroke="#dcf494" stroke-width="3"/>
      <ellipse cx="-3" rx="65" ry="14" fill="#33512780"/>
    </g>`
        : ""
    }
    <use href="#cr-${kind === "leaf" ? "helper" : kind}"/></svg>`;

export function rushes() {
  return `<svg class="rushes" viewBox="0 0 210 185" aria-hidden="true">${Array.from(
    { length: 15 },
    (_, i) => {
      const x = i * 10 + 34;
      return `<g transform="translate(${x} 165) rotate(${(i - 7) * 4 + Math.sin(i * 6) * 24}) scale(${0.58 + ((i * 7) % 9) / 19})">
      <path d="M0 0Q-13 -81 4 -142Q3 -65 10 -4Z" fill="url(#cr-leaf)" stroke="#254a27" stroke-width="2"/>
      <path d="M4 -4L-1 -103" stroke="#d4ee56" stroke-width="2"/>
      ${
        i % 3 === 1
          ? `<path d="M0 0V-146" stroke="#a2bd29" stroke-width="4"/>
      <rect x="-6" y="-164" rx="5" width="12" height="46" fill="#8c4722" stroke="#582721" stroke-width="2"/><path d="M-2 -160v33" stroke="#e49538" stroke-width="3"/>`
          : ""
      }
    </g>`;
    },
  ).join("")}</svg>`;
}

function stone(gold: boolean, i: number) {
  const outline =
    "M-77 -22Q-64 -48 -54 -51L-7 -59Q20 -60 45 -53L71 -31Q79 -9 78 15L54 46Q32 54 1 53L-50 48Q-80 42 -77 -22Z";
  const seam = gold ? "#80391a" : "#423735";
  return `<g stroke="${seam}" stroke-width="3" stroke-linejoin="round">
    <path d="${outline}" transform="translate(0 12)" fill="${gold ? "#c0661b" : "#766255"}"/>
    <path d="${outline}" fill="url(#cr-${gold ? "amber" : "rock"})"/>
    <path d="${outline}" fill="url(#cr-lip)" stroke="none"/>
    <path d="M-74 -21Q-60 -43 -50 -47L-3 -56L33 -51L9 -34L-42 -22L-61 13Z" fill="#fffad3" opacity=".24" stroke="none"/>
    <path d="M-49 25Q-6 47 44 27L60 -13L69 -26L75 14L52 43L2 50L-42 43Z" fill="${seam}" stroke="none" opacity=".27"/>
    <path d="M-69 -21L-50 -45L-7 -51L29 -48L14 -42L-34 -35Z M-64 -12L-65 7L-54 -11Z" stroke="none" fill="#fff5c4" opacity=".8"/>
    <path d="M-68 21L-46 41L-17 36L-22 48L-51 45M70 -25L55 1L54 23L37 40L51 39L72 17Z" fill="${seam}" opacity=".44" stroke="none"/>
    <path d="M-48 -48L-31 -24L-34 -14L-18 -3M-32 -24L-20 -27M22 50L15 33L20 23" fill="none" opacity=".56" stroke-width="2"/>
    ${Array.from({ length: 28 }, (_, j) => `<circle cx="${Math.sin(i * 13 + j * 11) * 60}" cy="${Math.cos(j * j + 2 * i) * 33}" r="${1 + (j % 3)}" stroke="none" opacity=".22" fill="${j % 2 ? "#fffcca" : seam}"/>`).join("")}
    ${
      gold
        ? `<path d="M-18 -5L0 -20L20 -5L0 13Z" fill="#74401c"/><path d="M-13 -7L0 -16L14 -7L0 6Z" fill="#2de7d0" stroke="#ffec8c"/><path d="M-5 -9L1 -14L7 -9L1 -6Z" fill="white" stroke="none"/>`
        : `<path d="M30 -55Q26 -43 42 -42Q34 -29 53 -30Q64 -12 74 -16L68 -35L48 -54Z" fill="#7a911f" stroke="#65541c" stroke-width="1"/>
    <path d="M33 -50l8 3m4 5l7 7m2 -9l8 12m-7 3l10 4" stroke="#d5e953" fill="none" stroke-width="4"/>`
    }
  </g>`;
}

export const looseRock = () =>
  `<svg aria-hidden="true" viewBox="-82 -62 164 132">${stone(true, 9)}</svg>`;

function spill(fitted: number) {
  // The third stone leaves an opening on the right.
  const x = fitted === 3 ? 441 : 365;
  const spurt = fitted >= 3;
  return `<g class="${spurt ? "spurt" : "leak"}" transform="translate(${x} 405)">
    <ellipse cy="106" rx="110" ry="29" fill="#b6fffc" opacity=".3" />
    <path d="M-50 -42C-45 2 -10 65 -76 101Q-9 138 75 102C13 70 46 9 54 -42" fill="url(#cr-reflection)" opacity=".91"/>
    <path d="M-34 -37Q-2 31 -43 92Q-8 69 -16 45T-34 -37 M37 -26Q16 48 48 95Q27 76 39 60T37 -26" fill="#e2fff8" opacity=".62"/>
    ${Array.from({ length: 12 }, (_, i) => `<path class="waterThread" style="--i:${i}" d="M${(i - 5) * 8} -40Q${(i - 5) * 4} 66 ${(i - 5) * 11} 105" stroke-width="${2 + (i % 5)}" stroke="#e6ffff" stroke-linecap="round" fill="none"/>`).join("")}
    ${
      spurt
        ? `<g stroke="#daffff" stroke-width="3" fill="url(#cr-reflection)">
      <path d="M-22 4Q-50 -55 -85 -32Q-71 -48 -49 -50Q-21 -47 -19 -29C-55 -112 61 -154 104 -68Q62 -106 28 -65Q4 -46 11 -21Q46 -51 68 -18Q37 -33 22 7Z"/>
      <path d="M-15 -14C-35 -82 28 -134 84 -85M-6 -25Q-5 -61 19 -79M25 -84l7 -3" stroke-width="5" stroke-linecap="round" fill="none"/>
      ${Array.from({ length: 13 }, (_, i) => `<ellipse class="spoutDrop" style="--i:${i}" cx="${Math.cos(i * 53) * 143}" cy="${-63 - Math.sin(i * 0.29) * 70}" rx="${3 + (i % 4)}" ry="${5 + (i % 6)}"/>`).join("")}
    </g>`
        : ""
    }
    ${Array.from({ length: 20 }, (_, i) => `<circle class="foam" style="--i:${i}" cx="${(i - 10) * 8}" cy="${102 + Math.sin(i * 26) * 11}" r="${4 + (i % 8)}" fill="#edffff" opacity=".77"/>`).join("")}
  </g>`;
}

// The six original stones stay still. Slot numbers run from the two
// ends into the middle, so the gap narrows as the stones go in.
function rimSlot(i: number) {
  const angle = i < 6 ? -i * 36 : [144, 36, 108, 72][i - 6];
  const a = (angle * Math.PI) / 180;
  return {
    x: 365 + 248 * Math.cos(a),
    y: 236 + 164 * Math.sin(a),
    rotate: `scale(1 0.72) rotate(${angle + 90})`,
  };
}

function practiceRim(r: Reeds) {
  const b = r.board!;
  const play = stonePlay(b);
  const showing = r.phase === "stones";
  const returning = !!r.miss;
  const active = !showing && !returning && canPlace(b);
  const spots = b.level === "M1" || b.help.length > 0;
  const pieces = [0, 1, 2, 3].map(i => {
    const { x, y, rotate } = rimSlot(i + 6);
    const occupied = b.placed.includes(i);
    const still = showing || returning ? play.keep.includes(i) : occupied;
    const order = play.add.indexOf(i);
    const rock = `<g transform="${rotate}">${stone(true, i + 6)}</g>`;
    const drift = `--dx:${26 - x}px;--dy:${394 - y}px`;
    const mark = spots && !still
      ? `<ellipse class="poolGap${b.help.length ? " lit" : ""}" rx="60" ry="41" />`
      : "";
    const undo = active && still
      ? `<foreignObject x="-58" y="-44" width="116" height="88"><button xmlns="http://www.w3.org/1999/xhtml" class="undoStone" aria-label="Take this stone out" data-act="brook:undo${i}"></button></foreignObject>`
      : "";
    const back = showing && occupied && !still
      ? `<g class="stoneBack" style="${drift};--at:0ms">${rock}</g>` : "";
    const moving = order >= 0 && (showing || returning)
      ? `<g class="${returning ? "stoneBack" : "stoneIn"}" style="${drift};--at:${returning ? 1260 : play.first + order * play.pace}ms">${rock}</g>` : "";
    if (!mark && !still && !back && !moving) return "";
    return `<g transform="translate(${x} ${y})">${mark}${back}${moving}${still ? rock : ""}${undo}</g>`;
  }).join("");
  const extra = play.overflow && (showing || returning)
    ? `<g transform="translate(365 430)"><g class="${returning ? "stoneExtra" : "stoneBounce"}" style="--at:${play.first + 4 * play.pace}ms">
      <g transform="scale(.88 .67)">${stone(true, 10)}</g></g></g>` : "";
  return pieces + extra;
}

export function stoneRim(fitted: number, tilted: boolean, sealed: boolean, r?: Reeds) {
  const board = r?.board && !sealed;
  const stones = Array.from({ length: 6 + (board ? 0 : Math.min(4, fitted)) }, (_, i) => {
    const { x, y, rotate } = rimSlot(i);
    return {
      y,
      art: `<g transform="translate(${x} ${y}) ${rotate}">${stone(i >= 6, i)}</g>`,
    };
  }).sort((a, b) => a.y - b.y);
  const leak = r?.miss ? Math.min(4, Number(r.board!.digits)) : fitted;
  return `<svg ${board ? "" : 'aria-hidden="true"'} class="stoneRim ${tilted ? "level" : "tipped"}" viewBox="0 0 730 558">
    <ellipse cx="365" cy="251" rx="301" ry="199" fill="#002937" opacity=".58"/>
    <ellipse cx="365" cy="236" rx="258" ry="169" fill="url(#cr-reflection)" opacity="${sealed ? 0.86 : 0.62}"/>
    <g fill="none" stroke="#b8fff4" opacity=".54" stroke-width="3">
      <ellipse cx="365" cy="235" rx="191" ry="117"/>
      <ellipse cx="365" cy="235" rx="183" ry="109" stroke-dasharray="17 40 55 10"/>
      <path d="M251 173q16 9 32 0t34 0m55 96q33 10 50 0m19 -88q18 7 26 0"/>
    </g>
    ${sealed ? "" : spill(leak)}
    ${stones.map((s) => s.art).join("")}
    ${board ? practiceRim(r) : ""}
  </svg>`;
}

// The planks and walking feet share a single vanishing line, including on
// portrait screens. Each far corner is also the next plank's near corner.
export function footbridge() {
  const count = 26;
  const plank = (i: number) => {
    const t = i / count;
    return {
      x: 180 + 694 * t,
      y: 505 - 436 * t,
      w: 166 - 93 * t,
      h: 26 - 14 * t,
    };
  };
  const boards = Array.from({ length: count }, (_, k) => {
    const i = count - k - 1;
    const { x, y, w, h } = plank(i),
      b = plank(i + 1);
    const path = `M${x - w} ${y - h} L${x + w} ${y + h} L${b.x + b.w} ${b.y + b.h} L${b.x - b.w} ${b.y - b.h} Z`;
    return `<path d="${path}" transform="translate(0 9)" fill="#88411e" stroke="#552a19" stroke-width="2"/>
      <path d="${path}" fill="${["#e29a4d", "#ce7537", "#eda858", "#e58f40"][i % 4]}" stroke="#85411c" stroke-width="2"/>
      <path d="M${x - w + 10} ${y - h - 1}l${w * 2 - 12} ${2 * h - 1}" stroke="#ffd67a" stroke-width="3" />
      <path d="M${x - w + 36} ${y - h - 8}l${w * 0.42} ${h * 0.44}m9 0l${w * 0.51} ${h * 0.54}" stroke="#aa5e2b" fill="none" opacity=".8" stroke-width="1.5"/>
      ${[-1, 1].map((sign) => `<circle cx="${x + sign * w * 0.8 + 13}" cy="${y + sign * h * 0.8 - 9}" r="3.3" fill="#672c15" stroke="#f3c565"/>`).join("")}`;
  }).join("");
  return `<svg aria-hidden="true" class="footbridge" viewBox="0 0 1000 600" preserveAspectRatio="none">
    <path d="M36 522L349 573L956 102L805 80Z" fill="#002333" opacity=".48"/>
    <path d="M27 496L813 59M329 545L937 92" stroke="#61341a" stroke-width="19"/>${boards}</svg>`;
}

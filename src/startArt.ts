import type { Friend } from "./battle";
import { image } from "./sound";
import "./startArt.css";

type Beat = "nell" | "charm" | "latch" | "jacket";
const setting: Record<Beat, string> = {
  nell: "opening/valley",
  charm: "village",
  latch: "ending/tracks",
  jacket: "village",
};

// One safe frame between the HUD and the spoken line. The sets extend past
// its edges so the latch and the wheel stay in view on either screen shape.
const prop = (id: string, x: number, y: number, w: number, h: number) =>
  `<image href="${image(id)}" x="${x}" y="${y}" width="${w}" height="${h}"/>`;
const shade = (x: number, y: number, r: number) =>
  `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r / 6}" fill="url(#ranger-shadow)"/>`;
const prize = (id: string, x: number, y: number, size: number) =>
  `<g transform="translate(${x} ${y})">
    <g class="find-item">
      <circle r="${size * 0.86}" fill="url(#ranger-sun)"/>
      ${prop(id, -size / 2, -size / 2, size, size)}
      <g fill="#fffde1" stroke="#fdc74b" stroke-width="2">
        <use href="#ranger-star" x="${-size * 0.46}" y="${-size * 0.31}"/>
        <use href="#ranger-star" x="${size * 0.46}" y="${size * 0.21}"/>
        <use href="#ranger-star" x="${size * 0.36}" y="${-size * 0.44}"/>
      </g>
    </g>
  </g>`;

function nell() {
  return `<path d="M-1400 81H424" stroke="#522c21" stroke-width="36"/>
    <path d="M-1400 78H424" stroke="#b15522" stroke-width="24"/>
    <path d="M-1400 70H424" stroke="#fcb751" stroke-width="6"/>
    ${prop("opening/ledge", -627, 73, 656, 328)}
    ${prop("opening/ledge", -109, 103, 496, 248)}
    ${shade(171, 271, 108)}
    ${prop("opening/appeal", 65, 73, 205, 201)}
    <path d="M421 141V257" stroke="#612f1c" stroke-width="14"/>
    <path d="M419 141V257" stroke="#ffc359" stroke-width="6"/>
    ${prop("wheel", 341, 0, 160, 163)}
    ${prop("basketlift", 338, 211, 166, 172)}
    ${shade(806, 562, 183)}
    <g transform="translate(1000 0) scale(-1 1)">
      ${prop("wave", 29, 24, 350, 552)}
    </g>
    ${prize("glove", 588, 342, 220)}`;
}

function charm(friend: Friend) {
  return `${shade(680, 500, 241)}
    ${prop("treasure", 518, 209, 316, 310)}
    <g class="find-vines-left">${prop("thorns", 118, 340, 518, 219)}</g>
    <g class="find-vines-right">${prop("thorns", 592, 347, 518, 218)}</g>
    ${shade(284, 540, 223)}
    <g class="find-helper">
      ${prop(friend, 97, friend === "bat" ? 98 : 198, 361, 351)}
    </g>
    ${prize("shield", 672, 154, 209)}`;
}

// Same door, posts and brass bolt as the reverse angle in the ending.
// The fist meets the gap below the bolt. The bolt never moves here.
function latch() {
  return `${shade(482, 573, 1100)}
    ${[-1161, -646, -131, 985, 1500].map((x) => prop("ending/fence", x, 198, 515, 375)).join("")}
    ${[309, 935].map((x) => prop("ending/post", x, 143, 135, 435)).join("")}
    ${prop("ending/gate", 500, 51, 491, 523)}
    <g transform="translate(1073 0) scale(-1 1)">
      ${prop("ending/latch", 388, 256, 314, 52)}
    </g>
    <g class="find-reach">
      <g transform="translate(358 303) rotate(-20 110 125)">
        <path d="M16 188L-460 1228H-74L129 212Z" fill="#0e747a" stroke="#4b281a" stroke-width="7"/>
        <path d="M29 220L-397 1228" stroke="#44b6ae" stroke-width="15"/>
        ${prop("glove", 0, 0, 220, 246)}
      </g>
    </g>
    <path class="find-knock" d="M366 331l-40-20m32 48l-52 7m263-36l40-21m-33 49l50 8"
      stroke="#fff6bd" stroke-width="12" stroke-linecap="round"/>`;
}

function jacket(friend: Friend, equipped: boolean) {
  const hearts = Array.from(
    { length: 10 },
    (_, i) =>
      `<g transform="translate(${203 + i * 66} 510)">
      <use href="#ranger-heart" fill="#7b4434"/>
      ${i < 8 || equipped ? `<use class="${i < 8 ? "" : "find-snap"}" href="#ranger-heart" fill="url(#ranger-red)"/>` : ""}
    </g>`,
  ).join("");
  return `${prop("arch", 110, -76, 780, 798)}
    ${shade(496, 435, 161)}
    ${prize("jacket", 500, 241, 350)}
    ${shade(189, 449, 144)}
    ${prop(friend, 55, friend === "bat" ? 117 : 192, 261, 257)}
    <rect x="148" y="464" width="704" height="90" rx="45" fill="#10383b" stroke="#632f1e" stroke-width="11"/>
    <rect x="148" y="464" width="704" height="90" rx="45" fill="none" stroke="#ffc758" stroke-width="5"/>
    <g stroke="#ffecaf" stroke-width="3.4" stroke-linejoin="round">${hearts}</g>`;
}

export function startArt(beat: Beat, friend: Friend, equipped = false) {
  const picture =
    beat === "nell"
      ? nell()
      : beat === "charm"
        ? charm(friend)
        : beat === "latch"
          ? latch()
          : jacket(friend, equipped);
  return `<div class="start-art find-${beat}${equipped ? " equipped" : ""}" aria-hidden="true">
    <img alt="" draggable="false" src="${image(setting[beat])}">
    <svg viewBox="0 0 1000 580">
      <defs>
        <radialGradient id="ranger-sun">
          <stop stop-color="#fffde3"/><stop offset=".58" stop-color="#ffde55" stop-opacity=".88"/>
          <stop offset="1" stop-color="#ffbf23" stop-opacity="0"/>
        </radialGradient>
        <radialGradient id="ranger-shadow">
          <stop stop-color="#231d11" stop-opacity=".74"/>
          <stop offset="1" stop-color="#3a2213" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="ranger-red" x2="0" y2="1">
          <stop stop-color="#ff8283"/><stop offset=".48" stop-color="#fb414d"/>
          <stop offset="1" stop-color="#ae113f"/>
        </linearGradient>
        <path id="ranger-star" d="M0-24Q3-3 18 0Q3 3 0 24Q-3 3-18 0Q-3-3 0-24Z"/>
        <path id="ranger-heart" d="M0 23C-5 18-27 4-27-9C-27-24-10-29 0-15C10-29 27-24 27-9C27 4 5 18 0 23Z"/>
      </defs>
      ${picture}
    </svg>
  </div>`;
}

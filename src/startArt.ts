import type { Friend } from "./battle";
import { image } from "./sound";
import "./startArt.css";

type Beat = "nell" | "glove" | "charm" | "jacket";
const prop = (
  id: string,
  x: number,
  y: number,
  w: number,
  h: number,
  align = "xMidYMid",
) =>
  `<image href="${image(id)}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="${align}"/>`;
const shade = (x: number, y: number, r: number) =>
  `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r / 6}" fill="url(#ranger-shadow)"/>`;
const prize = (id: string, x: number, y: number, size: number) =>
  `<g transform="translate(${x} ${y})">
    <g class="find-item">
      <circle r="${id === "start/glove" ? size * 0.67 : size * 0.86}" fill="url(#ranger-sun)"/>
      ${prop(id, -size / 2, -size / 2, size, size)}
      <g fill="#fffde1" stroke="#fdc74b" stroke-width="2">
        <use href="#ranger-star" x="${-size * 0.46}" y="${-size * 0.31}"/>
        <use href="#ranger-star" x="${size * 0.46}" y="${size * 0.21}"/>
        <use href="#ranger-star" x="${size * 0.36}" y="${-size * 0.44}"/>
      </g>
    </g>
  </g>`;

// Reuse B3's riverbank coordinates and rock outline (OpeningStage.river).
// The foreground rocks cover the near end of the ledge, as in the fall.
function riverbank() {
  const valley = prop("opening/valley", 0, -580, 2048, 2432);
  return `<g transform="translate(0 222) scale(1.8) translate(-934 -590)">
    ${valley}
    ${shade(1098, 738, 96)}
    ${prop("opening/ledge", 934, 590, 248, 156, "none")}
    <clipPath id="near-bank">
      <path d="M876 608 H928 Q929 632 943 641 Q957 652 966 668 Q979 669 984 684 Q972 687 985 696 Q994 707 981 720 Q988 728 1002 749 L1003 754 H876 Z"/>
    </clipPath>
    <g clip-path="url(#near-bank)">${valley}</g>
  </g>`;
}

function nell(glove: boolean) {
  // The post rests on the stone pier. Hang the basket's loop from the
  // wheel above Crumb, leaving a clear gap under the basket for the drop.
  return `${prop("beam", 10, 47, 468, 195)}
    ${prop("basketlift", 351, 178, 152, 157)}
    ${prop("wheel", 345, 26, 164, 167)}
    ${shade(229, 425, 120)}
    ${prop("opening/appeal", 118, 219, 216, 210)}
    <g transform="translate(1840 100) scale(-1 1)">
      ${prop("opening/ledge", 0, 0, 1240, 620)}
    </g>
    ${shade(798, 535, 207)}
    <g transform="translate(1030 17) scale(-1 1)">
      ${
        glove
          ? prop("start/wave", 0, 0, 421, 538) +
            prize("start/glove", 375, 105, 184)
          : prop("start/nell", 0, 0, 425, 538)
      }
    </g>`;
}

function charm(friend: Friend) {
  return `${shade(683, 488, 228)}
    ${prop("start/treasure", 524, 202, 320, 320)}
    ${shade(274, 512, 215)}
    <g class="find-helper">
      ${prop(friend, 94, friend === "bat" ? 77 : 169, 361, 351, "xMidYMax")}
    </g>
    ${prize("start/shield", 680, 151, 229)}`;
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
    ${shade(262, 464, 112)}
    ${prop(friend, 152, friend === "bat" ? 150 : 244, 220, 220, "xMidYMax")}
    <rect x="148" y="464" width="704" height="90" rx="45" fill="#10383b" stroke="#632f1e" stroke-width="11"/>
    <rect x="148" y="464" width="704" height="90" rx="45" fill="none" stroke="#ffc758" stroke-width="5"/>
    <g stroke="#ffecaf" stroke-width="3.4" stroke-linejoin="round">${hearts}</g>`;
}

export function startArt(beat: Beat, friend: Friend, equipped = false) {
  const picture =
    beat === "charm"
      ? charm(friend)
      : beat === "jacket"
        ? jacket(friend, equipped)
        : nell(beat === "glove");
  // Frame the scenery and props in the same coordinates on either screen.
  const scene =
    beat === "charm"
      ? prop("start/path", -318, -1047, 2310, 2310)
      : beat === "jacket"
        ? prop("mill", -870, -334, 2214, 1476)
        : riverbank();
  return `<div class="start-art find-${beat}${equipped ? " equipped" : ""}" aria-hidden="true">
    <svg class="find-scene" viewBox="0 0 1000 580">${scene}</svg>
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

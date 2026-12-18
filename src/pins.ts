import { friends, type Pin } from "./battle";
import type { Reeds } from "./reeds";
import { animal, creekDefs } from "./reedsArt";
import lines from "./lines.json";

// The pack can sit over the battle. Keep both copies of the swimmer's
// gradient IDs private to their image, using the creek's own portrait.
export const swimmerPortrait =
  "data:image/svg+xml," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 244 215">${creekDefs()}${animal("swimmer")}</svg>`,
  );
const swimmer = '<img alt="The swimmer" src="' + swimmerPortrait + '">';

export function pinPortrait(ranger: string, worn: boolean) {
  return `<span class="pinPortrait">${ranger}${worn ? pinArt("shell") : ""}</span>`;
}

// Both Packs show the same action for the saved equipment.
export function shellCard(r: Reeds) {
  const worn = r.worn === "shell";
  return {
    worn,
    action: worn ? "shell:remove" : "shell:wear",
    label: worn ? "Take it off" : "Put it on",
    status: worn ? "You're wearing it ✓" : "In your pack",
  };
}

export function creekRewards(
  r: Reeds | undefined,
  pic: (id: string) => string,
  view: "pack" | "hud",
  canChange = false,
  skin = 0,
) {
  if (!r) return "";
  const mark = r.mark ? friends[r.mark][0] + " earned a mark for helping" : "";
  if (view === "hud") {
    // Brack already shows the equipped pin and moves it to the hit on impact.
    return (
      (r.invited ? swimmer : "") +
      (r.mark
        ? `<span class="brookMark" role="img" aria-label="${mark}">${pic(r.mark)}★</span>`
        : "")
    );
  }
  const { worn, action, label, status } = shellCard(r);
  const toggle = canChange
    ? `<button class="${worn ? "sub" : "gold"}" data-act="${action}">${label}</button>`
    : "";
  return (
    (r.pins
      ? `<div class="packShell">${pinPortrait(pic("hab"[skin] + "0"), worn)}
        ${pinArt("shell")}<span><b>Shell pin</b>
        <strong>${status}</strong>
        <small>${lines.pinShell}</small></span>${toggle}</div>`
      : "") +
    (r.invited
      ? `<div>${swimmer}<b>The swimmer</b><small>Lives in Willow Creek and dives for coins</small></div>`
      : "") +
    (r.mark ? `<div>${pic(r.mark)}<b>★</b><small>${mark}</small></div>` : "")
  );
}

// The case, preview and strap can all show the same piece of jewelry at once.
let serial = 0;
export function pinArt(id: Pin): string {
  const n = "brookPin" + ++serial;
  const gold = `url(#${n}Gold)`;
  const enamel = `url(#${n}Sea)`;
  const pearl = `url(#${n}Pearl)`;

  function fluting(angle: number, length: number) {
    // Each scallop is a convex piece of enamel in its own brass setting.
    const path = "M0 0Q-14-40-10-60C-7-73 8-72 10-60Q14-40 0 0Z";
    return `<g transform="translate(50 78) rotate(${angle}) scale(${length / 70})">
      <path d="${path}" stroke="#492016" stroke-width="7"/>
      <path d="${path}" stroke="${gold}" stroke-width="4" fill="${enamel}"/>
      <path d="${path}" stroke="#60240b" stroke-width="1" fill="none"/>
      <path fill="#042e54" opacity=".4" d="M6-64Q17-57 0-4Q9-45 6-64"/>
      <path fill="#88ffed" opacity=".55" d="M-8-53Q-6-67 1-66Q-7-52-2-24Q-8-38-8-53"/>
      <path fill="none" stroke="#fff9ce" stroke-width="1.4" d="M-12-57Q-10-67-3-69"/>
      <ellipse cx="-5" cy="-59" rx="2" ry="4" transform="rotate(26 -5 -59)" fill="#fff"/>
      <circle cx="-4" cy="-48" r="1.4" fill="#b4ffff"/>
    </g>`;
  }

  function shell() {
    const scroll = `<path d="M43 79Q35 67 26 73C20 78 28 85 31 79Q33 75 28 76Q32 72 41 83L31 87Q39 92 46 85Z"
      fill="${gold}" stroke="#5d2918" stroke-width="2"/>
      <path d="M26 76Q30 69 38 76M35 87L41 84" stroke="#fff8b3" stroke-width="1.5" fill="none"/>`;
    return `
      ${[4, 3, 2, 1].map((i) => fluting(-i * 16, 70 - i * i * 1.55) + fluting(i * 16, 70 - i * i * 1.55)).join("")}
      ${fluting(0, 70)}
      ${scroll}<g transform="translate(100 0) scale(-1 1)">${scroll}</g>
      <path d="M42 82L50 96 58 82" fill="${gold}" stroke="#562815" stroke-width="2.5"/>
      <path d="M49 86L50 92 53 86" fill="#fff8ab"/>
      <circle cx="50" cy="75" r="12" fill="${gold}" stroke="#4a2117" stroke-width="2.5"/>
      <circle cx="50" cy="75" r="9" fill="${pearl}" stroke="#7b3717" stroke-width="1.6"/>
      <ellipse cx="47" cy="71" rx="3.3" ry="2" fill="white" transform="rotate(-35 47 71)"/>
      <circle cx="54" cy="79" r="1.4" fill="#fff4cb"/>`;
  }

  function hook() {
    return `
      <path d="M21 32L23 64C25 105 84 103 85 60L92 57 64 34 59 67 68 64C64 79 42 80 41 62L40 32Z"
        fill="#b25b15" stroke="#4d2517" stroke-width="4"/>
      <path d="M24 33L26 62C28 100 82 99 82 58L88 56 65 37 61 64 71 60C71 80 40 86 38 63L37 33Z"
        fill="${gold}" stroke="#763414" stroke-width="1.5"/>
      <path d="M27 40L29 63Q31 83 51 86Q35 81 34 63L33 40Z" fill="#fff8ae"/>
      <path d="M36 63Q42 91 68 74Q53 97 34 75Z" fill="#ec8910"/>
      <path d="M63 60L66 38 72 53Z" fill="#fffaab"/>
      <path d="M72 53L87 56 80 59Q80 75 70 81Q76 70 72 53" fill="#e57815"/>
      <path d="M66 40L71 53 64 58" stroke="#fffed5" stroke-width="2.4" fill="none"/>
      <path d="M70 54Q75 68 62 78M26 45L27 58" stroke="#fff6a3" stroke-width="1.8" fill="none"/>
      <path d="M20 33Q29 38 40 32L42 40Q32 47 20 42Z" fill="${gold}" stroke="#713013" stroke-width="2"/>
      <circle cx="30" cy="24" r="19" fill="${gold}" stroke="#4d2517" stroke-width="3.5"/>
      <circle cx="30" cy="24" r="12" fill="${enamel}" stroke="#864215" stroke-width="2.5"/>
      <path d="M19 23L27 14 37 16 33 20 26 21 24 27Z" fill="#5ef2ea"/>
      <path d="M24 33L32 28 40 25 36 31 30 35Z" fill="#11b2bf"/>
      <path d="M16 20Q19 10 29 9" fill="none" stroke="#fffdc8" stroke-width="2.5"/>
      <ellipse cx="25" cy="18" rx="4" ry="2" transform="rotate(-32 25 18)" fill="white"/>`;
  }

  return `<svg class="brookPin" viewBox="0 0 100 100" aria-hidden="true" stroke-linejoin="round" stroke-linecap="round">
    <defs>
      <linearGradient id="${n}Gold" x1=".23" x2=".72" y1="0" y2="1">
        <stop stop-color="#fffdb3"/><stop offset=".18" stop-color="#ffb919"/>
        <stop offset=".37" stop-color="#e8750d"/><stop offset=".52" stop-color="#ffdb43"/>
        <stop offset=".63" stop-color="#fff5a1"/><stop offset=".82" stop-color="#ffb00a"/>
        <stop offset="1" stop-color="#b9500e"/>
      </linearGradient>
      <radialGradient id="${n}Sea" cx=".35" cy=".15" r=".82">
        <stop stop-color="#6dfff0"/><stop offset=".22" stop-color="#02c6c3"/>
        <stop offset=".55" stop-color="#037483"/><stop offset="1" stop-color="#04344f"/>
      </radialGradient>
      <radialGradient id="${n}Pearl" cx=".34" cy=".27" r=".86">
        <stop stop-color="#fff"/><stop offset=".38" stop-color="#fff0cd"/>
        <stop offset=".75" stop-color="#d69998"/><stop offset="1" stop-color="#fff8bd"/>
      </radialGradient>
    </defs>
    ${id === "shell" ? shell() : hook()}
  </svg>`;
}

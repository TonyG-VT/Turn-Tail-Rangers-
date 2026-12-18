import { portrait } from "./portraits";
import { friends, intent, resolve, type CreekTarget } from "./battle";
import type { Run } from "./journey";
import { growthArt, growthBonus, growthName } from "./growth";
import { image, type Line } from "./sound";
import lines from "./lines.json";
import { canPlace, outsideStones } from "./pool";
import { pool, shownFight, type Reeds } from "./reeds";
import {
  animal,
  creekDefs,
  footbridge,
  looseRock,
  rushes,
  stoneRim,
} from "./reedsArt";
import { pinArt, pinPortrait } from "./pins";
import "./reeds.css";
import "./pool.css";

const pic = (id: string, cls = "") =>
  `<img alt="" class="${cls}" draggable="false" src="${portrait(id)}">`;
const action = (id: string, text: string, cls = "sub", attrs = "") =>
  `<button class="${cls}" data-act="brook:${id}" ${attrs}>${text}</button>`;
const go = (id: string, text: string) => action(id, text, "gold");
const wheel = (attrs = "") => action("wheel", pic("wheel") + "Go to the mill", "sub", attrs);
const hero = (run: Run, frame = 0) => "hab"[run.skin] + frame;
const pair = (run: Run, r: Reeds) =>
  `<span class="brookTeam">${pinPortrait(pic(hero(run)), r.worn === "shell")}${pic(growthArt(run.starter, run))}</span>`;
const hearts = (hp: number, max: number) =>
  `<span class="brookHearts" aria-label="${hp} of ${max} hearts">${"♥".repeat(hp)}<i>${"♥".repeat(max - hp)}</i></span>`;

function dock(run: Run, walk = false) {
  return `<div class="boards">${pic("ending/post", "stump")}${pic("ending/deck", "jetty")}
    <div class="walkers">${pic(hero(run, walk ? 12 : 4), "scout")}${pic(growthArt(run.starter, run), "partner")}</div></div>`;
}

function walkers(run: Run) {
  return `<div class="walkers">
    <span class="scout">${[4, 5, 6, 7].map((i) => pic(hero(run, i))).join("")}</span>
    ${pic("run" + run.starter, "partner")}</div>`;
}

function approach(run: Run) {
  return `<div class="gateWalk">${run.creek?.roof ? "" : pic("arch", "gardenArch")}${walkers(run)}</div>`;
}

function walk(run: Run, r: Reeds) {
  const fork = r.phase === "fork",
    approach = fork || r.phase === "walk";
  const choices = fork
    ? action("high", "Take the high path", "highSign trailSign") +
      action(
        "planks",
        r.revealed ? "Meet the swimmer" : "Walk across the planks",
        "lowSign trailSign",
      )
    : r.phase === "wheel"
      ? go("follow", "Go to the mill")
      : "";
  return `<div class="creekWalk spot${r.spot} ${approach ? "approach" : "depart"} ${r.high ? "highRoad" : ""}">
    ${approach ? `<div class="highBank">${pic("opening/ledge")}${pic("opening/ledge")}${pic("ending/landing")}</div>` : ""}
    ${footbridge()}
    <div class="reedBed first">${rushes()}</div>
    <div class="reedBed second">${rushes()}</div>
    ${pic("ending/deck", "forkDock")}${walkers(run)}
    ${r.revealed && approach ? `<div class="sighting spot${r.spot}">${animal("leaf")}${animal("swimmer")}</div>` : ""}
    ${choices}
  </div>`;
}

function splash() {
  return `<svg class="spray" viewBox="0 0 300 190" aria-hidden="true">
    <path d="M34 159Q82 160 34 88Q89 105 88 145Q110 111 61 38Q123 85 129 144Q160 92 218 65Q170 121 186 142Q233 94 283 124Q232 127 214 159Q161 186 34 159Z" fill="url(#cr-water)" stroke="#deffff" stroke-width="4"/>
    <g fill="#98ffff" stroke="white" stroke-width="2">
      ${Array.from({ length: 20 }, (_, i) => `<circle cx="${20 + ((i * 37) % 263)}" cy="${54 + Math.cos(i * 14) * 45}" r="${2 + (i % 5)}"/>`).join("")}
    </g></svg>`;
}

function lunge(run: Run, r: Reeds) {
  return `<div class="jumpOut spot${r.spot}">${dock(run, true)}
    <div class="reedBed first">${rushes()}</div>
    <div class="reedBed second">${rushes()}</div>
    ${animal("leaf", "onPad")}${splash()}${animal("swimmer")}</div>`;
}

function stream(n: number) {
  return `<svg class="pour" viewBox="0 0 480 170" preserveAspectRatio="none" aria-hidden="true">
    <path d="M0 19C91 260 275 -44 480 105" stroke="#74eaff" stroke-opacity=".36" stroke-width="35" fill="none"/>
    <path d="M0 19C91 260 275 -44 480 105" stroke="#4cd8eb" stroke-width="18" fill="none"/>
    <path d="M0 19C91 260 275 -44 480 105" stroke="#f1ffff" stroke-width="5" stroke-dasharray="60 17" fill="none"/>
    ${Array.from({ length: n }, (_, i) => `<path transform="translate(${116 + 105 * i} ${87 - 22 * i}) scale(1.2)" d="M0 17C-48 -12 -12 -31 0 -13C12 -31 48 -12 0 17Z" fill="#fc3746" stroke="#fff7af" stroke-width="4"/>`).join("")}
  </svg>`;
}

function fight(
  run: Run,
  r: Reeds,
  f: ReturnType<typeof shownFight>,
  result?: Reeds["reply"],
) {
  const rolling = r.phase === "roll";
  const paid = !!result || rolling;
  const [, basic, power] = friends[f.friend];
  const name = growthName(f.friend, run);
  const extra = growthBonus(f.friend, run);
  const aim = f.aimed && !paid && !f.outcome;
  const preview = aim ? resolve(f, "strike", r.move ?? "bite", run) : undefined;
  const targets = (["leaf", "swimmer"] as const)
    .map((id: CreekTarget) => {
      const leaf = id === "leaf",
        hp = leaf ? f.leaf! : f.enemy;
      const incoming =
        paid && result
          ? result.arrows
              .filter((a) => a.foe === id)
              .reduce((v, a) => v + a.damage, 0)
          : 0;
      if (!hp && !incoming) return "";
      const selected = !paid && (f.target === id || f.friendTarget === id);
      const show = leaf ? "The one with the leaf" : "The swimmer";
      const effect = leaf
        ? f.enemy
          ? "Can give back 3 ♥"
          : "Only splashes if you run"
        : "Its splash takes 2 ♥";
      const cls =
        "foe " +
        id +
        (selected ? " aimed" : "") +
        (!hp ? " retreat" : "") +
        (incoming ? " struck" : "");
      const lost = !leaf && paid ? (result?.healed ?? 0) : 0;
      const tag = `<span class="foeLabel"><b>${show}</b>
      <span class="foeHp">${lost ? `<span class="drained">${hearts(hp - lost, 5)}</span>` : ""}<span class="${lost ? "restored" : ""}">${hearts(hp, leaf ? 3 : 5)}</span></span>
      <small>${effect}</small></span>`;
      const art = `<span class="pondRipples"></span>${animal(id)}${tag}
      ${incoming ? `<b class="strikeNumber">−${incoming}</b>` : ""}
      ${lost ? `<b class="healNumber">+${lost} ♥</b>` : ""}`;
      return paid || f.outcome || r.example
        ? `<div class="${cls}">${art}</div>`
        : action(id, art, cls, `aria-pressed="${selected}"`);
    })
    .join("");
  const arrows = preview
    ? preview.arrows
        .map(({ source, foe, damage }, i) => {
          const x = source === "ranger" ? 285 : 375,
            end = (foe === "leaf" ? 305 : 760) + (i ? 40 : -40);
          return `<g class="line${i}"><path d="M${x} 354 Q${x + 60} 334 ${end} 275" fill="none" stroke="#17373c" stroke-width="12"/>
      <path d="M${x} 354 Q${x + 60} 334 ${end} 275" fill="none" stroke="${i ? "#94ffff" : "#ffe46b"}" stroke-width="7"/>
      <path d="M-19 9L8 -14L18 17L0 8Z" transform="translate(${end} 275)" fill="${i ? "#94ffff" : "#ffe46b"}" stroke="#17373c" stroke-width="3"/>
      <g transform="translate(${end} 316)"><circle r="23" stroke="#fff6c9" stroke-width="3" fill="#0f323f"/><text y="10" font-family="Ranger" font-size="29" text-anchor="middle" fill="white">${i + 1}</text></g>
      <title>${source} hits ${foe} for ${damage}</title></g>`;
        })
        .join("")
    : "";
  const reply =
    paid && result
      ? `
    ${result.splash ? `<div class="splashBack">${splash()}<b>${result.hurt ? "You lost " + result.hurt + " ♥" : result.skip ? "You dodged it!" : "Blocked!"}</b></div>` : ""}
    ${result.shell ? pinArt("shell") : ""}
    ${result.shoved ? `<div class="shoved">They can't splash or heal now</div>` : ""}`
      : "";
  const stage = `<div class="${paid && result?.arrows.length ? "strikePair" : ""}">${dock(run)}</div>${targets}${arrows ? `<svg aria-hidden="true" class="aimLines" viewBox="0 0 1000 600" preserveAspectRatio="none">${arrows}</svg>` : ""}
    ${reply}${result?.healed ? stream(result.healed) : ""}`;
  if (rolling) return [stage + die(r.die!), ""];
  const runButton = action("run", `<span>Run</span><small>4, 5, 6</small>`, "sub escape");
  if (r.example) {
    const step = [
      "Hit the one with the leaf",
      "Hit the swimmer",
      "Hit the swimmer again",
    ][r.example - 1];
    return [
      stage,
      `<b>Step ${r.example}: ${step}</b>` +
        (r.example < 3 ? go("example", "Next") : "") +
        go("retry", "Try again"),
    ];
  }
  if (f.outcome === "lost" && !paid)
    return [
      stage,
      `<b>Stop the one with the leaf first</b>${(f.losses ?? 0) >= 2 ? action("example", "Show me") : ""}${go("retry", "Try again with 10 ♥")}`,
    ];
  if (paid && result) {
    const impact =
      f.outcome === "won"
        ? "You won!"
        : result.shoved
          ? name + " tipped the leaf!"
          : result.hurt
            ? `Splash! You lost ${result.hurt} ♥`
            : "You're safe";
    return [
      stage,
      `<b class="impactText">${impact}</b>` +
        (result.healed
          ? `<b class="healText">The leaf gave the swimmer ${result.healed} ♥</b>`
          : ""),
    ];
  }
  const cmd = (
    id: string,
    label: string,
    help: string,
    art: string,
    picked = false,
    enabled = aim,
  ) =>
    action(
      id,
      pic(art) + `<span>${label}<small>${help}</small></span>`,
      "brookMove" + (picked ? " chosen" : ""),
      `aria-pressed="${picked}" ${enabled ? "" : "disabled"}`,
    );
  const special = f.friend === "bat" ? "Dodge" : power;
  const desc =
    f.friend === "turtle"
      ? `Blocks 3 ♥, and they lose ${1 + extra} ♥`
      : f.friend === "bat"
        ? `You don't get hit, and they lose ${1 + extra} ♥`
        : `They lose ${3 + extra} ♥`;
  const canShove = f.friend === "turtle" && f.leap && f.leaf && f.enemy;
  const ready = !!(r.strike && r.move && !r.split && preview);
  const forecast = ready && preview ? turnPreview(preview) : "";
  const orders =
    cmd("strike", "Strike", "They lose 2 ♥", "glove", r.strike) +
    cmd("guard", "Guard", "Blocks the splash", "shield", false, intent(f) > 0) +
    cmd("bite", basic, `They lose ${1 + extra} ♥`, growthArt(f.friend, run), r.move === "bite") +
    (f.leap
      ? cmd("flame", special, desc, friends[f.friend][4], r.move === "flame")
      : "") +
    (canShove
      ? cmd(
          "shove",
          "Shove",
          `Tips the leaf, and they lose ${1 + extra} ♥`,
          extra ? "longway/turtle" : "runturtle",
          r.move === "shove",
        )
      : "") +
    action(
      "go",
      "Go!" + forecast,
      "gold confirmPair",
      ready ? "" : "disabled",
    ) +
    runButton;
  const split =
    f.target && f.leaf && f.enemy
      ? action(
          "split",
          r.split
            ? "Tap who " + name + " should hit"
            : "Choose who " + name + " hits",
          "splitAim",
          `aria-pressed="${!!r.split}"`,
        )
      : "";
  return [stage + split, orders];
}

function turnPreview(result: ReturnType<typeof resolve>) {
  const damage = result.hit + result.bite;
  const reply =
    result.next.outcome === "won"
      ? "You win!"
      : result.next.outcome === "lost"
        ? "You run out of hearts"
        : result.hurt
          ? `You lose ${result.hurt} ♥`
          : !result.splash
            ? "They can't splash you"
            : result.skip
              ? "You dodge the splash"
              : "You block the splash";
  const heal = result.healed
    ? `<br>The swimmer gets ${result.healed} ♥ back`
    : "";
  return `<small>They lose ${damage} ♥<br>${reply}${heal}</small>`;
}

// One uncounted mound in M2. Only the full board shows a countable
// supply, including one spare, before any Help is given.
function stonePile(r: Reeds, locked: boolean) {
  const b = r.board!;
  const outside = r.phase === "stones" ? 5 : r.miss ? outsideStones(b, Infinity) : 5 - r.fitted;
  const supply = b.level === "M1"
    ? `<b>Outside</b><span class="stoneTray">${Array.from({ length: outside }, looseRock).join("")}</span>`
    : `<svg class="stoneHeap" viewBox="0 0 210 118" aria-hidden="true">
      <ellipse cx="105" cy="98" rx="99" ry="16" fill="#08253277"/>
      <path d="M8 86L29 60L48 59L66 32L89 27L103 9L133 13L156 36L158 51L182 54L204 81L198 99L134 109L41 104L7 96Z" stroke="#512913" stroke-width="5" stroke-linejoin="round" fill="url(#cr-amber)"/>
      <path d="M8 86L48 88L72 78L81 99L115 92L122 103L161 83L183 91L202 84L198 99L134 109L41 104L7 96Z" fill="#a35022"/>
      <path d="M32 62L50 65L68 38L92 35L107 15L132 18M152 53L176 61L184 71M42 82L67 75L90 81M106 52L127 43L149 51" fill="none" stroke="#fff4af" stroke-linecap="round" stroke-width="6"/>
      <path d="M96 72L110 59L124 72L110 86Z" fill="#48dacf" stroke="#7e431d" stroke-width="5"/></svg>`;
  return canPlace(b)
    ? action("stone", supply, "poolPile", `aria-label="Put a stone in the gap" ${locked ? "disabled" : ""}`)
    : `<div class="poolPile">${supply}</div>`;
}

function poolKeys(r: Reeds, locked: boolean) {
  const disabled = locked ? "disabled" : "";
  const keys = [1,2,3,4,5,6,7,8,9,0].map(n =>
    action("digit" + n, String(n), "sub", disabled)).join("");
  return `<div class="poolKeys">${keys}
    ${action("erase", "⌫", "sub", `aria-label="Erase digit" ${disabled}`)}
    ${action("help", "Help", "sub", disabled)}
    ${action("check", "Check", "gold", locked || !r.board!.digits ? "disabled" : "data-primary")}
  </div>`;
}

function poolView(run: Run, r: Reeds, locked = true) {
  const { sealed } = pool(r);
  const solving = r.board && !sealed && (r.phase === "pool" || r.phase === "stones");
  // Keep the attempted digits in the record and show them while typing.
  // Once submitted, let the stones play out before confirming the equation.
  const checking = r.phase === "stones" && r.board?.prompt !== "poolTogether";
  const answer = sealed ? "4" : checking || r.miss ? "?" : r.board?.digits || "?";
  return `${dock(run)}<div class="poolGroup">${stoneRim(r.fitted, !!r.tilted, sealed, solving ? r : undefined)}
    ${animal("swimmer")}${animal("leaf")}
    <div class="countStone" aria-live="polite">6 + ${answer} = 10${sealed ? " ✓" : ""}</div>
  </div>${solving ? stonePile(r, locked) : ""}`;
}

function repair(run: Run, r: Reeds, asking: boolean) {
  const { sealed } = pool(r);
  const locked = asking || r.phase === "stones" || !!r.miss;
  let tool = go("tilt", "Tilt the edge");
  if (sealed)
    tool = go("book", r.invited ? "The swimmer's page" : "Invite the swimmer");
  else if (r.board) tool = poolKeys(r, locked);
  return [
    poolView(run, r, locked),
    (r.phase === "fixed" ? "" : tool) +
      (r.mark ? `<b>${friends[r.mark][0]} earned a mark for helping</b>` : "") +
      (r.phase === "fixed"
        ? ""
        : (!sealed ? action("book", pic("book") + "The swimmer's page") : "") +
          (r.fight?.outcome !== "won" && !sealed
            ? action("rematch", "Fight")
            : "") +
          (run.done ? action("back", "Back") : wheel())),
  ];
}

function book(run: Run, r: Reeds) {
  const { sealed } = pool(r);
  const coins = Array.from(
    { length: 5 },
    (_, i) => `<i style="--i:${i}"></i>`,
  ).join("");
  const page = `<div class="fieldPage paperPanel">
    <h2>${pic("book")} The swimmer</h2>
    <div class="diveView ${r.diveResult ? "diveDone" : ""}">
      ${animal("swimmer")}${r.dived && r.diveResult !== "coins" ? "" : `<div class="coinTrail">${coins}</div>`}
      ${r.diveResult === "coins" ? "<b>+25 coins</b>" : r.dived ? "<b>No more coins</b>" : ""}
    </div>
    <b>${sealed ? "Lives in Willow Creek and dives for coins" : "Its pool is leaking"}</b>
    <div class="pageTools">${action("call", "Hear its call")}
      ${!sealed ? go("pool", "Help fix the pool") : !r.invited ? go("invite", "Come along") : !r.diveResult ? go("dive", "Dive") : ""}
    </div>
    ${r.invited ? `<small>The swimmer's in your book now. ${friends[run.starter][0]} will stay with you.</small>` : ""}
  </div>`;
  return [
    `<div class="homeView">${poolView(run, r)}</div>${page}`,
    action("pool", "Back") +
      (run.done ? action("back", "Go to the Lodge") : wheel()),
  ];
}

// Opposite sides add up to seven. Rotate the chosen side to the front
// at the same clock beat as the result caption, even after a pause.
function die(face: number) {
  const sides = ["5", "19", "159", "1379", "13579", "134679"];
  const angles = [[0, 0], [-90, 0], [0, 90], [0, -90], [90, 0], [0, 180]];
  const [x, y] = angles[face - 1];
  const pips = (dots: string) =>
    [...dots].map(n => `<i style="grid-area:${Math.ceil(+n / 3)}/${(+n - 1) % 3 + 1}"></i>`).join("");
  return `<div class="dieTray" aria-hidden="true">
    <div class="creekDie" data-face="${face}" style="--x:${360 - x}deg;--y:${720 - y}deg">
    ${sides.map((dots, i) => {
      const [a, b] = angles[i];
      return `<span style="transform:rotateX(${a}deg) rotateY(${b}deg) translateZ(calc(var(--size) / 2))">${pips(dots)}</span>`;
    }).join("")}</div>
    <div class="winningFaces">${sides.slice(3).map(dots => `<span>${pips(dots)}</span>`).join("")}</div>
  </div>`;
}

function gear(run: Run, r: Reeds, cue?: Line, held = false) {
  const worn = r.worn === "shell";
  const attrs = held ? "disabled" : "";
  const stage = `<div class="pinPanel paperPanel">
    <h2>Shell pin</h2>
    <div class="pinRow">
      ${pinPortrait(pic(hero(run)), worn)}
      <div class="pinLesson">
        ${worn ? "<b>You're wearing it ✓</b>" : pinArt("shell")}
        ${cue === "pinShell" ? hearts(2, 2) : `<span>${lines.pinShell}</span>`}
      </div>
    </div>
  </div>`;
  return [
    stage,
    (worn ? "" : action("wear", "Put it on", "gold", attrs)) +
      action("pool", pool(r).sealed ? "Go see the pool" : "Help fix the pool", worn ? "gold" : "sub", attrs) +
      (run.done ? "" : wheel(attrs)),
  ];
}

export function reedsScene(
  run: Run,
  r: Reeds,
  voice: string,
  cue?: Line,
  waitingForQuestion = false,
) {
  let stage = "",
    controls = "";
  const encounter = r.phase === "fight" || r.phase === "roll" || r.phase === "reply";
  const f = encounter ? shownFight(r, run) : undefined;
  const result =
    r.example && f
      ? resolve(f, "strike", "bite", run)
      : r.phase === "reply"
        ? r.reply
        : undefined;
  switch (r.phase) {
    case "approach":
      stage = approach(run);
      break;
    case "lunge":
      stage = lunge(run, r);
      break;
    case "fight":
    case "roll":
    case "reply":
      [stage, controls] = fight(run, r, result?.next ?? f!, result);
      break;
    case "pins":
      [stage, controls] = gear(run, r, cue, waitingForQuestion);
      break;
    case "stones":
    case "fixed":
    case "pool":
      [stage, controls] = repair(
        run,
        r,
        cue === "poolFit" || waitingForQuestion,
      );
      break;
    case "call":
    case "book":
      [stage, controls] = book(run, r);
      break;
    default:
      stage = walk(run, r);
      if (r.phase === "fork")
        controls = action(
          "reveal",
          r.revealed ? "✓ Show all creatures" : "Show all creatures",
          "sub",
          `aria-pressed="${!!r.revealed}"`,
        );
      if (r.phase === "wheel") controls = action("pool", "Back to the pool");
  }
  const health = (hp: number, shield: number) =>
    `${hearts(hp, 10)}<span>${hp}/10${shield ? " · " + shield + (shield === 1 ? " shield" : " shields") : ""}</span>`;
  const label = f
    ? `<b class="brookHealth">${result ? `<span class="beforeSplash">${health(result.next.hp + result.hurt, result.next.shield + result.absorb)}</span>` : ""}
    <span class="afterSplash">${health(result?.next.hp ?? f.hp, result?.next.shield ?? f.shield)}</span></b>`
    : `<b>Willow Creek</b>`;
  const find =
    encounter && !r.pins
      ? `<div class="findPins">Win a shell pin ${pinArt("shell")}</div>`
      : "";
  const gate = r.phase === "approach";
  const setting = gate ? (run.creek?.roof ? "roof" : "village") : "creek";
  return `<section class="reeds" style="--bg:url('${image(setting)}');--progress:0" data-stride="0" data-phase="${r.phase}" ${r.board?.prompt === "poolTogether" ? 'data-together="true"' : ""} data-impact="strike" ${r.phase === "call" ? "inert" : ""}>
    ${creekDefs()}
    <header>${pair(run, r)}${gate ? `<b>${run.creek?.roof ? "Rooftops" : "Mill Gardens"}</b>` : label}${find}
      ${!encounter && r.pins ? `<button class="sub creekPack" data-act="bag"${r.phase === "pins" && waitingForQuestion ? " disabled" : ""}>${pic("bag")}Pack</button>` : ""}
    </header>
    ${!gate && r.phase !== "book" && r.phase !== "call" && r.phase !== "pins" ? pic("wheel", "creekWheel") : ""}
    <div class="brookStage">${stage}</div>
    <div class="brookControls">
    ${cue ? `<div class="brookLine" role="status" data-cue="${cue}">${voice}<span>${lines[cue]}</span></div>` : ""}
    ${controls ? `<div class="brookActions" ${r.phase === "stones" ? "inert" : ""}>${controls}</div>` : ""}
    </div></section>`;
}

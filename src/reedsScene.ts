import { friends, resolve, type CreekTarget, type Pin } from "./battle";
import type { Run } from "./journey";
import { image } from "./sound";
import lines from "./lines.json";
import { creekLine, pool, shownFight, type Reeds } from "./reeds";
import {
  animal,
  creekDefs,
  footbridge,
  looseRock,
  rushes,
  stoneRim,
} from "./reedsArt";
import { pinArt } from "./pins";
import "./reeds.css";

const pic = (id: string, cls = "") =>
  `<img alt="" class="${cls}" draggable="false" src="${image(id)}">`;
const action = (id: string, text: string, cls = "sub", attrs = "") =>
  `<button class="${cls}" data-act="brook:${id}" ${attrs}>${text}</button>`;
const go = (id: string, text: string) => action(id, text, "gold");
const wheel = () => action("wheel", pic("wheel") + "To the wheel", "sub");
const hero = (run: Run, frame = 0) => "hab"[run.skin] + frame;
const pair = (run: Run) =>
  `<span class="brookTeam">${pic(hero(run, 0))}${pic(run.starter)}</span>`;
const hearts = (hp: number, max: number) =>
  `<span class="brookHearts" aria-label="${hp} of ${max} hearts">${"♥".repeat(hp)}<i>${"♥".repeat(max - hp)}</i></span>`;

function dock(run: Run, walk = false) {
  return `<div class="boards">${pic("ending/post", "stump")}${pic("ending/deck", "jetty")}
    <div class="walkers">${pic(hero(run, walk ? 12 : 4), "scout")}${pic(run.starter, "partner")}</div></div>`;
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
    ? action("high", "High path", "highSign trailSign") +
      action(
        "planks",
        r.revealed ? "Meet the swimmer" : "Walk the planks",
        "lowSign trailSign",
      )
    : r.phase === "wheel"
      ? go("follow", "Follow the wheel")
      : "";
  return `<div class="creekWalk spot${r.spot} ${approach ? "approach" : "depart"} ${r.high ? "highRoad" : ""}">
    ${approach ? `<div class="highBank">${pic("opening/ledge")}${pic("opening/ledge")}${pic("ending/landing")}</div>` : ""}
    ${footbridge()}
    <div class="reedBed first">${rushes()}</div>
    <div class="reedBed second">${rushes()}</div>
    ${pic("ending/deck", "forkDock")}${walkers(run)}
    ${r.revealed && approach ? `<div class="sighting spot${r.spot}">${animal("swimmer")}${animal("leaf")}</div>` : ""}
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
    ${animal("leaf")}${splash()}${animal("swimmer")}</div>`;
}

function stream(n: number) {
  return `<svg class="pour" viewBox="0 0 480 170" preserveAspectRatio="none" aria-hidden="true">
    <path d="M0 19C91 260 275 -44 480 105" stroke="#74eaff" stroke-opacity=".36" stroke-width="35" fill="none"/>
    <path d="M0 19C91 260 275 -44 480 105" stroke="#4cd8eb" stroke-width="18" fill="none"/>
    <path d="M0 19C91 260 275 -44 480 105" stroke="#f1ffff" stroke-width="5" stroke-dasharray="60 17" fill="none"/>
    ${Array.from({ length: n }, (_, i) => `<path transform="translate(${116 + 105 * i} ${87 - 22 * i}) scale(1.2)" d="M0 17C-48 -12 -12 -31 0 -13C12 -31 48 -12 0 17Z" fill="#fc3746" stroke="#fff7af" stroke-width="4"/>`).join("")}
  </svg>`;
}

function fight(run: Run, r: Reeds) {
  const f = shownFight(r),
    paid = r.phase === "reply",
    result = r.reply;
  const [name, basic, power] = friends[f.friend];
  const aim = f.aimed && !paid && !f.outcome;
  const preview = aim ? resolve(f, "strike", r.move ?? "bite") : undefined;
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
      const show = leaf ? "Leaf bearer" : "Swimmer";
      const effect = leaf
        ? f.enemy
          ? "Heals up to 3"
          : "No splash"
        : "Splash −2";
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
          const x = source === "ranger" ? 195 : 310,
            end = (foe === "leaf" ? 305 : 760) + (i ? 40 : -40);
          return `<g class="line${i}"><path d="M${x} 415 Q${x + 60} 343 ${end} 275" fill="none" stroke="#17373c" stroke-width="12"/>
      <path d="M${x} 415 Q${x + 60} 343 ${end} 275" fill="none" stroke="${i ? "#94ffff" : "#ffe46b"}" stroke-width="7"/>
      <path d="M-19 9L8 -14L18 17L0 8Z" transform="translate(${end} 275)" fill="${i ? "#94ffff" : "#ffe46b"}" stroke="#17373c" stroke-width="3"/>
      <g transform="translate(${end} 316)"><circle r="23" stroke="#fff6c9" stroke-width="3" fill="#0f323f"/><text y="10" font-family="Ranger" font-size="29" text-anchor="middle" fill="white">${i + 1}</text></g>
      <title>${source} hits ${foe} for ${damage}</title></g>`;
        })
        .join("")
    : "";
  const reply =
    paid && result
      ? `
    ${result.splash ? `<div class="splashBack">${splash()}<b>${result.hurt ? "−" + result.hurt + " ♥" : result.skip ? "Dodge!" : "Blocked!"}</b></div>` : ""}
    ${result.shoved ? '<div class="shoved">No splash or heal!</div>' : ""}`
      : "";
  const stage = `<div class="${paid && result?.arrows.length ? "strikePair" : ""}">${dock(run)}</div>${targets}${arrows ? `<svg aria-hidden="true" class="aimLines" viewBox="0 0 1000 600" preserveAspectRatio="none">${arrows}</svg>` : ""}
    ${reply}${result?.healed ? stream(result.healed) : ""}`;
  const runButton = action("run", "Run", "sub escape");
  if (r.example) {
    const target = f.target === "leaf" ? "Leaf bearer" : "Swimmer";
    return [
      stage,
      `<b>${r.example}/3 · ${target} · Strike + ${basic}</b>` +
        (r.example < 3 ? go("example", "Next") : "") +
        go("retry", "Try again") +
        runButton,
    ];
  }
  if (f.outcome === "lost" && !paid)
    return [
      stage,
      `<b>Stop the leaf first!</b>${(f.losses ?? 0) >= 2 ? action("example", "Show me") : ""}${go("retry", "Try again · 10 ♥")}${runButton}`,
    ];
  if (paid)
    return [
      stage,
      `<b>${f.outcome === "won" ? "Back to the pool!" : result?.healed ? "Leaf → Swimmer +" + result.healed + " ♥" : result?.shoved ? "Pebble tipped the leaf!" : result?.hurt ? "Splash −" + result.hurt + " ♥" : "Safe!"}</b>`,
    ];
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
      ? "Block 3 · Hit 1"
      : f.friend === "bat"
        ? "Skip hit · Hit 1"
        : "Hit 3";
  const canShove = f.friend === "turtle" && f.leap && f.leaf && f.enemy;
  const orders =
    cmd("strike", "Strike", "Hit 2", "glove", r.strike) +
    cmd("guard", "Guard", "Block now", "shield", false, true) +
    cmd("bite", basic, "Hit 1", f.friend, r.move === "bite") +
    (f.leap
      ? cmd("flame", special, desc, friends[f.friend][4], r.move === "flame")
      : "") +
    (canShove
      ? cmd("shove", "Shove", "Tip leaf", "runturtle", r.move === "shove")
      : "") +
    action(
      "go",
      "Go!",
      "gold",
      r.strike && r.move && !r.split ? "" : "disabled",
    ) +
    runButton;
  const split =
    f.target && f.leaf && f.enemy
      ? action(
          "split",
          r.split ? "Aim " + name + "…" : "Aim " + name + " alone",
          "splitAim",
          `aria-pressed="${!!r.split}"`,
        )
      : "";
  return [stage + split, orders];
}

function repair(run: Run, r: Reeds) {
  const { total, sealed } = pool(r);
  const parts = Array.from({ length: 4 - r.fitted }, looseRock).join("");
  const stage = `${dock(run)}<div class="poolGroup">${stoneRim(r.fitted, !!r.tilted)}
    ${animal("swimmer")}${animal("leaf")}
    <div class="countStone">${sealed ? "10 ✓" : r.tilted ? `6 + ${r.fitted} = ${total}` : "6 / 10"}</div>
  </div>`;
  let tool = go("tilt", "Tilt the rim");
  if (sealed)
    tool = go("book", r.invited ? "Swimmer’s page" : "Invite the swimmer");
  else if (r.tilted)
    tool = action("stone", parts + "Fit a stone", "gold fitStone");
  return [
    stage,
    tool +
      (sealed ? `<b>${friends[run.starter][0]} · +1 mark</b>` : "") +
      (!sealed ? action("book", pic("book") + "Swimmer") : "") +
      (r.pins ? action("strap", "Team strap") : "") +
      (r.fight?.outcome !== "won" && !sealed
        ? action("rematch", "Fight")
        : "") +
      (run.done ? action("back", "Back") : wheel()),
  ];
}

function book(run: Run, r: Reeds) {
  const { sealed } = pool(r);
  const coins = Array.from(
    { length: 5 },
    (_, i) => `<i style="--i:${i}"></i>`,
  ).join("");
  const page = `<div class="fieldPage paperPanel">
    <h2>${pic("book")} ${r.invited ? "Swimmer" : "Paddle swimmer"}</h2>
    <div class="diveView ${r.diveResult ? "diveDone" : ""}">
      ${animal("swimmer")}${r.dived && r.diveResult !== "coins" ? "" : `<div class="coinTrail">${coins}</div>`}
      ${r.diveResult === "coins" ? "<b>+25 coins</b>" : r.dived ? "<b>Empty</b>" : ""}
    </div>
    <b>Willow Creek · ${sealed ? "Dives for coins" : "Leaking pool"}</b>
    <div class="pageTools">${action("call", "Call")}
      ${!sealed ? go("pool", "Help") : !r.invited ? go("invite", "Come along") : !r.diveResult ? go("dive", "Dive") : ""}
    </div>
    <small>${r.invited ? "In your book · " : ""}${friends[run.starter][0]} stays with you.</small>
  </div>`;
  return [
    `<div class="homeView">${repair(run, r)[0]}</div>${page}`,
    action("pool", "Back") +
      (r.pins ? go("strap", "Team strap") : "") +
      (run.done ? action("back", "Lodge path") : wheel()),
  ];
}

function gear(run: Run, r: Reeds) {
  const reward = r.phase === "pins";
  const showPin = (id: Pin) => {
    const label = id === "shell" ? "Shell" : "Hook";
    const effect = id === "shell" ? "2 shields" : "−2 on a plate";
    const inside =
      pinArt(id) + `<strong>${label}</strong><small>${effect}</small>`;
    if (reward) return `<div class="earnedPin">${inside}</div>`;
    return action(
      id,
      inside,
      "earnedPin",
      `aria-pressed="${r.selected === id}"`,
    );
  };
  const presented = r.worn === r.selected;
  const strap = `<div class="teamStrap">${pic(hero(run), "medallion")}<div class="buckle ${presented ? "worn" : ""}">${pinArt(r.selected)}</div>${pic(run.starter, "medallion")}</div>`;
  const shields =
    r.selected === "shell"
      ? `First refill ${pic("shield")}${pic("shield")}`
      : `After a refill · Next plate −2`;
  const stage = `<div class="pinPanel paperPanel ${reward ? "pinPrize" : ""}">
    <h2>${reward ? "Two team pins" : "Team strap"}</h2>
    ${reward ? "" : strap}
    <div class="pinRow">${showPin("shell")}${showPin("hook")}
    ${reward ? "" : `<div class="effectPanel"><strong>${presented ? "On your team strap ✓" : "Try it on"}</strong><div>${shields}</div></div>`}</div>
  </div>`;
  return [
    stage,
    reward
      ? go("pool", pool(r).sealed ? "See the pool" : "Help at the pool") +
        action("strap", "Team strap") +
        (run.done ? "" : wheel())
      : action("pool", "Back") +
        (presented
          ? ""
          : go("wear", "Wear " + (r.selected === "shell" ? "Shell" : "Hook"))) +
        (run.done ? action("back", "Lodge path") : wheel()),
  ];
}

export function reedsScene(run: Run, r: Reeds, voice: string) {
  let stage = "",
    controls = "";
  const encounter = r.phase === "fight" || r.phase === "reply";
  switch (r.phase) {
    case "approach":
      stage = approach(run);
      break;
    case "lunge":
      stage = lunge(run, r);
      break;
    case "fight":
    case "reply":
      [stage, controls] = fight(run, r);
      break;
    case "pins":
    case "strap":
      [stage, controls] = gear(run, r);
      break;
    case "pool":
      [stage, controls] = repair(run, r);
      break;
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
  const f = encounter ? shownFight(r) : r.fight;
  const label =
    encounter && f
      ? `<b class="brookHealth">${hearts(f.hp, 10)}<span>${f.hp}/10${f.shield ? " · " + f.shield + " shield" : ""}</span></b>`
      : `<b>Willow Creek</b>`;
  const find =
    encounter && !r.pins
      ? `<div class="findPins">Win ${pinArt("shell")}${pinArt("hook")}</div>`
      : "";
  const gate = r.phase === "approach";
  const setting = gate ? (run.creek?.roof ? "roof" : "village") : "creek";
  return `<section class="reeds" style="--bg:url('${image(setting)}');--progress:0" data-stride="0" data-phase="${r.phase}">
    ${creekDefs()}
    <header>${pair(run)}${gate ? `<b>${run.creek?.roof ? "Rooftops" : "Mill Gardens"}</b>` : label}${find}</header>
    ${!gate && r.phase !== "book" && r.phase !== "strap" && r.phase !== "pins" ? pic("wheel", "creekWheel") : ""}
    <div class="brookStage">${stage}</div>
    <div class="brookControls">
    ${gate || r.example || ((r.phase === "pool" || r.phase === "book") && r.dived) || r.phase === "lunge" || r.phase === "walk" ? "" : `<div class="brookLine" role="status">${voice}<span>${lines[creekLine(r)]}</span></div>`}
    ${controls ? `<div class="brookActions">${controls}</div>` : ""}
    </div></section>`;
}

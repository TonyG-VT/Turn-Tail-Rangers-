import lines from "./lines.json";
import type { EastState } from "./east/contract";
import { eastCues, type EastCueId } from "./east/cues";
import { portrait } from "./portraits";
import { swimmerPortrait } from "./pins";
import {
  coached,
  cartQuestion,
  answer,
  hints,
  isAdd,
  objectives,
  explanation,
  two,
  summary,
  refs,
  lessons,
  signature,
  type Work,
  type RecordRow,
} from "./academy";
import { type Clash, mates, incoming, type Mate } from "./mining";
import { growthArt, growthBonus, growthName, type Growth } from "./growth";
import { type Expedition, places, jobs, stops } from "./expedition";
import { routes, type Rail, secretSide, goodSide } from "./rail";
import { preferences } from "./sound";
import grade from "./grade1.json";
export const pic = (k: string, cls = "") =>
  `<img src="${k === "swimmer" ? swimmerPortrait : portrait(k)}" draggable="false" class="${cls}" alt="">`;
export const btn = (id: string, title: string, cls = "", off = false) =>
  `<button data-x="${id}" class="${cls}" ${off ? "disabled" : ""}>${title}</button>`;
export const reader = () =>
  btn(
    "read",
    '<svg width="26" height="26" viewBox="0 0 24 24" stroke="currentColor" stroke-linecap="round" fill="none" stroke-width="2"><title>Read aloud</title><path d="M3 9h4l5-4v14l-5-4H3Z M16 9q3 3 0 6 M19 5q7 7 0 14"/></svg>',
    "circle",
  );
const bar = (left: number, max: number, color = "#e86456") =>
  `<div class="xbar"><i style="width:${Math.min(100, (left / max) * 100)}%;background:${color}"></i></div>`;
const repeat = (n: number, fn: (i: number) => string) =>
  Array.from({ length: n }, (_, i) => fn(i)).join("");
const panel = (title: string, body: string, end = "Back") =>
  `<div class="xshade"><section class="xpanel"><header><h2>${title}</h2>${btn("back", "×", "circle")}</header>${body}${end ? btn("back", end, "primary") : ""}</section></div>`;
export function notice(s: Expedition) {
  const d = s.dialog!;
  return `<div class="xnotice"><div class="xportrait">${pic(d.art)}</div><div class="xtalk"><span>${d.person}</span><p>${d.words}</p></div>${reader()}${btn("continue", d.button + " ›", "primary")}</div>`;
}
export function rails(s: Expedition) {
  const r = s.ride!,
    route = routes[r.id];
  return `<div class="xtop"><b>${route.name}</b><div class="xgems">${pic("crystal")}<strong id="gems">${r.gems}</strong></div>${btn("pause", "Ⅱ", "circle")}</div>
 <div class="xroad"><div id="xprogress"></div></div><div id="routecall"></div>
 <div class="steer left">${btn("left", "←<small>Left</small>")}${btn("right", "→<small>Right</small>")}</div>
 <div class="steer right">${btn("brake", "▼<small>Brake</small>", "brake")}${r.id >= 2 ? btn("flip", pic("glove") + "<small>Lift gate</small>", "lift") : ""}${btn("fast", "▲<small>Boost</small>")}</div>`;
}
export function updateRail(el: HTMLElement, r: Rail) {
  const side = secretSide(r),
    good = goodSide(r);
  const info = el.querySelector<HTMLElement>("#routecall");
  if (!info) return;
  const text =
    r.delay > 0
      ? r.last
      : r.bonus
        ? r.last
        : r.locked
          ? r.gate
            ? "Gate lifted!"
            : r.dir !== good && r.id >= 2 && r.dir !== side
              ? "Tap the glove!"
              : r.dir === side
                ? "Secret track!"
                : r.dir === good
                  ? "Crystal trail"
                  : "Hold on!"
          : r.dir
            ? r.dir < 0
              ? "← Left"
              : "Right →"
            : side
              ? side < 0
                ? "★ Treasure to the left"
                : "Treasure to the right ★"
              : good < 0
                ? "← Crystals on the left"
                : "Crystals on the right →";
  if (info.textContent !== text) info.textContent = text;
  el.querySelector("#gems")!.textContent = String(r.gems);
  el.querySelector<HTMLElement>("#xprogress")!.style.width =
    ((r.section + r.pos / 1400) / routes[r.id].sections.length) * 100 + "%";
}
export function battleUI(b: Clash, members: Mate[], name: string, run?: Growth) {
  const boss = b.enemy === "foreman",
    heavy = b.round % 3 === 2,
    monster = boss ? "The Foreman" : "Clatter",
    who = b.mate === "pup" ? name : growthName(b.mate, run),
    art = growthArt(b.mate, run),
    bonus = growthBonus(b.mate, run);
  const move = (label: string) =>
    bonus ? `<span>${label}<br><small>+${bonus} damage</small></span>` : label;
  const target = (key: "main" | "left" | "right", label: string) =>
    b[key]
      ? btn(
          "aim:" + key,
          label + " · " + b[key],
          b.target === key ? "primary" : "",
        )
      : "";
  return `<div class="xcombat">
 <div class="xhigh"><div>${pic(art)}<div>${who} & you　♥ ${b.hp}/${b.max} ${b.shield ? " ◈ " + b.shield : ""}${bar(b.hp, b.max)}</div></div><div>${pic(b.enemy)}<div>${monster}　♥ ${b.main} ${b.armor ? " ◈ " + b.armor : ""}${bar(b.main, boss ? 36 : 24)}</div></div></div>
 <div class="intentX ${heavy ? "heavyX" : ""}">${b.mirror && heavy ? "Tap Guard to reflect the charge!" : (heavy ? "Charge" : "Next hit") + " • " + incoming(b) + " damage"} ${reader()}</div>
 ${boss ? `<div class="xaim">${target("left", "Left arm")}${target("main", "Foreman")}${target("right", "Right arm")}</div>` : ""}
 <footer><div class="xlog">${b.log}</div>
 <div class="xbattle"><div id="actionhint">${!b.hero ? "Choose your move. Guard blocks right away." : b.pet == null ? "Choose a move for " + who + "." : "Tap Go to use both moves."}</div><div class="xrow">${btn("hero:hit", pic("glove") + "Strike", b.hero === "hit" ? "primary" : "")}${btn("hero:guard", pic("shield") + "Guard")}${btn("hero:mirror", pic("mirror") + (b.mirror ? "Ready" : "Mirror"), b.hero === "mirror" ? "primary" : "", b.mirror)}${btn("hero:snack", pic("berry") + "Heal", b.hero === "snack" ? "primary" : "", !b.snack || b.hp === b.max)}
 ${!b.spent ? btn("charge", pic("cart") + "Load cart", "primary") : b.charge ? btn("hero:ram", pic("cart") + "Send cart", b.hero === "ram" ? "primary" : "") : ""}</div>
 <div class="xrow">${btn("switch", pic(art) + "Switch", "", members.length < 2)}${btn("pet:basic", move("Team hit"), b.pet === false ? "primary" : "")}${btn("pet:power", move(mates[b.mate][1]), b.pet ? "primary" : "", b.specials.includes(b.mate))}
 ${btn("go", "Go!", "primary", !b.hero || b.pet == null)}</div></div></footer></div>`;
}
type Piece = "crystal" | "stone" | "berry" | "block" | "spark";

function piece(kind: Piece, dim = false) {
  const cls = `gem ${kind}${dim ? " dim" : ""}`;
  if (kind === "block") return `<i class="${cls}"></i>`;
  if (kind === "spark")
    return `<svg class="${cls}" viewBox="0 0 40 40" aria-hidden="true">
      <path d="M20 2 Q23 16 37 20 Q23 24 20 38 Q17 24 3 20 Q17 16 20 2Z" fill="currentColor" stroke-width="3" stroke-linejoin="round"/>
      <path d="M20 11 L23 19 L29 20 L22 22 L20 29 L18 22 L11 20 L18 18Z" fill="#fffce1" stroke="none"/>
    </svg>`;
  return pic(kind === "stone" ? "token16" : kind, cls);
}

function ten(n: number, extra = 0, kind?: Piece) {
  return `<div class="xframe">${repeat(10, (i) => {
    const filled = i < n ? "sun" : i < n + extra ? "sky" : "";
    return `<i class="${filled}">${filled && kind ? piece(kind) : ""}</i>`;
  })}</div>`;
}

const cart = () => pic("cart") + "<b>10</b>";

// A saved draft includes its old label. Use today's words for both the heading and Read.
function prompt(w: Work) {
  const { q } = w;
  if (q.form === "read") return cartQuestion(q.a, q.what);
  if (w.swap && q.form === "bond")
    return `Split ${q.a} so you can make ten with ${q.b}. How many are there altogether?`;
  return q.label;
}

export function message(w: Work) {
  if (w.done || w.guided) return explanation(w.q, w.swap);
  if (w.hints >= 2) return coached(w);
  if (w.errors.length) {
    const error = w.errors.at(-1)!;
    return hints[
      error === "Extra cart" && w.q.what === "stones"
        ? "Extra stone cart"
        : error
    ];
  }
  if (w.hints)
    return isAdd(w.q)
      ? hints.Split
      : w.q.lesson === 0
        ? hints[w.q.form === "part" ? "Remaining" : "Missing part"]
        : w.q.form === "exchange"
          ? hints.Exchange
          : w.q.form === "rods"
            ? hints.Rods
            : hints.Groups;
  return prompt(w);
}
// Preserve which berries the child tapped. The stepper gives away another
// berry from the right, or puts the last one back. Older saves can disagree.
function syncBerries(w: Work) {
  if (w.q.form !== "part") return;
  w.counts[0] = Math.min(w.q.a, w.counts[0]);
  const given = w.q.a - w.counts[0];
  w.touched = w.touched.slice(0, given);
  for (let i = w.q.a - 1; w.touched.length < given && i >= 0; i--)
    if (!w.touched.includes(i)) w.touched.push(i);
}

export function school(s: Expedition) {
  syncBerries(s.work!);
  const w = s.work!,
    q = w.q,
    [x, y, z] = w.counts,
    f = q.form,
    t = Math.floor(q.a / 10),
    u = q.a % 10,
    support = w.hints > 0 || w.guided,
    plus = isAdd(q);
  const field = (i: number, cap: string, locked = w.done) =>
    `<div class="wheel"><small>${cap}</small><div>${btn("minus:" + i, "−", "step", w.counts[i] === 0 || locked)}<b>${w.counts[i]}</b>${btn("plus:" + i, "+", "step", locked || (f === "part" && x >= q.a))}</div></div>`;
  const input = (i: number, title: string) =>
    `<div class="wheel"><small>${title}</small>${btn("select:" + i, String(w.counts[i] || "?"), w.selected === i ? "selected num" : "num")}</div>`;
  const kind =
    f === "rods" ? "block" : q.what === "stones" ? "stone" : "crystal";
  const loose = (n: number) =>
    `<div class="outside">${repeat(n, (i) =>
      btn("touch:" + i, piece(kind, w.touched.includes(i)), "unit"),
    )}</div>`;
  let view = "",
    packing = "",
    controls = "",
    keypad = false,
    instruction = "";
  if (plus) {
    const a = w.swap ? q.b : q.a,
      b = w.swap ? q.a : q.b;
    view = `<div class="eqX">${q.a} + ${q.b} = ${w.done ? z : "?"}</div>`;
    const split = f !== "sum" && !w.done;
    if (split)
      view = `<div class="xrow split-head">${view}${btn("swap", "Switch groups ⇄")}</div>`;
    if (f === "sum" || support || w.done) {
      view += `<div class="addrow">${btn("undo", ten(a, x, "spark"), "board", w.done || !x)}${split ? "" : btn("swap", "⇄", "circle", w.done)}<div>${repeat(b, (i) => btn("move:" + i, piece("spark", i < x), "unit", i < x || w.done))}</div></div>`;
      if (a + x === 10 && b - x === y)
        view += `<strong>${q.a} + ${q.b} = 10 + ${y}</strong>`;
      else
        instruction =
          "Tap a blue spark to move it. Tap the tray to put it back.";
    } else {
      view += `<p>${x + y === b && a + x === 10 ? `${a} + ${x} + ${y} = 10 + ${y}` : `How many of the ${b} go with ${a} to make ten?`}</p>`;
    }
    // Guided splits use sparks instead of steppers. Keep their readouts in
    // place so switching to help doesn't move Total or the keypad.
    if (split)
      controls =
        field(0, "Move from " + b, support) + field(1, "Left over", support);
    controls += input(2, "Total");
    keypad = true;
  } else if (q.lesson === 0) {
    if (f === "part") {
      view = `<div class="outside">${repeat(q.a, (i) => btn("touch:" + i, pic("berry", w.touched.includes(i) ? "dim" : ""), "unit", w.done))}</div>`;
      instruction = "Tap the berries you want to give away.";
    } else if (f === "frame" || support || w.done) {
      view = btn("plus:0", ten(q.a, x), "board", w.done || x + q.a >= 10);
      instruction = "Tap the tray to fill a spot.";
    } else view = `<div class="eqX">${q.a} + ? = 10</div>`;
    controls = field(0, f === "part" ? "Berries left" : "How many more?");
  } else if (two(q)) {
    const open = f === "exchange",
      total = x * 10 + y;
    view = `<div class="eqX">${q.a} ${q.what}　·　${x * 10} + ${y} = ${total}</div>`;
    if (f !== "digits" || support || w.done) {
      view += `<div class="loadX">${repeat(x, (i) => btn("unseal", cart(), "tinycart", w.done))}${loose(y)}</div>`;
      instruction = open
        ? "Tap one cart to open it."
        : f === "build"
          ? `Pack ten at a time, then add the loose ${q.what}.`
          : "Each full cart holds ten.";
    }
    if (!w.done && f === "build")
      packing = `<div class="xbin">${btn("pack", "Pack 10", "", total + 10 > q.a)}${btn("one", "Add 1", "", total >= q.a)}${btn("reset", "Start over")}</div>`;
    controls =
      f === "exchange"
        ? `<strong>${x} full · ${y} loose</strong>` +
          (!w.done ? btn("repack", "Start over") : "")
        : field(0, f === "digits" ? "Tens" : "Full carts") +
          field(1, f === "digits" ? "Ones" : "Loose ones");
  } else {
    if (f === "tens" && !support)
      view = `<div class="eqX">${q.a} crystals</div>`;
    else
      view = `<div class="loadX">${repeat(t, (i) => btn("inspect:" + i, f === "rods" ? `<span class="rod">${repeat(10, () => "<i></i>")}</span>` : cart(), "tinycart " + (w.touched.includes(50 + i) ? "counted" : ""), w.done))}${loose(u)}</div>`;
    controls = input(0, f === "tens" ? "Full carts" : "Total");
    keypad = true;
  }
  const text = message(w),
    danger = w.source === "combat";
  const [m, r, total] = answer(q, w.swap);
  const solved = isAdd(q)
    ? `${q.a} + ${q.b} = ${w.swap ? q.b : q.a} + ${m} + ${r} = 10 + ${r} = ${total}`
    : q.form === "part"
      ? `${q.a} − ${q.b} = ${m}`
      : q.lesson === 0
        ? `${q.a} + ${m} = 10`
        : q.form === "exchange"
          ? `${q.a} = ${m * 10} + ${r}`
          : `${q.a} = ${t * 10} + ${u}`;
  function coachingPicture() {
    if (plus) return ten(w.swap ? q.b : q.a, m, "spark");
    if (f === "part") return repeat(q.a, (i) => piece("berry", i < q.b));
    if (q.lesson === 0) return ten(q.a, m);
    if (f === "rods")
      return (
        repeat(
          t,
          (i) =>
            `<i style="--order:${i}" class="bundle">${repeat(10, () => "<i></i>")}</i>`,
        ) + repeat(u, () => '<i class="single"></i>')
      );
    const opened = f === "exchange" && w.guided;
    return (
      repeat(opened ? m : t, () => `<div class="coach-cart">${cart()}</div>`) +
      repeat(opened ? r : u, () => piece(kind))
    );
  }
  const model = w.done
    ? `<div class="xproof">${solved}</div>`
    : w.hints >= 2
      ? `<div class="xcoach">${coachingPicture()}</div>`
      : "";
  if (f === "digits" && !support && !w.done)
    view = `<div class="eqX">${q.a}</div>`;
  if (w.done && isAdd(q)) view = view.replace(/<strong>.*?<\/strong>/, "");

  // Opening a cart should not re-centre the loose crystals under a finger.
  const inspected = w.touched.some((n) => n >= 50) && !w.done;
  const feedback =
    w.errors.length || support || w.done
      ? `${pic(w.done ? "badge" : s.pet)}${w.done ? "" : model}<span>${text}</span>`
      : inspected
        ? "<strong>10</strong>"
        : "";
  const note = feedback
    ? `<div class="therule" aria-live="polite">${inspected ? ten(10, 0, kind) : ""}${feedback}</div>`
    : "";
  const lesson = w.source === "delivery" && q.lesson === 1
    ? "Nell’s bakery · " + objectives[q.lesson] : objectives[q.lesson];
  return `<div class="xshade"><section class="xpanel study ${danger && w.errors.length ? "bump" : ""}"><header><span class="kicker">${danger ? "Charging • " + s.clash!.hp + " hearts • A miss costs 3" : w.source === "ready" ? "Getting ready" : lesson}</span>${reader()}${!danger ? btn("away", "Take a break", "smallbtn") : ""}</header>
 <h2>${prompt(w)}</h2>${w.done ? model : ""}
 <div class="studybody"><div class="mathscene"><div class="study-model" data-form="${f}">${view}${instruction && !w.done ? `<small>${instruction}</small>` : ""}</div>${packing}<div class="xrow">${controls}</div></div>
 ${keypad && !w.done ? `<div class="numX">${repeat(9, (i) => btn("digit:" + (i + 1), String(i + 1)))}${btn("clear", "⌫")}${btn("digit:0", "0")}${btn("check", "✓", "primary")}</div>` : ""}</div>
 ${note}
 <div class="xrow">${w.done ? btn("collect", danger ? "Use the cargo ›" : "Continue ›", "primary") : (w.hints >= 2 ? "" : btn("hint", w.hints ? "Show me" : "Help")) + (w.hints >= 2 ? btn("guide", "Do it together") : "") + btn("check", danger ? "Use power" : "Check", "primary")}</div></section></div>`;
}
export function handleWork(w: Work, id: string, i: number) {
  if (w.done) return;
  const q = w.q,
    c = w.counts,
    f = q.form;
  const move = (n: number) => {
    c[0] = Math.max(0, Math.min(10 - (w.swap ? q.b : q.a), n));
    c[1] = (w.swap ? q.a : q.b) - c[0];
  };
  if (id === "plus" || id === "minus") {
    if (q.form === "exchange") return;

    const max = isAdd(q)
      ? i === 0
        ? 10 - (w.swap ? q.b : q.a)
        : 9
      : q.form === "frame"
        ? 10 - q.a
        : two(q) && i === 0
          ? 9
          : 19;
    c[i] = Math.min(max, Math.max(0, c[i] + (id === "plus" ? 1 : -1)));
  } else if (id === "pack") c[0]++;
  else if (id === "one") c[1]++;
  else if (id === "unseal" && c[0] && c[1] < 10) {
    c[0]--;
    c[1] += 10;
  } else if (id === "repack") {
    c[0] = Math.floor(q.a / 10);
    c[1] = q.a % 10;
  } else if (id === "reset") w.counts = [0, 0, 0];
  else if (id === "digit" && (isAdd(q) || (!two(q) && q.lesson !== 0))) {
    let v = c[w.selected] * 10 + i;
    c[w.selected] = v > 99 ? i : v;
  } else if (id === "clear") c[w.selected] = Math.floor(c[w.selected] / 10);
  else if (id === "touch" || id === "inspect") {
    const n = i + (id === "inspect" ? 50 : 0);
    w.touched = w.touched.includes(n)
      ? w.touched.filter((x) => x !== n)
      : [...w.touched, n];
    if (f === "part") c[0] = q.a - w.touched.length;
  } else if (id === "swap") {
    w.swap = !w.swap;
    move(0);
  } else if (id === "move") move(c[0] + 1);
  else if (id === "undo") move(c[0] - 1);
  else if (id === "select") w.selected = i;
  else if (id === "hint") {
    w.hints = Math.min(3, w.hints + 1);
    if (isAdd(q) && c[0] + c[1] !== (w.swap ? q.a : q.b)) move(0);
  } else if (id === "guide") {
    const a = answer(q, w.swap);
    w.guided = true;
    w.counts = [a[0], a[1] || 0, a[2] || 0];
  } else return;
  syncBerries(w);
  w.steps.push(id + (Number.isFinite(i) ? ":" + i : ""));
  return true;
}
export { panel, bar };

export function eastCueBar(s: EastState) {
  const id = s.cue?.id ?? "";
  const press = (act: string, label: string) =>
    btn("east:" + s.lastActionId + ":" + act, label, "primary");
  const last = !s.lines?.length && s.after === "begin";
  const button =
    last && s.stop === 25
      ? btn("feather", "Follow Whistle", "primary")
      : press("next", last && s.stop === 24 ? "Take the pass" : "Next");
  const entry = Object.hasOwn(eastCues, id) ? eastCues[id as EastCueId] : undefined;
  if (!entry) {
    return {
      id,
      words: "",
      html: `<div class="eastSilent">${button}</div>`,
    };
  }
  const speaker = entry.speaker;
  const worriedOtto =
    id === "row33.1" || id === "row33.2" || id === "row34.1" || id === "row34.2";
  const worriedTess =
    id === "row34.3" ||
    id === "row34.4" ||
    id === "row34.4b" ||
    id === "row37.3" ||
    id === "row37.4";
  const art = worriedOtto
    ? "east/otto-worried"
    : worriedTess
      ? "east/tess-worried"
      : id === "row49.5" || id === "row49.5b"
        ? "medal"
        : speaker === "Narrator"
          ? "glove"
          : speaker.toLowerCase();
  const note =
    id === "row66.2"
      ? "+" +
        (s.receipts?.[s.stop === 16 && s.map === "yard" ? "buy3" : "buy2"] ?? 0) +
        " ●　" +
        s.purse.coins +
        " ●"
      : "";
  // The storyteller has no face and no name on screen, the same as in chapter one.
  const face = art === "glove" ? "" : `<div class="xportrait">${pic(art)}</div>`;
  const name = speaker === "Narrator" ? "" : `<span>${speaker}</span>`;
  const html = `<div class="xnotice eastNotice">${face}<div class="xtalk">${name}<p>${entry.caption}</p>${note ? `<b>${note}</b>` : ""}</div>${reader()}${button}</div>`;
  return { id, words: entry.caption, html };
}

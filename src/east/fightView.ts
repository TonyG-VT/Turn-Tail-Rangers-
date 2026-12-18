import "@fontsource/fredoka/latin-600.css";
import "./fight.css";
import { friendMoves, mates, preview, type MineFight, type FightEvent } from "../mining";
import { image } from "../sound";
import { swimmerPortrait } from "../pins";
import type { FightMove } from "./contract";

type Actions = {
  move: (choice: FightMove) => void;
  load: (cost: number) => void;
  leave: () => void;
  care?: () => void;
  cue?: (id: string) => void;
  portrait?: (id: string) => string;
  ranger?: string;
  pupName?: string;
};
const labels: Record<string, string> = {
  clatter: "Clatter", foreman: "Foreman", wild: "The crawler",
  left: "Left arm", right: "Right arm", main: "the metal part inside", plate: "Plate",
  strike: "Strike", cart: "Cart", lift: "Lift rail", basic: "Hit", pinch: "Pinch",
  pounce: "Pounce", flame: "Flame Leap", shield: "Shell Guard", dodge: "Dodge",
  hold: "Hold arm", shove: "Shove", heal: "Heal",
};
const heart = '<span class="ef-heart">♥</span>';
const picture = (id: string) =>
  '<img alt="" draggable="false" src="' + (id === "swimmer" ? swimmerPortrait : image(id)) + '">';
const button = (id: string, label: string, style = "") =>
  `<button type="button" data-act="${id}" class="${style}">${label}</button>`;
const die = (face: number) =>
  `<div role="img" aria-label="Die · ${face}" class="ef-die">${Array.from({length: 9}, (_,i) =>
    '<i class="' + (["", "4", "08", "048", "0268", "02468", "023568"][face].includes(String(i)) ? "pip" : "") + '"></i>'
  ).join("")}</div>`;

function meter(title: string, hp: number, max: number, extra: string) {
  return `<div class="ef-meter"><div><b>${title}</b> <strong>${heart} ${hp}</strong></div>
    <div class="ef-track"><i style="width:${100 * hp / max}%"></i></div>
    <small>${extra}</small></div>`;
}

// The caller owns the snapshot and stamps the callbacks for this render.
// Selection and forecast live here. A click never applies damage to the save.
export function fightView(root: HTMLElement, f: MineFight, actions: Actions) {
  const nameOf = (id: string) =>
    id === "pup" && actions.pupName
      ? actions.pupName
      : (mates[id as keyof typeof mates]?.[0] ?? "The swimmer");
  const p = f.parts, d = f.detail, id = f.encounter;
  const boss = id === "foreman", wild = id === "wild", live = f.outcome === "playing";
  const incoming = f.signal ? (f.signal === "rush" ? 5 : 6) : p.left && !d.leftSpent ? 4 : 2;
  const canLoad = !wild && !d.recovering && !d.launched && !f.charge;
  const ally = d.active, talents = friendMoves(f);
  const face = actions.portrait?.(ally) ??
    (ally === "swimmer" ? "swimmer" : (f.grown.includes(ally) ? "longway/" : "") + ally);
  const rangerArt = actions.ranger ?? "h4";
  const opponent = wild ? "east/crawler" : boss ? "east/body" : id;
  const bg = boss ? "forge" : wild ? "mine" : "yard";
  const arms = ["left", "right"].filter(part => p[part]);
  const targets = [...arms, "main"];
  const chooseArm = boss && arms.length === 2 && f.charge;
  const targetName = (key: string) => key === "main" && !boss ? labels[id] : labels[key];
  const lost = f.outcome === "lost";
  const hideEnemyMeter = wild && !live && !lost;
  const forecast = d.events.find(e => e.kind === "hit");
  const waiting = f.pair.find(a => a !== ally)!;
  const field = document.createElement("section");
  field.className = "ef " + id;
  field.style.backgroundImage = `url("${image(bg)}")`;
  field.dataset.phase = f.signal ?? f.outcome;
  if (d.beltDone || f.signal === "guard") field.classList.add("back");
  const coreVisible = boss && f.exposed.includes("main");
  const armRole = (side: string) => side === "left" ? "This one hits you." : "This one fixes his armor.";
  field.innerHTML = `
    <header>
      ${meter("Your team", f.hp, f.max, [
        d.shellReady && "Shell · 2", d.shield && ("Shield · " + d.shield),
        forecast?.saved && ("Shell saved " + forecast.saved),
      ].filter(Boolean).join("  "))}
      <div class="ef-intent" role="status"></div>
      ${hideEnemyMeter ? '<div class="ef-meter-gap"></div>' : meter(labels[id], p.main, boss ? 36 : wild ? 6 : 24,
        p.plate ? "Plate · " + p.plate : coreVisible ? "Metal part open" : "")}
    </header>
    <div class="ef-field">
      <div class="ef-rail">${boss ? picture("east/belt") : "<div></div>"}</div>
      ${wild ? `<div class="ef-loose-rail${f.outcome === "repaired" ? " flat" : ""}">${picture("east/rail")}</div>` : ""}
      <div class="ef-ranger">${picture(rangerArt)}</div>
      <div class="ef-friend">${picture(face)}</div>
      <div class="ef-foe ${!live && !lost ? "gone" : ""}">
        ${boss ? `<div class="ef-boss-rig">
          ${picture(opponent)}
          ${coreVisible ? `<div class="ef-core">${picture(p.plate ? "east/plate" : "east/core")}</div>` : ""}
          ${["left", "right"].map(side => `<div class="ef-arm ${side} ${p[side] ? "" : "off"}">
            ${p[side] ? picture(side === "left" ? "east/fist" : "east/wrench") : '<span class="ef-stopped">Stopped</span>'}
          </div>`).join("")}
        </div>
        <div class="ef-arm-bar">
          ${["left", "right"].map(side => p[side]
            ? button("aim-" + side, labels[side] + "<small>" + armRole(side) + "</small><em>" + heart + " " + p[side] + "</em>", "ef-arm-btn " + side)
            : "").join("")}
        </div>` : `
        ${picture(opponent)}
        ${p.plate ? `<div class="ef-plate">${picture("east/plate")}</div>` : ""}`}
      </div>
      <div class="ef-cart ${f.charge || f.signal === "guard" || f.signal === "reverse" || f.outcome === "repaired" ? "" : "parked"}${f.outcome === "repaired" ? " hold-rail" : ""}">${picture("cart")}${f.charge || f.outcome === "repaired" ? `<span class="ef-load-gem">${picture("crystal")}</span>` : ""}</div>
      <div class="ef-block">${picture("shield")}</div>
      <div class="ef-fx" aria-live="polite">${f.die ? die(f.die) : ""}</div>
    </div>
    <div class="ef-controls"></div>`;
  root.replaceChildren(field);
  const controls = field.querySelector<HTMLElement>(".ef-controls")!;
  const intentBox = field.querySelector<HTMLElement>(".ef-intent")!;
  let hero = f.charge ? "cart" : "strike";
  let aim = d.aim && arms.includes(d.aim) ? d.aim : chooseArm ? "" : "main";
  let talent = talents.includes("pinch") && id === "clatter" ? "pinch" : "basic";
  let friendAim = d.friendAim && arms.includes(d.friendAim) ? d.friendAim : "main";
  const strips = () => ["pinch", "pounce"].includes(talent);
  const choice = (): FightMove => ({
    move: hero, target: aim, friend: ally, friendMove: talent,
    friendTarget: strips() ? "plate" : friendAim,
  });
  const heartWord = (n: number) => n === 1 ? "heart" : "hearts";
  const foeSubj = wild ? "It" : "He";
  const foeObj = wild ? "it" : "him";
  const targetPhrase = (k: string) =>
    k === "left" ? "his left arm" : k === "right" ? "his right arm" : foeObj;
  function show() {
    const common = [
      button(d.switched ? "undo" : "switch", d.switched ? "Undo" : "Switch · " + nameOf(waiting)),
      d.snack && f.hp < f.max && button("snack", "Snack +" + Math.min(f.max - f.hp, f.gear.berry ? 4 : 3)),
      (f.signal || (d.bounces && !f.exposed.includes("main"))) && button("help", "Help"),
    ].filter(Boolean).join("");
    field.querySelectorAll<HTMLButtonElement>(".ef-arm-btn").forEach(el => {
      el.disabled = !live || !!f.signal;
      el.classList.toggle("chosen", el.dataset.act === "aim-" + aim);
    });
    if (!live || f.die) {
      intentBox.innerHTML = !live
        ? (lost ? "Try again" : f.outcome === "won" ? "You win!" : "Safe")
        : `<span>${f.die}. Roll 4 or more to get away.</span>`;
      controls.innerHTML = '<div class="ef-row">' + (!live ?
        (lost ? button("retry", "Try again", "gold") : "") +
        button("leave", lost ? "Go back" : boss ? "Controls" : "Next", "green") :
        button("continue", "Keep going", "green")) + "</div>";
      return;
    }
    if (f.signal) {
      if (f.signal === "reverse") {
        intentBox.innerHTML = "<span>Tap Turn belt.</span>";
        controls.innerHTML = `<div class="ef-row">${common}</div>
          <div class="ef-row">${button("reverse", "↶ Turn belt", "gold")}</div>`;
      } else if (f.signal === "guard") {
        intentBox.innerHTML = "<span>Guard. The cart hits him, not you.</span>";
        controls.innerHTML = `<div class="ef-row">${common}</div>
          <div class="ef-row">${button("guard", "Guard", "gold")}</div>`;
      } else {
        intentBox.innerHTML = "<span>Guard, and he can’t hurt you.</span>";
        controls.innerHTML = `<div class="ef-row">${common}</div>
          <div class="ef-row">${button("strike", "Strike · lose " + f.cost + " " + heartWord(f.cost))}
          ${button("guard", "Guard", "gold")}</div>`;
      }
      return;
    }
    const look = aim ? preview(f, choice()) : undefined;
    const events = look?.detail.forecast ?? [];
    const hint = f.cues.find(c => ["row69.2", "row69.3", "row69.5"].includes(c));
    const friendHit = events.find(e => e.kind === "friend");
    const bonus = friendHit && talent !== "basic" && friendHit.target === "main" ?
      (ally === "turtle" && boss ? "Earth +2." : ally === "swimmer" && id === "clatter" ? "Water +2." : "") : "";
    const noteLines: string[] = [];
    const bounce = events.find(e => e.kind === "bounce");
    const stuck = !!hint && (!look || (boss ? !arms.includes(aim) : !!bounce));
    // While the child is stuck, only the button that gets past the armor glows.
    const way = !stuck ? "" : boss ? "target" : hint === "row69.3" ? "hero" : ally === "claw" ? "talent" : "switch";
    const glow = (id: string, style = "") => way === id ? (style + " gold").trim() : style;
    if (stuck) {
      noteLines.push(boss ? "Pick an arm." : hint === "row69.2" ? "Pinch the plate." : "Lift the rail.");
    } else if (!look) {
      noteLines.push("Pick an arm.");
    } else {
      if (bonus) noteLines.push(bonus);
      const stripTotal = events.filter(e => e.kind === "strip").reduce((s, e) => s + (e.amount ?? 0), 0);
      const cartHit = events.find(e => e.kind === "cart");
      const dmgByTarget = new Map<string, number>();
      for (const e of events) {
        if (e.kind === "strike" || e.kind === "friend") {
          const k = e.target ?? "main";
          dmgByTarget.set(k, (dmgByTarget.get(k) ?? 0) + (e.amount ?? 0));
        }
      }
      if (stripTotal > 0) {
        if (p.plate && stripTotal >= p.plate) noteLines.push("You’ll break his plate.");
        else noteLines.push("You’ll knock " + stripTotal + " " + heartWord(stripTotal) + " off his plate.");
      }
      if (cartHit) {
        noteLines.push("Your cart will knock " + cartHit.amount + " " + heartWord(cartHit.amount!) + " off " + targetPhrase(cartHit.target ?? "main") + ".");
      }
      if (bounce) {
        const whose = bounce.target === "friend" ? nameOf(ally) + "’s hit" : bounce.target === "cart" ? "Your cart" : "Your hit";
        noteLines.push(whose + " will bounce off his " + (boss ? "armor." : "plate."));
      }
      for (const [tKey, amt] of dmgByTarget.entries()) {
        noteLines.push("You’ll knock " + amt + " " + heartWord(amt) + " off " + targetPhrase(tKey) + ".");
      }
      for (const e of events) {
        if (e.kind === "heal") noteLines.push("You’ll get " + e.amount + " " + heartWord(e.amount!) + " back.");
        if (e.kind === "shield") noteLines.push("You’ll block " + e.amount + " " + heartWord(e.amount!) + ".");
        if (e.kind === "hold") noteLines.push("Copperclaw will hold his repair arm.");
      }
      if (look.outcome === "won") noteLines.push("You’d win!");
      else if (look.outcome === "lost") noteLines.push("You’d run out of hearts.");
      else if (events.some(e => e.kind === "dodge")) noteLines.push("You’ll dodge the hit.");
      else if (events.some(e => e.kind === "block")) noteLines.push("You’ll block the hit.");
      if (events.some(e => e.kind === "repair")) noteLines.push("He’ll put his plate back on.");
      if (wild) noteLines.push("Roll 4 or more to get away.");
    }
    if (look) {
      intentBox.innerHTML = look.cost > 0
        ? `<span>${foeSubj}’ll hit you for ${look.cost} ${heartWord(look.cost)}.</span>`
        : `<span>${foeSubj} can’t hurt you this turn.</span>`;
    } else {
      intentBox.innerHTML = f.cost > 0
        ? `<span>${foeSubj}’ll hit you for ${f.cost} ${heartWord(f.cost)}.</span>`
        : `<span>${foeSubj} can’t hurt you this turn.</span>`;
    }
    const target = (side: string, key: string) => !boss || !arms.length ? "" :
      button(side, "→ " + (key ? (key === "main" ? "Metal part" : targetName(key)) : "Pick arm"), glow(side, "aim"));
    const heroFixed = !f.charge && !(id === "clatter" && p.plate);
    const talentFixed = talents.length < 2;
    controls.innerHTML = `
      <div class="ef-row tools">${common}
        ${canLoad ? button("load", "Load cart", way ? "" : "gold") : ""}
        ${wild && actions.care ? button("care", "Help it") : ""}
        ${wild ? button("run", "Run", "gold") : ""}
        ${button("guard", "Guard")}
      </div>
      <div class="ef-note" role="status">${noteLines.join("\n")}</div>
      <div class="ef-row moves">
        <div>${button("hero", labels[hero] + (heroFixed ? "" : " ↻"), glow("hero", heroFixed ? "fixed" : ""))}
          ${target("target", aim)}</div>
        <div>${button("talent", labels[talent] + (talentFixed ? "" : " ↻"), glow("talent", talentFixed ? "fixed" : ""))}
          ${target("friendTarget", strips() ? "plate" : friendAim)}</div>
        ${aim ? button("go", "Go!", "green") : ""}
      </div>`;
    if (way === "switch") controls.querySelector('[data-act="switch"]')?.classList.add("gold");
    if (strips()) {
      const ft = controls.querySelector<HTMLButtonElement>('[data-act="friendTarget"]');
      if (ft) ft.disabled = true;
    }
  }
  function cycle(list: string[], current: string) {
    return list[(list.indexOf(current) + 1) % list.length];
  }
  field.onclick = e => {
    const act = (e.target as Element).closest("button")?.dataset.act;
    if (!act || field.inert) return;
    if (act === "care") {
      actions.cue?.("row62.6");
      return actions.care?.();
    }
    if (act === "load") {
      if (d.misses) actions.cue?.("row71.1b");
      else if (boss) actions.cue?.("row47.4");
      return actions.load(f.cost);
    }
    if (act === "leave") return actions.leave();
    if (act.startsWith("aim-")) aim = act.slice(4);
    else if (act === "target") aim = cycle(targets, aim);
    else if (act === "friendTarget") friendAim = cycle(targets, friendAim);
    else if (act === "talent") talent = cycle(talents, talent);
    else if (act === "hero") hero = cycle([
      "strike", ...(f.charge ? ["cart"] : []), ...(id === "clatter" && p.plate ? ["lift"] : []),
    ], hero);
    else return actions.move(act === "go" ? choice() : {move: act});
    show();
    field.querySelector<HTMLButtonElement>('[data-act="' + act + '"]')?.focus({preventScroll:true});
  };
  show();
}

// Play only a committed turn, over the previous pose. The caller closes any
// board first and paints the new snapshot after this resolves. No clock drives
// the rules, so a resume can go directly to fightView(saved).
export async function playFight(
  root: HTMLElement,
  next: MineFight,
  onEvent?: (e: FightEvent, next: MineFight) => void,
) {
  const stage = root.querySelector<HTMLElement>(".ef");
  if (!stage) return;
  const scene = stage;
  scene.inert = true;
  const get = (name: string) => scene.querySelector<HTMLElement>(".ef-" + name)!;
  const small = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fx = get("fx"), cart = get("cart"), foe = get("foe"), friend = get("friend");
  const wait = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));
  const move = async (actor: HTMLElement, frames: Keyframe[], duration: number, stay = false) => {
    if (small) return wait(duration / 2);
    await actor.animate(frames, { duration, fill: stay ? "forwards" : "none", easing: "ease-in-out" }).finished;
  };
  function call(text: string) {
    fx.textContent = text;
  }
  // Each hit takes its hearts off the bar as it lands, so the number that pops up, the
  // bar and the line the child read before tapping Go always agree.
  const bars = [...scene.querySelectorAll<HTMLElement>(".ef-meter")];
  const most = [next.max, next.encounter === "foreman" ? 36 : next.encounter === "wild" ? 6 : 24];
  const left = bars.map(bar => Number(bar.querySelector("strong")?.lastChild?.textContent));
  function tally(e: FightEvent) {
    const side = e.kind === "hit" || e.kind === "heal" ? 0 : 1;
    const by = (e.amount ?? 0) * (e.kind === "heal" ? 1 : -1);
    if (["cart", "strike", "friend", "counter"].includes(e.kind) && e.target !== "main") {
      const arm = scene.querySelector<HTMLElement>(`.ef-arm-btn.${e.target} em`)?.lastChild;
      if (arm) arm.textContent = " " + Math.max(0, Number(arm.textContent) + by);
      return;
    }
    if (!["hit", "heal", "cart", "strike", "friend", "counter"].includes(e.kind) || !bars[side]) return;
    left[side] = Math.min(most[side], Math.max(0, left[side] + by));
    const count = bars[side].querySelector("strong")?.lastChild;
    if (count) count.textContent = " " + left[side];
    bars[side].querySelector<HTMLElement>(".ef-track i")!.style.width = 100 * left[side] / most[side] + "%";
  }
  const landed = (e: FightEvent) => {
    onEvent?.(e, next);
    tally(e);
  };
  const center = (actor: HTMLElement) => {
    const box = actor.getBoundingClientRect();
    return box.x + box.width / 2;
  };
  const across = (actor: HTMLElement, target: HTMLElement, fraction = .8) =>
    "translateX(" + ((center(target) - center(actor)) * fraction) + "px)";
  // Keep both silhouettes readable. Only the loaded cart and the rush
  // cross the rail. Regular attacks send a small spark to the chosen part.
  async function jab(actor: HTMLElement, target: HTMLElement, text: string, onContact?: () => void) {
    const rush = actor === foe && scene.dataset.phase === "rush";
    const drive = actor === cart || rush;
    const forward = center(target) > center(actor);
    const pose = drive ? across(actor, target, rush ? .55 : .87) :
      "translateX(" + (forward ? 7 : -7) + "%)";
    const travel = drive ? 510 : 330;
    const spark = document.createElement("i");
    if (!drive && !small) {
      const field = get("field"), bounds = field.getBoundingClientRect();
      const start = actor.getBoundingClientRect(), end = target.getBoundingClientRect();
      spark.className = "ef-spark" + (forward ? "" : " incoming");
      const x = start.x + start.width * (forward ? .8 : .2);
      const y = start.y + start.height * .58;
      spark.style.left = x - bounds.x + "px";
      spark.style.top = y - bounds.y + "px";
      field.append(spark);
      const dx = end.x + end.width * (forward ? .27 : .73) - x;
      const dy = end.y + end.height * .6 - y;
      spark.animate([
        { transform: "scale(.3)" },
        { transform: "translate(" + dx / 2 + "px," + (dy / 2 - 28) + "px)" },
        { transform: "translate(" + dx + "px," + dy + "px) scale(1.3)" },
      ], {duration:travel, fill:"forwards"});
    }
    await move(actor, [{transform: "none"}, {transform: pose}], travel, true);
    onContact?.();
    call(text);
    if (spark.isConnected) {
      await move(spark, [{opacity:1}, {opacity:0}], 150);
      spark.remove();
    } else await wait(180);
    await move(actor, [{transform: pose}, {transform: "none"}], drive ? 410 : 230, true);
  }
  async function contact(e: FightEvent) {
    const guard = e.kind === "block", belt = scene.dataset.phase === "guard";
    const block = get("block");
    if (guard) block.style.visibility = "visible";
    const result = guard ? "Blocked!" : e.kind === "dodge" ? "Dodge!" :
      [e.saved && ("The shell saved " + e.saved + (e.saved === 1 ? " heart." : " hearts.")),
        e.absorbed && "Shield −" + e.absorbed,
        e.amount ? "−" + e.amount + " ♥" : (!e.saved && !e.absorbed ? "−0 ♥" : "")].filter(Boolean).join("  ·  ");
    if (belt) {
      // Stop at the rim so the child sees the wheels meet the shield.
      const edge = block.getBoundingClientRect().right;
      const box = cart.getBoundingClientRect();
      const contact = "translateX(" + (edge - box.left - box.width * .18) + "px)";
      await move(cart, [{transform: "none"}, {transform: contact}], 510, true);
      landed(e);
      call(result);
      await wait(520);
    } else {
      await jab(foe, guard ? block : friend, result, () => landed(e));
      await wait(guard ? 270 : 470);
    }
  }
  for (const e of next.detail.events) {
    if (!root.contains(scene)) return;
    scene.dataset.event = e.kind;
    const points = "−" + e.amount;
    switch (e.kind) {
      case "care": {
        const loose = scene.querySelector<HTMLElement>(".ef-loose-rail");
        cart.classList.remove("parked");
        cart.classList.add("hold-rail");
        onEvent?.(e, next);
        if (loose) {
          await Promise.all([
            move(cart, [{transform:"translateX(-45%)"}, {transform:"translateX(35%)"}], 560, true),
            move(loose, [{transform:"rotate(-16deg)"}, {transform:"rotate(0deg) translateY(14%)"}], 560, true),
          ]);
          loose.classList.add("flat");
        }
        call("Rail held down!");
        await wait(520);
        break;
      }
      case "close": call(""); await wait(340); break;
      case "charge": cart.classList.remove("parked"); onEvent?.(e, next); call("Ready!"); await wait(470); break;
      case "strip": {
        const plate = get("plate");
        if (plate && next.encounter === "clatter") {
          const helper = e.target === "rail" ? get("rail") : friend;
          const pull = helper === friend ? across(friend, plate, .82) : "translateY(-60%)";
          await move(helper, [{transform:"none"}, {transform: pull}], 420, true);
          onEvent?.(e, next);
          call("Plate " + points);
          await Promise.all([
            move(helper, [{transform: pull}, {transform:"none"}], 450, true),
            move(plate, [{transform:"none"}, {transform:"translate(-120%, -65%) rotate(-30deg)"},
              {transform:"translate(-210%, 120%) rotate(-90deg)", opacity:0}], 610, true),
          ]);
        } else {
          onEvent?.(e, next);
          call("Plate " + points);
          await wait(240);
        }
        if (plate && !next.parts.plate) plate.hidden = true;
        break;
      }
      case "cart": case "strike": case "friend": case "bounce": {
        const actor = e.kind === "cart" || e.target === "cart" ? cart :
          e.kind === "friend" || e.target === "friend" ? friend : get("ranger");
        const part = ["left", "right"].includes(e.target ?? "") ? get("arm." + e.target) : foe;
        await jab(actor, part, e.kind === "bounce" ? "Blocked!" : points, () => landed(e));
        if (actor === cart) cart.classList.add("parked");
        if (part !== foe && !next.parts[e.target!]) part.classList.add("off");
        break;
      }
      case "open": call("Metal part open!"); await wait(560); break;
      case "repair": onEvent?.(e, next); call("Plate +2"); await wait(330); break;
      case "hit": case "block": case "dodge": await contact(e); break;
      case "counter":
        landed(e);
        if (next.encounter === "foreman") {
          const from = getComputedStyle(cart).transform;
          await move(cart, [{transform:from}, {transform:"translateX(85%)"}], 580, true);
        } else {
          await move(foe, [{transform:"none"}, {transform:"translateX(10%) rotate(12deg)"},
            {transform:"none"}], 360);
        }
        call(points);
        await wait(440);
        break;
      case "reverse":
        onEvent?.(e, next);
        scene.classList.add("back");
        call("↶");
        await wait(750);
        break;
      case "roll": {
        const intentEl = scene.querySelector<HTMLElement>(".ef-intent");
        const ctrlEl = scene.querySelector<HTMLElement>(".ef-controls");
        if (intentEl) intentEl.innerHTML = `<span>${e.amount}. Roll 4 or more to get away.</span>`;
        if (ctrlEl) ctrlEl.style.visibility = "hidden";
        fx.innerHTML = die(e.amount!);
        await move(fx.firstElementChild as HTMLElement, [
          {transform:"rotate(-130deg) translateY(-25%) scale(.6)"},
          {transform:"rotate(0deg) scale(1)"},
        ], 520);
        await wait(820);
        break;
      }
      case "warning": call("!"); await wait(300); break;
      case "shield": case "heal": tally(e); call((e.kind === "heal" ? "♥ +" : "Shield +") + e.amount);
        await wait(370); break;
      case "hold": call("Hold arm"); await wait(300); break;
    }
  }
  if (next.encounter === "wild" && ["won", "escaped", "repaired"].includes(next.outcome)) {
    await move(foe, [{transform:"none"}, {transform:"translate(40%,-35%) scale(.2)", opacity:0}], 650, true);
  }
}

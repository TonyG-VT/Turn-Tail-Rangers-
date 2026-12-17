import type { Millbrook } from "./main";
import {
  aimBrack,
  brackRisk,
  bellMax,
  friends,
  moveDamage,
  resolve,
  rushing,
  snackHeal,
} from "./battle";
import { preferences } from "./sound";
import { growthArt, growthName } from "./growth";
import { portrait } from "./portraits";
import { guardOpen, paintRescue, type RescueFrame } from "./rescueStage";
import { creekRewards, pinArt } from "./pins";
import { rescueMarks } from "./rescue";
import lines from "./lines.json";
import "./rescue.css";

const pic = (key: string) => `<img src="${portrait(key)}" alt="">`;

export function onRamp(g: Millbrook) {
  return (
    !!g.rescueMotion ||
    (g.inFight && g.fight.boss) ||
    (g.mode === "math" && g.j.run.task?.step === 1) ||
    (g.mode === "scene" && ["lift", "meet", "brack"].includes(g.j.run.page))
  );
}

export function drawRamp(g: Millbrook, canvas: HTMLCanvasElement) {
  const r = g.j.run,
    f = g.fight;
  const beat: RescueFrame["beat"] =
    g.inFight || r.page === "brack"
      ? "fight"
      : r.recruit
        ? "arms"
        : r.lifted
          ? "handle"
          : g.mode === "math" || g.line === "liftIn"
            ? "basket"
            : "lift";
  const frame = {
    skin: r.skin,
    starter: r.starter,
    active: g.inFight ? f.friend : "pup",
    t: preferences.motion ? g.timeNow / 1000 : 0,
    u: 0,
    beat,
    bell: g.inFight ? !!f.bell : true,
    bellHealth:
      g.inFight && f.bounces ? (g.rescueMotion?.hud ?? f).bell / bellMax : 0,
    rush: g.inFight && rushing(f),
    demo: f.outcome === "lost",
    mirror: f.boss && f.route === "mirror",
    spring: f.boss && f.route === "spring",
    ...g.rescueMotion,
  };
  canvas.dataset.beat = frame.beat;
  canvas.dataset.progress = frame.u.toFixed(3);
  // Let the action fill the screen as the wall sends Brack back. The
  // replay on the loss card stays in the original panel.
  canvas.parentElement?.style.setProperty("--open", String(guardOpen(frame)));
  paintRescue(
    canvas,
    (key) => g.textures.get(key).getSourceImage() as HTMLImageElement,
    frame,
  );
}

function plans(g: Millbrook, voice: string) {
  const f = g.fight,
    r = g.j.run;
  const [, basic, special, , symbol] = friends[f.friend];
  const hidden = !!f.bell && !f.bounces;
  const pup = f.friend === "pup",
    friend = pup ? r.name : growthName(f.friend, r);
  const bench = pup ? r.starter : "pup";
  const preview = f.aimed
    ? resolve(f, g.hero ?? "strike", g.buddy ?? "bite", r)
    : undefined;
  const rush = rushing(f);
  // The arrows show possible targets. Until both moves are picked the
  // threat is the current one, never a guess about Brack's next stance.
  const turn = g.hero && g.buddy ? preview : undefined;
  const risk = turn ? turn.hurt : brackRisk(f);
  const warning = rush
    ? `He's about to charge!<br>His charge takes ${risk} ♥`
    : risk
      ? `Brack's next hit: ${risk} ♥`
      : turn && rushing(turn.next)
        ? "He'll get ready to charge"
        : turn?.skip
          ? "You'll dodge his hit"
          : (turn ? turn.shell : f.shellReady && !f.shield)
            ? "Your shell pin protects you"
            : "Your shields block his hit";
  const damage = moveDamage(f.aimed ? f : aimBrack(f, "boss"), g.hero, g.buddy, r);
  const loss = (bell: boolean, n: number) =>
    !bell && !n && f.boss && !f.bell && !rush
      ? "Brack keeps 10 ♥ for his charge."
      : `${bell ? "The bell" : "Brack"} loses ${n} ♥`;
  const effect = (bell: boolean, n: number) =>
    hidden
      ? ""
      : rush && !n
        ? "Tap Guard instead"
        : !bell && f.bell && !n
          ? "Bounces off Brack"
          : loss(bell, n);
  const specialHint =
    pup && !f.bell
      ? "The bell's already down"
      : !f.leap
        ? "Already used"
        : pup
          ? loss(true, Math.min(f.bell, 3))
          : (f.friend === "bat"
              ? "Helps you dodge<br>"
              : f.friend === "turtle"
                ? "You get 3 shields<br>"
                : "") + effect(!!f.friendBell, damage.flame);
  const action = (
    id: string,
    art: string,
    title: string,
    hint: string,
    off = false,
    picked = false,
  ) =>
    `<button data-act="${id}" ${off ? "disabled" : ""} class="ramMove ${id === "guard" && rush ? "ramWarn" : ""}" aria-pressed="${picked}">${pic(art)}<span>${title}<small>${hint}</small></span></button>`;
  const choice = (
    id: string,
    art: string,
    title: string,
    hint: string,
    off = false,
  ) => action(id, art, title, hint, off, id === g.hero || id === g.buddy);
  const arrows =
    rush && !g.hero && !g.buddy
      ? ""
      : (preview?.arrows
          .map((a, i) => {
            const hero = a.source === "ranger";
            const part = a.target === "part";
            const x = hero ? 23 : 31,
              y = hero ? 57 : 80,
              dx = part ? 48 : rush ? 65 : 58,
              dy = part ? 67 : rush ? 42 : 52;
            const color = hero ? "#ffdb59" : "#8affff";
            const path = `M${x} ${y} Q${(x + dx) / 2} ${hero ? y - 34 : y + 14} ${dx} ${dy}`;
            return `<svg viewBox="0 0 100 100" preserveAspectRatio="none"><path d="${path}" stroke="#402410" stroke-width="9"/><path d="${path}" stroke="${color}" stroke-width="5"/></svg>
      <b style="left:${dx}%;top:${dy}%;color:${color}">➤</b>
      <i style="left:${hero ? 32 : 40}%;top:${hero ? 41 : 80}%;background:${color}">${i + 1}</i>`;
          })
          .join("") ?? "");
  const aim = (id: string, part: boolean, only = false) =>
    action(
      id,
      part ? "bell" : "ram",
      part ? "Bell" : "Brack",
      part ? f.bell + " ♥" : f.enemy + " ♥",
      false,
      !!f.aimed && (only ? f.friendBell : f.aimBell) === part,
    );
  const pick = !preview
    ? f.bell && !hidden
      ? "Tap Brack or the bell to aim"
      : "Tap Brack to aim"
    : !g.hero
      ? "Pick your move"
      : !g.buddy
        ? "Now pick your friend's move"
        : rush
          ? "Tap Guard to stop his charge"
          : hidden
            ? "Tap Go."
            : (preview.heal ? `Snack: You get ${preview.heal} ♥   ` : "") +
              preview.arrows
                .map(
                  (a, i) => `${i + 1}: ${loss(a.target === "part", a.damage)}`,
                )
                .join("   ");
  return `<div class="ramAim">${arrows}
    <button data-act="target:boss" aria-label="Aim at Brack" class="ramTouch ${rush ? "high" : ""}"></button>
    ${f.bell && !hidden ? '<button data-act="target:bell" aria-label="Aim at bell" class="ramTouch bell"></button>' : ""}
    ${rush ? '<button data-act="guard" class="wallGuard">Guard</button>' : ""}</div>
    <section class="ramPlan"><article>
      <div class="ramCue">${voice}<span>${lines[g.line]}</span><b class="${!risk ? "protected" : ""}">${warning}</b></div>
      <div class="ramRow"><strong>Ranger</strong>
        ${choice("strike", "glove", "Strike", effect(f.aimBell, damage.strike))}
        ${choice("guard", "shield", "Guard", rush ? "Hold the wall" : "Blocks his hit")}
        ${choice("snack", "berry", "Snack", !f.snack ? "Already used" : f.hp === f.max ? "Your hearts are full" : `You get ${snackHeal(f)} ♥`, !f.snack || f.hp === f.max)}
        <div class="ramTargets">${aim("target:boss", false)}${f.bell && !hidden ? aim("target:bell", true) : ""}</div>
      </div>
      <div class="ramRow${pup && hidden ? " ramFirst" : ""}"><strong>${friend}</strong>
        ${choice("bite", growthArt(f.friend, r), basic, effect(!!f.friendBell, damage.bite))}
        ${pup && hidden ? "" : choice("flame", pup ? "pup" : symbol, special, specialHint, !f.leap || (pup && !f.bell))}
        ${choice("switch", growthArt(bench, r), f.switched ? "Undo" : "Switch", bench === "pup" ? r.name : growthName(bench, r))}
        <div class="ramTargets">${aim("petTarget:boss", false, true)}${f.bell && !hidden ? aim("petTarget:bell", true, true) : ""}</div>
      </div>
      <div class="ramCommit"><span>${pick}</span><button data-act="go" class="gold" ${g.hero && g.buddy && f.aimed ? "" : "disabled"}>Go! ›</button></div>
    </article></section>`;
}

export function rampUI(
  g: Millbrook,
  inner: string,
  voice: string,
  settings: string,
) {
  const r = g.j.run,
    m = g.rescueMotion,
    f = m?.hud ?? g.fight;
  const marks = rescueMarks(r, g.jacket);
  const badge = (key: string, value: string) =>
    `<span>${pic(key)}${value}</span>`;
  const team = g.inFight
    ? `<button data-act="bag">${pic("hab"[r.skin] + "0")}<b>♥ ${f.hp} / ${f.max}</b>${f.pin && !m?.shell ? pinArt(f.pin) : ""}${f.shield ? "◆ " + f.shield : ""}${creekRewards(r.reeds, pic, "hud")}</button>`
    : r.recruit
      ? badge(r.starter, marks.starter + " ★") + badge("pup", marks.pup + " ★")
      : "";
  const enemy = g.inFight ? badge("ram", "Brack　♥ " + f.enemy + " / 24") : "";
  if (g.mode === "plan") inner = plans(g, voice) + inner;
  if (g.mode === "choose")
    inner = `<section class="ramChoose"><article><div class="ramCue">${voice}${lines[g.line]}</div>
    <button data-act="spring">${pic("spring")}<span>Springboard<small>Your extra sparks hit Brack. Strike hits him for 4 ♥.</small></span></button>
    <button data-act="mirror">${pic("mirror")}<span>Mirror<small>Your extra sparks turn into shields. Strike hits him for 3 ♥.</small></span></button>
    </article></section>`;
  if (m) {
    const label =
      m.beat === "lower"
        ? "The basket's going down"
        : m.beat === "hoist"
          ? "Here comes Crumb!"
          : m.beat === "power"
            ? "The wheel's turning"
            : m.title;
    const caption = m.caption
      ? `<div class="ramCue">${voice}<strong>${lines[m.caption]}</strong></div>`
      : "";
    inner = `<div class="ramAction">${caption}${label ? `<strong>${label}</strong>` : ""}${m.detail ? `<b>${m.detail}</b>` : ""}</div>`;
  }
  return `<div class="rescueScene">
    <canvas aria-hidden="true"></canvas>
    <div class="ramHud">${team}<i></i>${enemy}${settings}</div>
    ${inner}
  </div>`;
}

import type { Millbrook } from "./main";
import { friends, resolve, rushing, intent } from "./battle";
import { image, preferences } from "./sound";
import { paintRescue, type RescueFrame } from "./rescueStage";
import { creekRewards, pinArt } from "./pins";
import { rescueMarks } from "./rescue";
import lines from "./lines.json";
import "./rescue.css";

const pic = (key: string) => `<img src="${image(key)}" alt="">`;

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
          : g.mode === "math"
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
    rush: g.inFight && rushing(f),
    mirror: f.boss && f.route === "mirror",
    spring: f.boss && f.route === "spring",
    ...g.rescueMotion,
  };
  canvas.dataset.beat = frame.beat;
  canvas.dataset.progress = frame.u.toFixed(3);
  paintRescue(
    canvas,
    (key) => g.textures.get(key).getSourceImage() as HTMLImageElement,
    frame,
  );
}

function plans(g: Millbrook, voice: string) {
  const f = g.fight,
    r = g.j.run;
  const [name, basic, special, effect, symbol] = friends[f.friend];
  const pup = f.friend === "pup",
    friend = pup ? r.name : name;
  const bench = pup ? r.starter : "pup";
  const preview = f.aimed
    ? resolve(f, g.hero ?? "strike", g.buddy ?? "bite")
    : undefined;
  const rush = rushing(f);
  const hit = preview?.next;
  const warning =
    hit && !rush && rushing(hit)
      ? "Horns down!"
      : (rush ? "Rush → " + r.name : "Hit → Team") +
        " · " +
        (rush
          ? intent(f)
          : preview
            ? preview.hurt + preview.absorb
            : intent(f));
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
              dx = part ? 46 : 58,
              dy = part ? 69 : 52;
            const color = hero ? "#ffdb59" : "#8affff";
            const path = `M${x} ${y} Q${(x + dx) / 2} ${hero ? y - 34 : y + 14} ${dx} ${dy}`;
            if (hero && g.hero === "snack") return "";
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
  const pick = !f.aimed
    ? "Aim at a target"
    : !g.hero
      ? "Pick your move"
      : !g.buddy
        ? "Pick a friend’s move"
        : preview!.arrows
            .map(
              (a, i) =>
                `${i + 1} → ${a.target === "part" ? "Bell" : "Brack"} ${a.damage ? "−" + a.damage : "· 0"}`,
            )
            .join("   ");
  return `<div class="ramAim">${arrows}
    <button data-act="target:boss" aria-label="Aim at Brack" class="ramTouch ${rush ? "high" : ""}"></button>
    ${f.bell ? '<button data-act="target:bell" aria-label="Aim at bell" class="ramTouch bell"></button>' : ""}
    ${rush ? '<button data-act="guard" class="wallGuard">Guard</button>' : ""}</div>
    <section class="ramPlan"><article>
      <div class="ramCue">${voice}<span>${lines[g.line]}</span><b>${warning}</b></div>
      <div class="ramRow"><strong>Ranger</strong>
        ${choice("strike", "glove", "Strike", f.route === "spring" ? "4 hearts" : f.route === "mirror" ? "3 hearts" : "2 hearts")}
        ${choice("guard", "shield", "Guard", rush ? "Brace wall" : "Block hit")}
        ${choice("snack", "berry", "Snack", !f.snack ? "Used" : f.hp === f.max ? "Full" : "+" + (f.berry ? 4 : 3) + " ♥", !f.snack || f.hp === f.max)}
        <div class="ramTargets">${aim("target:boss", false)}${f.bell ? aim("target:bell", true) : ""}</div>
      </div>
      <div class="ramRow"><strong>${friend}</strong>
        ${choice("bite", f.friend, basic, "1 heart")}
        ${choice("flame", symbol, special, !f.leap ? "Used" : pup ? (f.bell ? "Drop bell" : "Bell down") : effect, !f.leap || (pup && !f.bell))}
        ${choice("switch", bench, f.switched ? "Undo" : "Switch", bench === "pup" ? r.name : friends[bench][0])}
        <div class="ramTargets">${aim("petTarget:boss", false, true)}${f.bell ? aim("petTarget:bell", true, true) : ""}</div>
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
    f = g.fight,
    m = g.rescueMotion;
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
    <button data-act="spring">${pic("spring")}<span>Springboard<small>Extra sparks hit Brack. Strike takes 4 hearts.</small></span></button>
    <button data-act="mirror">${pic("mirror")}<span>Mirror<small>Extra sparks block hits. Strike takes 3 hearts.</small></span></button>
    </article></section>`;
  if (m) {
    const label =
      m.beat === "lower"
        ? "The basket"
        : m.beat === "hoist"
          ? r.name + "!"
          : m.beat === "power"
            ? "The wheel"
            : m.title;
    inner = `<div class="ramAction"><strong>${label}</strong><b>${m.detail ?? ""}</b></div>`;
  }
  return `<div class="rescueScene">
    <canvas aria-hidden="true"></canvas>
    <div class="ramHud">${team}<i></i>${enemy}${settings}</div>
    ${inner}
  </div>`;
}

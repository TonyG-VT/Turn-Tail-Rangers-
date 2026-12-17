import { portrait } from "./portraits";
import { starterCard, playPackGrowth } from "./packGrowth";
import { growthArt, growthName } from "./growth";
import { onRamp, drawRamp, rampUI } from "./rescueUI";
import { rescueMarks } from "./rescue";
import { creekRewards, pinArt } from "./pins";
import { startArt } from "./startArt";
import "./gate.css";
import { catalog, bindCatalog } from "./catalog";
import "./extra.css";
import { board, story, controls, report } from "./screens";
import { friends } from "./battle";
import { slotNames } from "./journey";
import {
  createElement,
  Settings,
  Volume2,
  VolumeX,
  X,
  ArrowRight,
  ChevronRight,
  Heart,
  Check,
  MousePointer2,
  MapPin,
  RotateCcw,
  Star,
  ArrowUp,
  Footprints,
  ArrowLeft,
  Pause,
  Play,
  Square,
  ChevronsUp,
  Gamepad2,
  HelpCircle,
  Shield,
  Compass,
  Hand,
  Flame,
  AlertTriangle,
  PawPrint,
  Music,
  Map,
  Navigation,
  Feather,
  Sparkles,
} from "lucide";
import type { Millbrook } from "./main";
import { sound, preferences as pref, type Line } from "./sound";
import { type Point, pos } from "./navigation";
import { intent, resolve, rushing } from "./battle";
import lines from "./lines.json";
const icons = {
  Settings,
  Volume2,
  VolumeX,
  X,
  ArrowRight,
  ChevronRight,
  Heart,
  Check,
  MousePointer2,
  MapPin,
  RotateCcw,
  Star,
  ArrowUp,
  Footprints,
  ArrowLeft,
  Pause,
  Play,
  Square,
  ChevronsUp,
  Gamepad2,
  HelpCircle,
  Shield,
  Compass,
  Hand,
  Flame,
  AlertTriangle,
  PawPrint,
  Music,
  Map,
  Navigation,
  Feather,
  Sparkles,
};
type Icon = keyof typeof icons;
const icon = (key: Icon, n = 23, fill = "none") =>
  createElement(icons[key], { width: n, height: n, "stroke-width": 2.65, fill })
    .outerHTML;
const pic = (id: string, cl = "") =>
  '<img draggable="false" class="' + cl + '" src="' + portrait(id) + '" alt="">';
const get = (id: string) => document.getElementById(id)!;
const button = (
  act: string,
  cl: string,
  name: string,
  inside: string,
  attrs = "",
) =>
  '<button class="' +
  cl +
  '" data-act="' +
  act +
  '" aria-label="' +
  name +
  '" ' +
  attrs +
  ">" +
  inside +
  "</button>";
const gold = (id: string, name: string, i: Icon = "ChevronRight") =>
  button(id, "gold", name, name + icon(i, 24));
const sub = (id: string, name: string) => button(id, "sub", name, name);
function round(name: string, label: string, content: string, cl = "") {
  return button(name, "round " + cl, label, content, 'title="' + label + '"');
}
const voice = () =>
  round(
    "voice",
    "Read aloud",
    icon("Volume2", 24) + icon("Square", 16, "currentColor"),
    "voice",
  );
const names: Record<string, string> = {
  rival: "Meet Pip on the rug",
  atlas: "Explore the world map",
  nell: "Talk to Nell at the bakery",
  thorns: "Clear the vines behind the bakery",
  chest: "Open the hidden chest",
  battle: "Get past the Gate Beetle",
  spring: "Jump onto the rooftops",
  door: "Go through the garden gate",
  finish: "Find Crumb at the mill",
  guardian: "Stop Brack",
};
export class Interface {
  panel = "";
  hintKey = "";
  markerKey = "";
  toastEnd = 0;
  focusBefore?: HTMLElement;
  fadeEl = document.body.appendChild(document.createElement("div"));
  constructor(public g: Millbrook) {
    this.fadeEl.className = "fade";
    document.body.classList.toggle("still", !pref.motion);
    let drag:
      | {
          i: number;
          x: number;
          y: number;
          el: HTMLElement;
          ghost?: HTMLElement;
        }
      | undefined;
    let suppress = 0;
    document.addEventListener("pointerdown", (e) => {
      if (g.mode !== "math" || g.paused || g.j.run.task?.stage !== "sum")
        return;
      const el = (e.target as HTMLElement).closest<HTMLElement>(".newSpark");
      if (el?.dataset.act && !el.closest("[inert]"))
        drag = {
          i: Number(el.dataset.act!.split(":")[1]),
          x: e.clientX,
          y: e.clientY,
          el,
        };
    });
    document.addEventListener("pointermove", (e) => {
      if (!drag) return;
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 7 && !drag.ghost)
        return;
      if (!drag.ghost) {
        drag.ghost = drag.el.cloneNode(true) as HTMLElement;
        drag.ghost.removeAttribute("data-act");
        drag.ghost.classList.add("dragGhost");
        drag.el.style.opacity = ".3";
        document.body.appendChild(drag.ghost);
      }
      drag.ghost.style.left = e.clientX + "px";
      drag.ghost.style.top = e.clientY + "px";
    });
    const drop = (e: PointerEvent) => {
      if (!drag) return;
      const d = drag;
      drag = undefined;
      d.el.style.opacity = "";
      if (!d.ghost) return;
      suppress = performance.now() + 300;
      d.ghost.remove();
      if (
        e.type === "pointerup" &&
        document.elementFromPoint(e.clientX, e.clientY)?.closest("#frame")
      )
        g.act("spark:" + d.i);
    };
    document.addEventListener("pointercancel", drop);
    document.addEventListener("pointerup", drop);
    const unlock = () => {
      sound.unlock();
      g.hint = false;
      for (const k of ["pointerdown", "keydown"])
        window.removeEventListener(k, unlock, true);
    };
    for (const k of ["pointerdown", "keydown"])
      window.addEventListener(k, unlock, true);
    document.addEventListener("click", (e) => {
      const b = (e.target as HTMLElement).closest<HTMLButtonElement>(
        "button[data-act]",
      );
      if (!b || (performance.now() < suppress && e.detail)) return;
      if (e.detail > 0) b.blur();
      if (b.dataset.act === "voice") this.read(b);
      else this.click(b.dataset.act!);
    });
    document.addEventListener("keydown", (e) => {
      if (!g.paused || e.key !== "Tab") return;
      const list = Array.from(
        get("modal").querySelectorAll<HTMLElement>("button,summary,input"),
      );
      if (e.shiftKey && document.activeElement === list[0]) {
        e.preventDefault();
        list.at(-1)?.focus();
      }
      if (!e.shiftKey && document.activeElement === list.at(-1)) {
        e.preventDefault();
        list[0]?.focus();
      }
    });
  }
  // When a discovery and a quest are both visible, read the one the child tapped.
  read(button?: HTMLButtonElement) {
    const g = this.g;
    const control =
      button ??
      document.querySelector<HTMLButtonElement>(
        this.panel
          ? "#modal .voice"
          : this.toastEnd
            ? "#float .voice"
            : "#ui .voice",
      );
    if (!control) return;
    if (g.ending && !this.panel) {
      g.ending.replay();
      return;
    }
    if (g.prologue && !this.panel) {
      g.prologue.replay();
      return;
    }
    let id = g.line;
    if (this.panel === "journal") id = this.journalLine;
    else if (this.panel && Object.hasOwn(lines, this.panel))
      id = this.panel as Line;
    else if (g.mode === "scene" && g.j.run.page === "starter")
      id = g.j.run.starter;
    else if (control.closest(".fieldUI")) {
      const goals: Record<string, Line> = {
        rival: "hall",
        atlas: "hallMap",
        nell: g.line === "start" ? "start" : "meetNell",
        thorns: g.line === "gloveSparks" ? "gloveSparks" : "field",
        chest: "path",
        battle: "ready",
        spring: "roof",
        door: "door",
        finish: g.lastRoute === "spring" ? "top" : "flowers",
      };
      id =
        g.area === "bridge"
          ? "brack"
          : g.area === "mill" && g.j.run.lifted
            ? "lever"
            : goals[g.goal];
    } else if (g.mode === "plan" && !g.fight.boss) {
      id =
        g.hero && g.buddy
          ? "go"
          : g.hero
            ? "moveAny"
            : g.buddy
              ? "basicAny"
              : g.line;
    }
    if (!g.j.run.heard.includes(id)) {
      g.j.run.heard.push(id);
      g.j.save();
    }
    sound.readAloud(id, control);
  }
  click(action: string) {
    const g = this.g;
    sound.unlock();
    if (action.startsWith("toggle-")) {
      const key = action.slice(7) as keyof typeof pref;
      sound.change(key);
      document.body.classList.toggle("still", !pref.motion);
      this.dialog("settings");
      sound.fx("tap");
      get("modal")
        .querySelector<HTMLButtonElement>('[data-act="' + action + '"]')
        ?.focus({ preventScroll: true });
      return;
    }
    if (action === "close") {
      this.close();
      return;
    }
    if (action === "grow" && this.panel === "bag") {
      if (playPackGrowth(g)) {
        this.render();
        this.dialog("bag");
      }
      return;
    }
    if (action === "job" && this.panel === "bag" && starterCard(g).action === "job") {
      this.close();
      g.trail.start("east");
      g.trail.act("lesson:1");
      return;
    }
    if (this.panel === "bag" && (action === "shell:wear" || action === "shell:remove")) {
      if (g.j.setShellPin(action === "shell:wear")) {
        g.ui.render();
        this.dialog("bag");
        get("modal").querySelector<HTMLButtonElement>(".packShell button")?.focus();
      }
      return;
    }
    if (
      [
        "bag",
        "map",
        "settings",
        "guide",
        "journal",
        "demo",
        "insights",
        "catalog",
      ].includes(action)
    ) {
      this.dialog(action);
      return;
    }
    if (g.paused) this.close(false);
    if (action.startsWith("visit:")) g.visit(action.slice(6));
    else if (action === "goal") g.visit(g.goal);
    else if (action === "reset") {
      g.j.reset("home");
      g.j.page("title");
    } else if (action === "restart") this.dialog("restart");
    else g.act(action);
  }
  get journalLine(): Line {
    const g = this.g,
      r = g.j.run;
    if (r.done) return "region1";
    if (r.safe) return "wonBoss";
    if (r.recruit) return "follow";
    if (r.lifted) return "lever";
    return g.wins ? "millJournal" : "journal";
  }
  get location() {
    if (this.g.area === "lodge") return "Ranger Lodge";
    if (this.g.area === "bridge") return "Millbrook Bridge";
    return this.g.area === "village"
      ? this.g.inFight
        ? "Gate Plaza"
        : "Millbrook Village"
      : this.g.lastRoute === "spring"
        ? "Copper Rooftops"
        : "Mill Gardens";
  }
  fade(t: number, animate = true) {
    this.fadeEl.style.opacity = String(t ** 4);
    if (t === 0 && animate)
      this.fadeEl.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300 });
  }
  announce(id: Line, toast = false) {
    get("live").textContent = lines[id];
    if (toast) this.toast(id);
  }
  clearToast() {
    get("float").querySelector(".toast")?.remove();
    this.toastEnd = 0;
  }
  toast(id: Line, art = "") {
    const text = lines[id];
    this.clearToast();
    const d = document.createElement("div");
    d.className = "toast";
    d.innerHTML = (art ? pic(art) : "") + text + voice();
    get("float").appendChild(d);
    this.toastEnd = this.g.timeNow + Math.max(4000, text.length * 88);
  }
  number(p: Point, label: string, color: string) {
    const { x, y } = this.g.screen(p),
      d = document.createElement("strong");
    d.className = "floatNumber";
    d.style.cssText = "top:" + (y - 65) + "px;left:" + x + "px;color:" + color;
    d.textContent = label;
    get("float").appendChild(d);
    d.animate(
      [
        { opacity: 1, transform: "translate(-50%,0) scale(.6)" },
        {
          opacity: 1,
          transform: "translate(-50%,-24px) scale(1.22)",
          offset: 0.28,
        },
        { opacity: 0, transform: "translate(-50%,-64px)" },
      ],
      { duration: 930, easing: "ease-out" },
    ).onfinish = () => d.remove();
  }
  hud() {
    const g = this.g,
      f = g.fight,
      combat = g.inFight,
      max = combat ? f.max : g.jacket ? 10 : 8,
      hp = combat
        ? f.hp
        : g.area !== "village" && !g.j.run.safe
          ? g.j.run.millHp
          : max;
    const hearts = Array.from(
      { length: max },
      (_, i) =>
        '<i class="' +
        (i < hp ? "" : "empty") +
        '">' +
        icon("Heart", 21, "currentColor") +
        "</i>",
    ).join("");
    const face =
      '<span class="face">' + pic("hab"[g.j.run.skin] + "0") +
      (g.j.run.reeds?.worn === "shell" ? pinArt("shell") : "") + "</span>";
    const shield =
      combat && f.shield
        ? "<em>" + icon("Shield", 14, "#51aedb") + f.shield + "</em>"
        : "";
    const main = button(
      "bag",
      "player",
      "Ranger and " + growthName(g.j.active, g.j.run),
      face +
        '<span class="stats"><b>Ranger ' +
        shield +
        "<small>" +
        hp +
        " / " +
        max +
        '</small></b><span class="hearts">' +
        hearts +
        '</span></span><span class="sidekick">' +
        pic(growthArt(g.j.active, g.j.run)) +
        "</span>",
    );
    const location = button(
      "map",
      "banner",
      "View map",
      icon("MapPin", 20) + this.location,
    );
    const menu =
      '<div class="tools">' +
      (!combat
        ? round("bag", "Backpack", pic("bag")) +
          round("journal", "Ranger journal", pic("book"))
        : "") +
      round("settings", "Settings", icon("Settings", 30)) +
      "</div>";
    const aiming = g.mode === "opening" && !f.aimed;
    const enemy =
      (aiming
        ? '<button data-act="aim" aria-label="Aim at Gate Beetle" class="enemy">'
        : '<div class="enemy">') +
      '<div class="face">' +
      pic(f.boss ? "ram" : "bug") +
      '</div><div class="stats"><b>' +
      (f.boss ? "Brack" : "Gate Beetle") +
      " <small>" +
      f.enemy +
      ' / 18</small></b><div class="bar"><i style="width:' +
      (100 * f.enemy) / 18 +
      '%"></i></div></div>' +
      (aiming ? "</button>" : "</div>");
    return (
      "<header>" +
      main +
      (combat ? (g.mode === "reward" ? "" : enemy) : location) +
      menu +
      "</header>"
    );
  }
  field() {
    const g = this.g;
    const mission =
      g.goal === "finish" && g.j.run.lifted ? "Pull the handle" : names[g.goal];
    const quest =
      g.line === "gloveSparks"
        ? '<div class="quest glove-card">' +
          pic("glove") +
          "<b>Ranger glove</b></div>"
        : button(
            "goal",
            "quest",
            mission,
            '<span class="mission">' +
              pic("compass") +
              "</span><span><b>The Bridge That Barked</b><small>" +
              mission +
              "</small></span>" +
              icon("ChevronRight", 24),
          );
    return (
      '<div class="fieldUI"><div class="questGroup">' +
      quest +
      voice() +
      (g.area === "lodge" || g.area === "village"
        ? '<div class="moreTown">' +
          (g.j.run.done
            ? '<button data-act="outpost">Eastbank ›</button>'
            : "") +
          '<button data-act="market">Market ›</button></div>'
        : "") +
      "</div>" +
      '<div class="walkhint" id="walkhint">' +
      icon("MousePointer2", 18, "white") +
      '<span>Tap to move</span><i></i><span class="keys">W A S D</span></div><div id="context"></div></div>'
    );
  }
  gatePlans() {
    const g = this.g,
      f = g.fight;
    const hit = resolve(f, "strike", "bite", g.j.run);
    const [, move] = friends[f.friend];
    const rush = rushing(f);
    const action = (
      id: string,
      label: string,
      art: string,
      text: string,
      picked = false,
    ) =>
      button(
        id,
        "gate-action" + (picked ? " picked" : ""),
        label,
        pic(art) + `<span>${label}<small>${text}</small></span>`,
        id === "guard" ? "" : `aria-pressed="${picked}"`,
      );
    const arrows = hit.arrows
      .map(({ source }, i) => {
        const isHero = source === "ranger",
          ready = isHero ? g.hero : g.buddy;
        const path = isHero
          ? "M44 92 Q126 -4 238 70"
          : "M130 182 Q174 188 241 148";
        const x = isHero ? 135 : 179,
          y = isHero ? 40 : 178;
        return `<g class="${ready ? "lit" : "pending"}" style="--arrow:${isHero ? "#ffdb52" : "#62f6ee"}">
        <path d="${path}" stroke="#492710" stroke-width="12"/>
        <path d="${path}" stroke="var(--arrow)" stroke-width="7"/>
        <path d="M-12 -11 L10 0 L-12 11Z" transform="translate(${isHero ? "238 70) rotate(31" : "241 148) rotate(-30"})" fill="var(--arrow)" stroke="#492710" stroke-width="3"/>
        <circle cx="${x}" cy="${y}" r="15" fill="var(--arrow)" stroke="#492710" stroke-width="3"/>
        <text x="${x}" y="${y + 6}" fill="#3c271d" text-anchor="middle">${i + 1}</text>
        </g>`;
      })
      .join("");
    const cue =
      g.hero && g.buddy
        ? "go"
        : g.hero
          ? "moveAny"
          : g.buddy
            ? "basicAny"
            : g.line;
    const guard =
      f.route === "mirror"
        ? "Bounce the beetle into the lock."
        : rush
          ? "Send 1 back"
          : "Block " + intent(f);
    const reply = !hit.next.enemy
      ? "No hit back"
      : `${rush ? "Rush" : "Hit"} → You · ${intent(f)}${hit.absorb ? " − " + hit.absorb + " shield" : ""} · −${hit.hurt} ♥`;
    return `<svg class="gate-arrows" viewBox="0 0 380 214" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-label="1. Strike, then 2. ${move}">${arrows}</svg>
      <div class="gate-intent ${rush ? "rush" : ""}">${icon("AlertTriangle", 22)} ${reply}</div>
      <section class="gate-plans${cue === "mirrorLock" ? " pointGuard" : ""}">
        <div class="gate-coach">${voice()}<span>${lines[cue]}</span></div>
        <div class="gate-actions">
        ${action("strike", "Strike", "glove", "1 · " + hit.hit + " damage", !!g.hero)}
        ${action("bite", move, growthArt(f.friend, g.j.run), "2 · " + hit.bite + " damage", !!g.buddy)}
        ${button("go", "gold", "Go!", g.hero && g.buddy ? `Go! &nbsp; −${hit.hit + hit.bite}` : "Go!", g.hero && g.buddy ? "" : "disabled")}
        ${action("guard", "Guard", f.route === "mirror" ? "mirror" : "shield", guard)}
        </div>
      </section>`;
  }
  rescueCanvas?: HTMLCanvasElement;
  get scenePack() {
    const { j, mode } = this.g;
    const { page, creek } = j.run;
    // The pool and the rescue use their own controls. Never float a Pack
    // above the ending, Lodge seal or opening pictures.
    return mode === "scene" &&
      (page === "pip" || page === "crew" || (page === "creek" && !creek?.atPool)) &&
      j.canChangePin();
  }
  render() {
    const g = this.g;
    const was = document.activeElement as HTMLElement;
    const focus = was?.dataset.act;
    const rescue = onRamp(g);
    let inner = rescue ? "" : this.hud();
    if (g.mode !== "roam") this.clearToast();
    switch (g.mode) {
      case "scene":
        inner = story(g, voice());
        break;
      case "math":
        inner = board(g, voice());
        break;
      case "roam":
        inner += this.field();
        break;
      case "talk": {
        const beat =
          g.line === "chest"
            ? "charm"
            : g.line === "nellGlove"
              ? "glove"
              : "nell";
        const speaker = beat === "charm" ? "Shield charm" : "Nell";
        const action =
          beat === "glove"
            ? "Take the glove"
            : beat === "charm"
              ? "Take the charm"
              : "Next";
        inner +=
          startArt(beat, g.j.active) +
          `<section class="talk"><div class="copy"><b>${speaker}</b><p>${lines[g.line]}</p></div>
          <div class="next">${voice()}${gold("next", action)}</div></section>`;
        break;
      }
      case "opening":
      case "source": {
        const s = g.mode === "source";
        if (!s) {
          inner += `<section class="talk gate-open"><div class="copy"><p>${lines[g.line]}</p></div>
            <div class="next">${voice()}${g.fight.aimed ? gold("opening", "Free Flip · −3", "ArrowUp") : gold("aim", "Aim at the beetle", "MousePointer2")}</div></section>`;
          break;
        }
        inner +=
          '<div class="prompt">' +
          voice() +
          gold("source", "Charge the glove", "Sparkles") +
          "</div>";
        break;
      }
      case "plan":
        if (!g.fight.boss) inner += this.gatePlans();
        break;
      case "busy":
      case "choose":
        if (g.mode === "busy" && (g.fightCaption || g.gateReply)) {
          const text = g.fightCaption ? lines[g.fightCaption] : g.gateReply;
          const speaker = g.fightCaption ? voice() : "";
          inner += g.fight.boss
            ? `<div class="ramAction"><div class="ramCue">${speaker}<strong>${text}</strong></div></div>`
            : `<div class="prompt"><div class="gate-coach">${speaker}<span>${text}</span></div></div>`;
          break;
        }
        if (
          g.mode === "busy" &&
          !g.fight.boss &&
          (g.line === "shellOne" || g.line === "shellSave")
        ) {
          inner += `<div class="prompt"><div class="gate-coach">${pinArt("shell")}${voice()}<span>${lines[g.line]}</span></div></div>`;
          break;
        }
        if (g.charmResult) {
          inner += `<div class="prompt"><div class="gate-coach">${voice()}<span>${lines.charmCrack.split(". ")[0]}.</span></div></div>`;
          break;
        }
        if (g.mode === "busy") break;
        inner +=
          '<div class="terrain"><div class="pick">' +
          (g.line === "charmCrack"
            ? lines.charmCrack.split(". ")[1]
            : lines[g.line]) +
          " " +
          voice() +
          "</div>" +
          button(
            "spring",
            "choice",
            "Springboard",
            pic("spring") +
              "<span>Springboard<small>Jump higher and hit twice as hard.</small></span>",
          ) +
          button(
            "mirror",
            "choice",
            "Mirror",
            pic("mirror") +
              "<span>Mirror<small>" +
              (g.fight.boss
                ? "Send Brack bouncing back."
                : "Bounce the beetle into the gate.") +
              "</small></span>",
          ) +
          "</div>";
        break;
      case "reward":
      case "lost":
      case "end": {
        if (g.mode === "reward" && g.wins === 1 && !g.fight.boss) {
          if (!g.jacket && g.line === "won") {
            inner += `<section class="talk"><div class="copy"><p>${lines.won}</p></div>
              <div class="next">${voice()}${gold("explore", "Next")}</div></section>`;
            break;
          }
          const label = g.jacket
            ? g.lastRoute === "mirror"
              ? "To the garden"
              : "To the roofs"
            : "Put it on";
          const hearts = "<b>Ranger jacket &nbsp; 8 ♥ → 10 ♥</b>";
          const action = gold("explore", label);
          inner += startArt("jacket", g.j.active, g.jacket);
          inner += g.jacket
            ? `<div class="equipped-actions">${hearts}${action}</div>`
            : `<section class="talk"><div class="copy">${hearts}<p>${lines.jacket}</p></div>
               <div class="next">${voice()}${action}</div></section>`;
          break;
        }
        const lost = g.mode === "lost",
          end = g.mode === "end",
          which = g.lastRoute === "spring";
        // The voice and the result card share the same two sentences.
        const message = lines[g.line];
        const cut = message.search(/[.!?] /) + 1;
        const title = cut ? message.slice(0, cut) : message;
        const copy = cut ? message.slice(cut + 1) : "";
        const art = end
          ? "pup"
          : lost
            ? g.j.active
            : g.wins === 1
              ? "jacket"
              : "medal";
        inner +=
          '<section class="result"><div class="prize">' +
          pic(art) +
          '</div><div class="resultText"><small>' +
          (lost
            ? !g.inFight
              ? "MILL BEETLE"
              : g.fight.boss
                ? "BRACK"
                : "GATE BEETLE"
            : end
              ? "MILLBROOK LOOKOUT"
              : g.wins === 1
                ? "Your jacket gives you 2 more hearts!   •   +25 XP"
                : "REMATCH WON") +
          "</small><h1>" +
          title +
          "</h1><p>" +
          copy +
          "</p></div>" +
          voice() +
          '<div class="actions">' +
          (lost
            ? gold("retry", "Try again", "RotateCcw") +
              (g.inFight && g.losses >= 2
                ? g.fight.boss
                  ? sub(
                      "assist",
                      g.fight.bell || g.line === "lostDrop"
                        ? "Show me Pounce"
                        : "Show me how to guard",
                    )
                  : sub("guardDemo", "Show me Guard")
                : "") +
              sub("leave", "Leave battle")
            : end
              ? gold("rematch", "Rematch", "RotateCcw") +
                sub("village", "Back to village")
              : gold(
                  "explore",
                  which ? "Take the rooftop path" : "Take the garden path",
                ) + sub("rematch", "Rematch")) +
          "</div></section>";
        break;
      }
    }
    if (
      g.mode === "plan" &&
      g.fight.boss &&
      g.j.run.bunny &&
      !g.fight.healed &&
      g.fight.hp < g.fight.max &&
      !(g.fight.route === "mirror" && !g.fight.reflected)
    )
      inner +=
        '<button data-act="bunHeal" aria-label="Dandelion restores three hearts" class="sub bunHeal">' +
        pic("bun") +
        " +3 ♥</button>";
    if (
      !rescue &&
      g.mode !== "scene" &&
      g.mode !== "busy" &&
      g.j.slot !== "demo"
    )
      inner +=
        '<button data-act="demo" class="profileStamp">' +
        slotNames[g.j.slot] +
        "</button>";
    if (rescue)
      inner = rampUI(
        g,
        inner,
        voice(),
        (g.j.canChangePin() ? round("bag", "Pack", pic("bag")) : "") +
          round("settings", "Settings", icon("Settings", 28)),
      );
    else if (g.mode === "math")
      inner +=
        '<div class="floatInsights"><button class="chip" data-act="settings">Settings</button><button class="chip" data-act="insights">Insights</button></div>';
    if (this.scenePack)
      inner += round("bag", "Pack", pic("bag"), "scenePack");
    const prev = new globalThis.Map<string, DOMRect>();
    if (g.mode === "math" && pref.motion)
      get("ui")
        .querySelectorAll<HTMLElement>(".newSpark[data-act]")
        .forEach((el) =>
          prev.set(el.dataset.act!.split(":")[1], el.getBoundingClientRect()),
        );
    // Retain the exact title (including New game on a save) for the
    // opening dissolve. It becomes an inert painting before the next frame.
    const cover =
      g.mode === "scene" && g.j.run.page === "story"
        ? get("ui").querySelector<HTMLElement>(".cover")
        : null;
    get("ui").innerHTML = inner;
    this.rescueCanvas =
      get("ui").querySelector<HTMLCanvasElement>(".rescueScene canvas") ??
      undefined;
    if (
      (rescue || g.mode === "math" || g.j.run.page === "meet" || g.line === "charmCrack") &&
      sound.speaking
    )
      sound.rebindReader(get("ui").querySelector<HTMLButtonElement>(".voice"));
    if (cover) get("ui").querySelector(".prologue")?.append(cover);
    if (g.mode === "scene" && g.j.run.page === "ranger") {
      // Play can leave the pointer right over Fern. Wait for deliberate motion.
      const cards = get("ui").querySelector(".trio")!;
      cards.addEventListener(
        "pointermove",
        () => cards.setAttribute("data-pointed", ""),
        { once: true },
      );
    }
    if (g.prologue || (g.mode === "scene" && g.j.run.page === "story"))
      g.mountOpening(get("ui").querySelector(".prologue"));
    if (g.ending || (g.mode === "scene" && g.j.run.page === "victory"))
      g.mountEnding(get("ui").querySelector(".ending"));
    if (prev.size)
      get("ui")
        .querySelectorAll<HTMLElement>(".arrived")
        .forEach((el, k) => {
          const index = g.j.run.task?.moved[k] ?? k,
            from = prev.get(String(index));
          if (!from) return;
          const to = el.getBoundingClientRect();
          el.animate(
            [
              {
                transform:
                  "translate(" +
                  (from.x - to.x) +
                  "px," +
                  (from.y - to.y) +
                  "px)",
              },
              {
                transform:
                  "translate(" +
                  (from.x - to.x) * 0.5 +
                  "px," +
                  ((from.y - to.y) * 0.5 - 35) +
                  "px)",
              },
              { transform: "none" },
            ],
            { duration: 380 + k * 45, easing: "ease-in-out" },
          );
        });
    this.markerKey = this.hintKey = "";
    if (focus && document.body.matches(":focus-within") === false) {
      get("ui")
        .querySelector<HTMLButtonElement>(
          '[data-act="' + focus + '"]:not(:disabled)',
        )
        ?.focus({ preventScroll: true });
    }
    this.follow();
  }
  follow() {
    const g = this.g;
    if (this.rescueCanvas) drawRamp(g, this.rescueCanvas);
    if (g.mode === "plan" && !g.fight.boss) {
      const arrows = document.querySelector<SVGElement>(".gate-arrows");
      const point = g.screen(pos(920, 340));
      if (arrows) {
        arrows.style.width = 380 * g.zoomNow + "px";
        arrows.style.transform =
          "translate(" + point.x + "px," + point.y + "px)";
      }
    }
    if (
      this.toastEnd &&
      g.timeNow >= this.toastEnd &&
      !get("float").querySelector("[data-reading], :focus")
    )
      this.clearToast();
    if (g.mode === "roam") {
      const near = g.near,
        buttonMode = near?.id || "map";
      const k = buttonMode + "-" + g.hint;
      if (k !== this.hintKey) {
        const el = get("walkhint");
        if (el) el.hidden = !g.hint;
        get("context").innerHTML =
          (g.wins && g.area !== "bridge" && g.area !== "lodge"
            ? button(
                "rematch",
                "rematch",
                "Rematch",
                icon("RotateCcw", 18) + " Rematch",
              )
            : "") +
          (near
            ? button(
                "visit:" + near.id,
                "action",
                near.name,
                icon("Hand", 23) + near.name,
              )
            : round("map", "Map", pic("map"), "big")) +
          round("guide", "How to play", icon("HelpCircle", 25), "help");
        this.hintKey = k;
      }
    }
    const markers: {
      id: string;
      p: Point;
      name: string;
      content: string;
      cl: string;
    }[] = [];
    if (g.mode === "roam") {
      for (const s of g.spots()) {
        if (s.id === "thorns" && g.line === "gloveSparks") continue;
        const goal = s.id === g.goal;
        const explore = [
          "basket",
          "crystal",
          "dock",
          "chest",
          "pond",
          "friends",
          "rival",
          "atlas",
        ].includes(s.id);
        const p = pos(s.p.x, s.p.z - s.high - 14);
        if (
          goal ||
          (s.id === "thorns" && g.secret) ||
          explore ||
          s.id === "battle" ||
          s.id === "nell" ||
          s.id === "rooftop" ||
          s.id === "garden"
        ) {
          markers.push({
            id: "visit:" + s.id,
            p,
            name: s.name,
            content:
              goal && s.id === "nell"
                ? "<b>!</b>"
                : goal
                  ? s.id === "battle"
                    ? pic("bug", "edge-beetle") + icon("Flame", 26)
                    : icon("ArrowUp", 26)
                  : s.id === "nell"
                    ? "<b>…</b>"
                    : explore
                      ? icon("Sparkles", 23, "#fff9ac")
                      : s.id === "battle"
                        ? icon("AlertTriangle", 22)
                        : s.id === "thorns"
                          ? icon("Flame", 22)
                          : icon("ArrowLeft", 20),
            cl: goal
              ? s.id === "nell"
                ? "mainMark bang"
                : "mainMark"
              : explore
                ? "twinkle"
                : "minor",
          });
        }
      }
      if (g.hint)
        markers.push({
          id: "bag",
          p: pos(g.avatar.x, g.avatar.z - 114),
          name: "Ranger",
          content: icon("ChevronRight", 32, "#f9ffcd"),
          cl: "self",
        });
    } else if (g.mode === "choose" && !g.charmResult) {
      markers.push(
        {
          id: "spring",
          p: pos(927, 385),
          name: "Springboard",
          content: icon("ChevronsUp", 26),
          cl: "mainMark",
        },
        {
          id: "mirror",
          p: pos(1041, 448),
          name: "Mirror",
          content: icon("Shield", 25),
          cl: "mainMark",
        },
      );
    } else if (g.mode === "opening" || g.mode === "source") {
      markers.push({
        id: g.mode === "opening" && !g.fight.aimed ? "aim" : g.mode,
        p: g.mode === "opening" ? pos(1235, 540) : pos(856, 395),
        name:
          g.mode === "opening"
            ? g.fight.aimed
              ? "Free Flip"
              : "Aim at the beetle"
            : "Power up",
        content: icon("Hand", 27),
        cl: "mainMark",
      });
    }
    const key = markers.map((m) => m.id + m.cl).join(",");
    if (!key || this.markerKey !== key) {
      if (
        this.markerKey !== key ||
        (get("markers").childElementCount > 0 && !key)
      )
        get("markers").innerHTML = markers
          .map((m) => button(m.id, "mark " + m.cl, m.name, m.content))
          .join("");
      this.markerKey = key;
    }
    markers.forEach((m, i) => {
      const v = g.screen(m.p),
        b = get("markers").children[i] as HTMLElement;
      // Keep the distant beetle tappable without panning away from the
      // ranger. The pointer turns back down over the beetle on approach.
      if (m.id === "visit:battle") {
        b.classList.toggle("east", v.x > innerWidth - 44);
        b.classList.toggle("west", v.x < 44);
        v.x = Math.max(44, Math.min(innerWidth - 44, v.x));
      }
      b.style.left = v.x + "px";
      b.style.top = v.y + "px";
      b.hidden = v.x < 0 || v.x > innerWidth || v.y < 0 || v.y > innerHeight;
    });
  }
  dialog(id: string) {
    const g = this.g;
    if (!this.panel) this.focusBefore = document.activeElement as HTMLElement;
    this.panel = id;
    g.paused = true;
    g.prologue?.pause();
    g.ending?.pause();
    g.keys.clear();
    sound.hush();
    sound.fx("tap");
    let text = "",
      title = "";
    if (id === "demo") {
      title = "Demo controls";
      text = controls(g);
    } else if (id === "catalog") {
      title = "K–5 math curriculum";
      text = catalog(g.j.run.page === "lodge" ? g.j.run.region : 1);
    } else if (id === "insights") {
      title = g.j.reportTitle;
      text = report(g);
    } else if (id === "settings") {
      title = "Settings";
      text =
        (Object.keys(pref) as (keyof typeof pref)[])
          .map((k) =>
            button(
              "toggle-" + k,
              "setting",
              k === "motion" ? "Animation" : k,
              "<b>" +
                {
                  voice: "Read new lines once",
                  music: "Music",
                  effects: "Sound effects",
                  motion: "Full motion",
                }[k] +
                '</b><span class="' +
                (pref[k] ? "on" : "") +
                '">' +
                (pref[k] ? "On" : "Off") +
                "</span>",
              'aria-pressed="' + pref[k] + '"',
            ),
          )
          .join("") +
        '<div class="foot">' +
        sub("insights", "Learning report") +
        sub("demo", "Demo controls") +
        sub("guide", "How to play") +
        sub("restart", "Start over") +
        "</div>";
    } else if (id === "restart") {
      title = "Start over?";
      text =
        '<p>You’ll go back to the beginning.</p><div class="foot">' +
        gold("reset", "Start over", "RotateCcw") +
        sub("close", "Keep playing") +
        "</div>";
    } else if (id === "bag") {
      title = "Ranger pack";
      const card = starterCard(g);
      const items = [
        [
          growthArt(g.j.run.starter, g.j.run),
          card.name,
          g.j.run.done ? card.detail : friends[g.j.run.starter][2] + " · " + friends[g.j.run.starter][3],
        ],
        [
          "glove",
          "Ranger glove",
          g.glove ? "One free flip. Make ten for a power up." : "Talk to Nell.",
        ],
        [
          "crystal",
          "Shield crystal",
          g.store
            ? "You get an extra shield in every fight."
            : "Look by the plaza.",
        ],
        [
          "berry",
          "Berry",
          g.berry
            ? "Your snack gives you four hearts back."
            : "Check the picnic basket.",
        ],
        [
          "shield",
          "Shield charm",
          g.charm
            ? "It will protect one heart from an attack."
            : g.gateReady
              ? "Used up."
              : "Look behind the bakery.",
        ],
        [
          "jacket",
          "Ranger jacket",
          g.jacket ? "You get two more hearts." : "Win a battle.",
        ],
        [
          "medal",
          "Medal",
          g.dock
            ? "You found it down by the river!"
            : "Take a look around the dock.",
        ],
      ];
      text =
        '<div class="inventory">' +
        creekRewards(g.j.run.reeds, pic, "pack", g.j.canChangePin(), g.j.run.skin) +
        items
          .map(
            ([k, n, d], i) =>
              '<div class="' +
              ([true, g.glove, g.store, g.berry, g.charm, g.jacket, g.dock][i]
                ? ""
                : "dim") +
              '">' +
              pic(k) +
              "<b>" +
              n +
              "</b><small>" +
              d +
              "</small>" +
              (!i && card.action ? gold(card.action, card.label, "Star") : "") +
              "</div>",
          )
          .join("") +
        (g.j.run.recruit
          ? "<div>" +
            pic("pup") +
            "<b>" +
            g.j.run.name +
            "</b><small>" +
            card.name +
            " ★ " +
            rescueMarks(g.j.run, g.jacket).starter +
            " · " +
            g.j.run.name +
            " ★ " +
            rescueMarks(g.j.run, g.jacket).pup +
            "</small></div>"
          : "") +
        (g.j.run.bunny
          ? "<div>" +
            pic("bun") +
            "<b>Dandelion</b><small>Get three hearts back once per fight.</small></div>"
          : "") +
        "</div>";
    } else if (id === "map") {
      title = this.location;
      text =
        '<div class="mapview">' +
        pic(g.area) +
        '<b style="left:' +
        g.avatar.x / 15.36 +
        "%;top:" +
        g.avatar.z / 10.24 +
        '%">★</b></div><div class="links">' +
        g
          .spots()
          .map((o) => sub("visit:" + o.id, o.name))
          .join("") +
        "</div>";
    } else if (id === "journal") {
      title = "The Bridge That Barked";
      text =
        '<div class="story">' +
        pic("pup") +
        "<p>" +
        lines[this.journalLine] +
        '</p></div><div class="steps">' +
        [
          [g.glove, "Talk to Nell"],
          [g.secret, "Find the hidden trail"],
          [g.dock, "Find the medal by the dock"],
          [g.wins, "Beat the Gate Beetle"],
          [g.seen.has("spring"), "Cross the rooftops"],
          [g.seen.has("mirror"), "Walk through the garden"],
          [g.j.run.crossed, "Cross Willow Creek"],
          [g.j.run.bunny, "Meet Dandelion"],
          [g.j.run.recruit, "Rescue Crumb"],
          [g.j.run.safe, "Clear the ramp"],
          [g.j.run.done, "Take the train to Eastbank"],
          [g.j.run.ribbon, "Win Pip’s gold star"],
        ]
          .map(
            ([done, n]) =>
              "<div>" +
              icon(done ? "Check" : "Star", 21, done ? "none" : "#ffeeac") +
              n +
              "</div>",
          )
          .join("") +
        '</div><p class="byline">' +
        ((g.wins ? 25 : 0) +
          (g.secret ? 10 : 0) +
          (g.seen.size ? 15 : 0) +
          (g.j.run.recruit ? 30 : 0) +
          (g.j.run.safe ? 50 : 0) +
          (g.j.run.done ? 40 : 0) +
          (g.j.run.bunny ? 30 : 0) +
          (g.j.run.ribbon ? 25 : 0)) +
        " XP &nbsp; • &nbsp; Turntail Rangers &nbsp; • &nbsp; Varsity Tutors</p>";
    } else {
      title = "How to play";
      text =
        '<section class="guide"><p>' +
        icon("Footprints") +
        " Tap the ground or use WASD / arrow keys. Double-tap or hold Shift to run.</p><p>" +
        icon("Hand") +
        " Tap a friend to talk, or press E up close. Enter takes you to your goal.</p><p>" +
        icon("Map") +
        " Press M for the map or B for your pack.</p><p>" +
        icon("Volume2") +
        " Tap a speaker or press R to listen. Tap again to stop.</p><p>" +
        icon("PawPrint") +
        " Pick Strike (1) or Snack (3), then choose your friend’s move (4 or 5). Tap Go or press Enter.</p><p>" +
        icon("Shield") +
        ' Tap Guard (2) to block right away. If you have the mirror, you’ll bounce the attack back!</p><p> In a fight, a wrong answer ends your turn and can cost you hearts. You can ask for help without losing a heart.</p></section><div class="foot">' +
        gold("close", "Got it!") +
        "</div>";
    }
    get("ui").inert = get("markers").inert = get("float").inert = true;
    get("modal").innerHTML =
      '<div class="sheet" role="dialog" aria-modal="true" aria-label="' +
      title +
      '"><h2>' +
      title +
      "</h2>" +
      round("close", "Close", icon("X"), "close") +
      (id === "catalog" || id === "demo" || id === "insights" ? "" : voice()) +
      text +
      "</div>";
    if (id === "catalog") bindCatalog(g);
    get("modal").querySelector("button")?.focus({ preventScroll: true });
  }
  close(dismiss = true) {
    if (!this.panel) return;
    if (dismiss && this.g.j.title && this.g.j.slot !== "home") {
      this.g.j.reset("home");
      this.g.ui.render();
    }
    sound.hush();
    this.panel = "";
    this.g.paused = false;
    get("modal").innerHTML = "";
    get("ui").inert = get("markers").inert = get("float").inert = false;
    this.focusBefore?.focus({ preventScroll: true });
  }
}

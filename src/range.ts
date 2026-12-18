import { nextBossTrack, rangeMusic } from "./music";
import type { Trail } from "./trail";
import { WalkGrid } from "./walk-grid.mjs";
import { pos, advance, outerPlace, type Point } from "./navigation";
import { valley, crew, names, chapters } from "./valley";
import {
  all,
  ids,
  groups,
  keys,
  chaptersFor,
  digest,
  make,
  openTask,
  logTask,
  check,
  nextStep,
  status,
  route,
  due,
  prior,
  taskFor,
  explain,
  type Study,
  type Book,
  type Job,
} from "./fieldBook";
import { studyView } from "./studyView";
import { sound, preferences as pref, image } from "./sound";
import { btn, pic, reader } from "./trailUI";
import { stops, reward } from "./expedition";
import { pathway, lessons, refs, objectives } from "./academy";
import { Arcade } from "./arcade";
import * as duel from "./guardian";
import { growthBonus } from "./growth";
import "./range.css";
import { gate } from "./gates";
import { calls, dispatch, rescueHint } from "./fieldwork";
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(x, a));
const esc = (s: string) =>
  s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const hub = (id: string, text: string, cls = "", off = false) =>
  btn("v:" + id, text, cls, off);
const row = (s: string) => `<div class="vrow">${s}</div>`;
const big = (id: string, s: string) => hub(id, s + " ›", "primary");
const icon = (k: string) => pic(k, "vico");
const rewardText = (l: string) =>
  valley[+l.slice(0, 2) - 3].tasks[l.charCodeAt(2) - 65];
const sequence = (n: number) => Array.from({ length: n }, (_, i) => i);
const day = 86400000;
const glowRadius = 92;
const glowOffset = 44;
const coord = (x: number, y: number) => ({ x, y });
const gcd = (x: number) => Math.abs(Math.sin(x * 11.9898 + 24.21) * 1131) % 1;
const label = (s: string) =>
  s
    .replace(/<[^>]*>/g, " ")
    .replace(/&lt;/g, " less than ")
    .replace(/&gt;/g, " greater than ")
    .replace(/−/g, " minus ")
    .replace(/\+/g, " plus ")
    .replace(/=/g, " equals ")
    .replace(/\s+/g, " ")
    .trim();
type Phase = "intro" | "search" | "flip" | "game" | "duel" | "open";
type Site = {
  phase: Phase;
  items: number[];
  hidden: boolean;
  attempts: number;
  done: boolean;
  escort?: boolean;
  safe?: boolean;
  boost: number;
  replays: number;
  fight?: duel.Fight;
};
type Node = {
  x: number;
  y: number;
  id: string;
  label: string;
  art: string;
  h: number;
  hot?: boolean;
};
export type Campaign = {
  index: number;
  x: number;
  y: number;
  sites: Record<number, Site>;
  book: Book;
  pet: string;
  team: string[];
  bonds: Record<string, number>;
  evolved: string[];
  pending?: Study;
  drafts: Record<string, Study>;
  route: string;
  order: number;
  view: string;
  from: string;
  focus: number;
  gear: string[];
  badges: string[];
  name: string;
  gate: boolean;
  highlight: string;
  trail: string[];
  bonus: number;
};
function fresh(pet: string): Campaign {
  return {
    index: 0,
    x: 500,
    y: 704,
    sites: {},
    book: {},
    pet,
    team: [],
    bonds: {},
    evolved: [],
    drafts: {},
    route: "",
    order: 0,
    view: "",
    from: "",
    focus: 0,
    gear: [],
    badges: [],
    name: "",
    gate: false,
    highlight: "",
    trail: [],
    bonus: 0,
  };
}
export class Range {
  constructor(public t: Trail) {}
  get s() {
    return this.t.s;
  }
  get a() {
    return (this.s.campaign ??= fresh(this.s.pet));
  }
  get i() {
    return this.a.index;
  }
  get z() {
    return valley[this.i];
  }
  get m(): Site {
    return (this.a.sites[this.i] ??= {
      phase: "intro",
      items: [],
      hidden: false,
      attempts: 0,
      done: false,
      boost: 0,
      replays: 0,
    });
  }
  get team() {
    return [...new Set([...this.t.members, ...this.a.team])];
  }
  get trial() {
    return this.t.g.j.slot === "preview" && this.s.step >= stops.length;
  }
  get enabled() {
    return this.s.step >= stops.length || this.trial;
  }
  get active() {
    return this.s.view === "range";
  }
  get travel() {
    return this.a.view === "";
  }
  get limit() {
    return this.trial
      ? 17
      : this.enabled
        ? Math.min(17, sequence(18).find((i) => !this.a.sites[i]?.done) ?? 17)
        : -1;
  }
  get b() {
    return this.a.book;
  }
  get rescue() {
    return calls.find((q) => q.at === this.i);
  }
  get leaves() {
    return calls.filter((q) => this.a.sites[q.at]?.safe).length;
  }
  get nodes(): Node[] {
    const z = this.z,
      m = this.m,
      a = this.a;
    const obs: Node[] = [];
    const add = (
      id: string,
      label: string,
      art: string,
      x: number,
      y: number,
      h: number,
      hot = false,
    ) => obs.push({ id, label, art, x, y, h, hot });
    const left = this.i % 2 === 0;
    const mirror = (x: number) => (left ? x : 1536 - x);
    add("npc", names[z.who], z.who, mirror(343), 558, 163, m.phase === "intro");
    if (m.phase === "search") {
      for (const k of [0, 1, 2]) {
        if (!m.items.includes(k))
          add(
            "item" + k,
            "",
            z.icon,
            mirror([196, 607, 536][k] + (gcd(this.i + k * 4) - 0.5) * 96),
            [825, 545, 818][k],
            92,
            true,
          );
      }
    }
    if (m.phase !== "intro")
      add(
        "hinge",
        m.phase === "flip" ? z.hinge : "",
        m.phase === "game" || m.phase === "duel" || m.phase === "open"
          ? "glove"
          : "lever",
        mirror(758),
        687,
        95,
        m.phase === "flip",
      );
    if (m.phase === "game" || m.phase === "duel" || m.phase === "open") {
      add(
        "arcade",
        m.phase === "game" ? "Play" : "Play again",
        ["basket", "spring", "wheel", "thorns", "book", "bell", "cart"][
          ["catch", "jump", "pipe", "sneak", "pair", "switch", "cross"].indexOf(
            z.mode,
          )
        ],
        mirror(1026),
        543,
        122,
        m.phase === "game",
      );
      add(
        "foe",
        m.phase === "duel" ? z.enemy : m.phase === "open" ? "Rematch" : "",
        "f" + this.i,
        mirror(1285),
        748,
        187,
        m.phase === "duel",
      );
      if (!m.hidden) add("secret", "", "chest", mirror(1320), 492, 58);
    }
    if (m.phase === "open")
      add(
        "exit",
        this.i === 17 ? "Celebrate" : "Next trail",
        "compass",
        mirror(1008),
        858,
        94,
        true,
      );
    if (m.done && this.rescue && !m.escort && !m.safe)
      add("rescue", "Help! ", this.rescue.baby, mirror(602), 803, 78, true);
    if (a.route) {
      const places = ["game", "duel", "open"].includes(m.phase)
        ? [
            [412, 746],
            [1210, 866],
            [676, 501],
            [1364, 649],
            [215, 685],
            [1000, 757],
            [567, 903],
          ]
        : [
            [413, 750],
            [661, 880],
            [207, 667],
            [592, 512],
            [247, 893],
          ];
      const dest = places[a.order % places.length];
      add(
        "order",
        a.trail.length ? "Mail run" : rewardText(a.route),
        "bag",
        mirror(dest[0]),
        dest[1],
        73,
        true,
      );
    }
    return obs;
  }
  get goal() {
    const m = this.m;
    if (this.m.escort) return "npc";
    if (this.a.route) return "order";
    return m.phase === "intro"
      ? "npc"
      : m.phase === "search"
        ? this.nodes.find((n) => n.id.startsWith("item"))!.id
        : m.phase === "flip"
          ? "hinge"
          : m.phase === "game"
            ? "arcade"
            : m.phase === "duel"
              ? "foe"
              : "exit";
  }
  get prompt() {
    const m = this.m,
      z = this.z;
    if (this.m.escort)
      return "Take your little friend to " + names[z.who] + ".";
    if (this.a.route) {
      if (this.a.trail.length)
        return "Find the mailbag · " + (4 - this.a.trail.length) + " of 3";
      const r = route(this.b, this.a.route);
      return (
        "Find the bag · " + Math.min(r.done + 1, r.quota) + " of " + r.quota
      );
    }
    return {
      intro: "Talk to " + names[z.who] + ".",
      search: "Find three " + z.find + ".",
      flip: z.hinge,
      game: z.mission,
      duel: "Meet " + z.enemy + ".",
      open:
        this.i === 17
          ? "Meet everyone in the square."
          : "Follow the trail to " + valley[this.i + 1]?.area + ".",
    }[m.phase];
  }
  path: Point[] = [];
  to = "";
  pet = pos(430, 750);
  mate = pos(342, 754);
  grid?: WalkGrid;
  steps = 0;
  dir = 0;
  flip = false;
  walking = false;
  camera = { x: 0, y: 0, k: 1 };
  time = 0;
  last = 0;
  keyTime = 0;
  msg = "";
  until = 0;
  flash = 0;
  arcade?: Arcade;
  audio = "";
  lastVoice = "";
  fieldWidth = 0;
  fieldHeight = 0;
  get pause() {
    return !this.travel || !!this.arcade;
  }
  enter(view = "map") {
    this.t.enter();
    this.s.view = "range";
    this.t.popup = "";
    this.t.keys.clear();
    this.path = [];
    this.grid = undefined;
    // The Friends page must not offer the same growth a second time.
    const { starter } = this.t.r;
    if (growthBonus(starter, this.t.r) && !this.a.evolved.includes(starter))
      this.a.evolved.push(starter);
    if (this.t.r.longWay?.choice === "stay")
      this.a.evolved = this.a.evolved.filter(id => id !== starter);
    if (view === "arrival" && this.s.east) {
      const e = this.s.east;
      this.a.pet = e.active;
      this.a.team = [...new Set([...this.a.team, ...e.roster])];
      this.a.evolved = [...new Set([...this.a.evolved, ...e.grown])];
      for (const id of e.roster)
        this.a.bonds[id] = Math.max(this.a.bonds[id] ?? 0, e.marks[id] ?? 0);
      this.goto(0, true);
      return;
    }
    if (!this.team.includes(this.a.pet)) this.a.pet = this.s.pet;
    this.pet = pos(this.a.x - 65, this.a.y + 32);
    this.mate = outerPlace(this.pet, this.pet, pos(this.a.x, this.a.y));
    if (view !== "restore") this.a.view = view;
    this.draw();
  }
  exit(action = "") {
    this.arcade?.destroy();
    this.arcade = undefined;
    this.hush();
    this.t.hud.classList.remove("valley");
    this.t.keys.clear();
    this.t.place(
      this.t.r.done && this.s.step >= stops.length ? "forest" : this.s.map,
    );
    if (action) this.t.act(action);
  }
  goto(i: number, arrival = false) {
    if (i < 0 || i > this.limit) return;
    const a = this.a;
    a.trail = [];
    a.index = i;
    a.route = "";
    a.x = i % 2 ? 1080 : 456;
    a.y = 689;
    this.pet = pos(a.x - 67, a.y + 48);
    this.mate = outerPlace(this.pet, this.pet, pos(a.x, a.y));
    this.grid = undefined;
    this.path = [];
    this.to = "";
    this.until = 0;
    this.page(!arrival && this.m.phase === "intro" ? "brief" : "");
  }
  page(v = "") {
    this.a.view = v;
    this.draw();
  }
  toast(msg: string) {
    this.msg = msg;
    this.until = this.time + 2200;
  }
  hush() {
    sound.hush();
    if (this.t.swipe && "speechSynthesis" in window) {
      speechSynthesis.cancel();
      this.t.swipe = 0;
    }
  }
  speak(text: string, auto = false) {
    if (!text) return;
    if (!auto) this.hush();
    if (!this.t.hud.querySelector("[data-x=read]") && !auto) {
      const control = document.createElement("button");
      control.hidden = true;
      control.dataset.x = "read";
      this.t.hud.appendChild(control);
    }
    this.t.speak(text, auto);
  }
  world() {
    this.grid = undefined;
    this.path = [];
    this.to = "";
    this.page();
  }
  bounds(x: number, y: number) {
    const open = ["game", "duel", "open"].includes(this.m.phase);
    const u = this.i % 2 ? 1536 - x : x;
    return (
      x > 110 &&
      x < 1426 &&
      y > 471 &&
      y < 925 &&
      (u < 790 || (open && (u > 891 || Math.abs(y - 689) < 82)))
    );
  }
  walk(x: number, y: number, to = "") {
    if (!this.grid)
      this.grid = new WalkGrid({
        bounds: { minX: 0, minZ: 0, maxX: 1536, maxZ: 1024 },
        radius: 6,
        cell: 9,
        walkable: (x: number, y: number) => this.bounds(x, y),
        maxOpen: 32000,
      });
    const a = this.a;
    const p = this.grid.findPath(pos(a.x, a.y), pos(x, y));
    if (!p) {
      this.toast("Turn the gate to cross.");
      return;
    }
    this.path = p;
    this.to = to;
  }
  visit(id: string) {
    let n = this.nodes.find((n) => n.id === id);
    if (!n) return;
    this.walk(n.x, n.y + 20, id);
  }
  point(x: number, y: number) {
    if (this.pause) return;
    const c = this.camera,
      u = c.x + x / c.k,
      v = c.y + y / c.k;
    const obj = this.nodes.find(
      (n) =>
        (Math.abs(n.x - u) < Math.max(57, n.h * 0.5) &&
          v > n.y - n.h - 16 &&
          v < n.y + 30) ||
        // Include the entire glow so a tap at its edge keeps the pickup
        // destination through the walk, just like tapping the center.
        (n.id.startsWith("item") &&
          Math.hypot(n.x - u, n.y - glowOffset - v) <= glowRadius),
    );
    if (obj) this.visit(obj.id);
    else this.walk(clamp(u, 128, 1408), clamp(v, 487, 906));
  }
  key(e: KeyboardEvent) {
    if (this.arcade) return;
    const k = e.key.toLowerCase();
    if (k === "tab" || k === "shift" || e.metaKey || e.ctrlKey) return;
    if (
      (k === "enter" || k === " ") &&
      document.activeElement?.closest("#beyond button")
    )
      return;
    e.preventDefault();
    if (k === "escape" && !e.repeat) {
      if (this.a.view === "break") {
        this.page("study");
        return;
      }
      if (!this.enabled && this.a.view !== "study") {
        this.exit("menu");
        return;
      }
      if (this.a.view === "study") this.study("back");
      else this.page(this.travel ? "menu" : "");
      return;
    }
    if (this.travel) {
      if (k.startsWith("arrow") || ["a", "w", "d", "s"].includes(k))
        (document.activeElement as HTMLElement)?.blur();
      this.t.keys.add(k);
    }
    if (e.repeat) return;
    if (k === "r") this.speak(this.audio);
    else if (this.travel && ["e", " ", "enter"].includes(k))
      this.visit(this.goal);
    else if (this.a.view === "study" && /^\d$/.test(k)) {
      const q = this.a.pending!;
      const tiles = taskFor(q).steps[q.index].build?.tiles;
      if (tiles?.includes(k)) this.study("tile", String(tiles.indexOf(k)));
      else
        this.t.hud
          .querySelectorAll<HTMLButtonElement>('[data-x^="l:option:"]')
          [+k - 1]?.click();
    } else if (!this.travel && k === "enter")
      this.t.hud
        .querySelector<HTMLButtonElement>(
          'button.primary:not([disabled]), [data-x="l:next"], [data-x="l:check"]',
        )
        ?.click();
  }
  get bond() {
    return this.a.bonds[this.a.pet] || 0;
  }
  get friend() {
    return this.a.pet === "pup"
      ? this.t.r.name
      : crew[this.a.pet][+this.a.evolved.includes(this.a.pet)];
  }
  get shield() {
    return (
      +this.a.gear.includes("Heart clasp") +
      +this.m.hidden +
      Math.min(4, this.m.boost) +
      Math.min(4, 2 * this.m.attempts)
    );
  }
  interact(id: string) {
    const z = this.z,
      a = this.a,
      m = this.m;
    this.path = [];
    this.to = "";
    this.walking = false;
    if (id === "rescue" && this.rescue && m.done && !m.safe && !m.escort) {
      this.page("rescue");
      return;
    }
    if (id === "npc") {
      if (m.escort && this.rescue && !m.safe) {
        m.escort = false;
        m.safe = true;
        reward(this.s, "rescue-" + this.i, 60, 30);
        sound.fx("win");
        this.page("homecoming");
        return;
      }
      this.a.focus = this.i;
      this.page(m.phase === "intro" ? "brief" : "book");
      return;
    }
    if (id.startsWith("item") && m.phase === "search") {
      const value = Number(id.slice(-1));
      if (!m.items.includes(value)) {
        m.items.push(value);
        sound.fx("coin");
        this.flash = this.time + 380;
        this.toast(m.items.length + " of 3 · " + z.find);
      }
      if (m.items.length >= 3) m.phase = "flip";
    } else if (id === "hinge") {
      if (m.phase === "flip") this.math(this.storyCode(0), "hinge");
      else this.toast(m.phase === "search" ? this.prompt : "The gate is open.");
    } else if (id === "arcade") {
      this.page("game");
      return;
    } else if (id === "foe") {
      if (m.phase === "game") {
        this.toast(z.mission);
      } else {
        this.fight();
        return;
      }
    } else if (id === "secret" && !m.hidden) {
      m.hidden = true;
      reward(this.s, "hidden" + this.i, 40, 25);
      sound.fx("win");
      this.page("treasure");
      return;
    } else if (id === "exit") {
      if (this.i === 17) this.page("festival");
      else this.goto(this.i + 1);
      return;
    } else if (id === "order" && a.route) {
      if (a.trail.length) this.math(a.trail[0], "dispatch");
      else this.math(route(this.b, a.route).code, "trail");
      return;
    }
    this.draw();
  }
  storyCode(offset: number) {
    const list = chaptersFor(this.i);
    const n =
      offset === 0
        ? 0
        : offset === 1
          ? Math.floor(list.length / 2)
          : list.length - 1;
    return route(this.b, list[n]).code;
  }
  play() {
    if (this.arcade) return;
    this.hush();
    const host = document.createElement("div");
    host.style.cssText =
      "position:absolute;inset:0;z-index:120;pointer-events:auto;";
    this.t.hud.replaceChildren();
    this.t.root.appendChild(host);
    const finish = (won: boolean) => {
      this.arcade?.destroy();
      this.arcade = undefined;
      host.remove();
      if (won) {
        const m = this.m;
        m.replays++;
        sound.fx("win");
        if (!this.a.route && m.phase === "game") {
          this.math(this.storyCode(1), "post");
          return;
        }
        if (m.boost < 4) m.boost++;
        this.toast(
          m.boost === 4
            ? "Your shields are full!"
            : "Your friend earned a shield!",
        );
      }
      this.world();
    };
    this.arcade = new Arcade(
      host,
      this.i,
      this.a.pet,
      this.s.slow,
      () => finish(true),
      () => finish(false),
      (s) => this.speak(s),
    );
  }
  fight() {
    const m = this.m;
    if (
      !m.fight ||
      (m.fight.won && m.phase === "open" && this.a.view !== "fight")
    ) {
      this.s.bossTrack = nextBossTrack(this.s.bossTrack);
      m.fight = duel.start(
        this.i,
        this.a.pet,
        this.t.level,
        this.shield + Number(this.a.evolved.includes(this.a.pet)),
      );
    }
    this.page("fight");
  }
  guardian(value: string) {
    const m = this.m,
      f = m.fight!;
    const action = duel.act(f, value, this.t.r);
    if (this.team.includes(f.pet)) this.a.pet = f.pet;
    if (action === "power") {
      this.math(this.storyCode(2), "battle");
      return;
    }
    if (action === "win") {
      if (!m.done) {
        const z = this.z;
        m.phase = "open";
        m.done = true;
        if (z.join && !this.team.includes(z.join)) this.a.team.push(z.join);
        reward(this.s, "guardian" + this.i, 220, 65);
        this.a.bonds[this.a.pet] = this.bond + 3;
        if (!this.a.gear.includes(z.reward)) this.a.gear.push(z.reward);
        sound.fx("win");
        this.page("won");
      } else {
        m.fight = undefined;
        this.toast("You won the rematch!");
        this.world();
      }
      return;
    }
    if (action === "leave") {
      this.world();
      return;
    }
    if (action === "retry") {
      m.attempts++;
      this.s.bossTrack = nextBossTrack(this.s.bossTrack);
      m.fight = duel.start(
        this.i,
        this.a.pet,
        this.t.level,
        this.shield + Number(this.a.evolved.includes(this.a.pet)),
        f.charge,
      );
    }
    this.page("fight");
  }

  math(code: string, job: Job) {
    const a = this.a;
    if (!keys[code]) return;
    const key = job + "_" + code;
    a.pending =
      a.drafts[key] || openTask(this.b, code, job, this.t.g.j.problems.answered);
    a.from = a.view;
    a.highlight = code;
    a.focus = keys[code].adventure - 3;
    this.page("study");
  }
  study(cmd: string, val = "") {
    const a = this.a,
      s = a.pending;
    if (!s) return;
    const task = taskFor(s),
      x = task.steps[s.index],
      i = +val,
      m = this.m;
    const local = s.job === "battle",
      cache = s.job + "_" + s.code;
    if (cmd === "back") {
      if (s.complete) return;
      if (local) {
        this.page("break");
        return;
      }
      a.drafts[cache] = s;
      a.pending = undefined;
      this.page(a.from);
      return;
    }
    if (cmd === "say") {
      this.speak(label(x.labels?.[i] ?? x.options[i]));
      return;
    }
    if (cmd === "hear") {
      this.speak(x.hear || x.ask);
      return;
    }
    if (cmd === "next") {
      if (!s.complete) return;
      if (nextStep(s, task)) {
        this.draw();
        return;
      }
      const e = logTask(this.b, s, this.t.session, Date.now());
      a.pending = undefined;
      delete a.drafts[cache];
      if (!e) {
        this.world();
        return;
      }
      const l = keys[s.code].lesson,
        r = route(this.b, l);
      if (
        groups[l].every((k) => status(this.b[k]) === "Mastered") &&
        !a.badges.includes(l)
      )
        a.badges.push(l);
      this.s.xp += 10;
      this.s.coins += a.gear.includes("Leaf crown") ? 5 : 3;
      a.bonds[a.pet] = this.bond + 1;
      sound.fx("win");
      if (s.job === "hinge") {
        m.phase = "game";
        this.flash = this.time + 1050;
        this.toast("The gate swung open!");
        sound.fx("flip");
        this.world();
        return;
      }
      if (s.job === "post") {
        m.phase = "duel";
        m.boost++;
        this.toast("You earned a shield!");
        this.world();
        return;
      }
      if (local) {
        this.guardian("charged");
        return;
      }
      if (s.job === "dispatch") {
        a.order++;
        a.trail.shift();
        if (!a.trail.length) {
          a.route = "";
          a.bonus++;
          reward(this.s, "dispatch-" + a.bonus, 35, 15);
          this.page("mailDone");
        } else {
          a.route = keys[a.trail[0]].lesson;
          this.toast("Mail delivered!");
          this.world();
        }
        return;
      }
      if (s.job === "trail") {
        a.order++;
        m.boost = Math.min(4, m.boost + 1);
        if (r.finished) {
          reward(this.s, "task" + l, 45, 20);
          a.route = "";
          this.page("orderDone");
        } else if (a.order % 3 === 0) {
          this.page("errandBreak");
        } else {
          this.toast(
            e.ind
              ? "Delivered! You earned coins."
              : "Delivery made! We’ll try another one later.",
          );
          this.world();
        }
        return;
      }
      if (s.job === "prerequisite" && a.name) {
        const target = a.name;
        a.name = "";
        this.math(target, "review");
        return;
      }
      if (r.finished) reward(this.s, "task" + l, 45, 20);
      this.page("worked");
      return;
    }
    if (s.complete) return;
    if (cmd === "tile" && x.build && s.tiles.length < x.build.size)
      s.tiles.push(x.build.tiles[i]);
    if (cmd === "clear") s.tiles = [];
    if (cmd === "undo") s.tiles.pop();
    if (cmd === "plus" && x.fill)
      s.count = Math.min(x.fill.capacity, s.count + 1);
    if (cmd === "minus" && x.fill) s.count = Math.max(0, s.count - 1);
    if (cmd === "hint") {
      s.tips.push("Hint · " + x.coach);
      s.help++;
      s.hint = x.coach;
      s.showExample = false;
    }
    if (cmd === "example") {
      s.tips.push("Example · " + task.example);
      s.help++;
      s.showExample = !s.showExample;
    }
    if (cmd === "show") explain(s, x);
    if (cmd === "option" || cmd === "check") {
      if (check(s, x, cmd === "option" ? i : -1)) {
        if (s.index === task.steps.length - 1)
          this.t.g.j.problems.remember(digest(make(s.code, s.seed)));
        sound.fx("win");
      } else if (local && m.fight) {
        duel.act(m.fight, "miss");
        if (m.fight.lost) {
          a.drafts[cache] = s;
          a.pending = undefined;
          this.page("fight");
          return;
        }
        this.flash = this.time + 640;
        s.hint = "You lost a turn. " + s.hint;
      } else sound.fx("move");
    } else sound.fx("tap");
    this.draw();
  }
  act(action: string) {
    const [prefix, id, val] = action.split(":"),
      i = +val,
      a = this.a,
      m = this.m;
    if (prefix === "read") {
      this.speak(this.audio);
      return;
    }
    if (prefix === "g") {
      this.guardian(id);
      return;
    }
    if (prefix === "l") {
      this.study(id, val);
      return;
    }
    if (prefix !== "v") return;
    sound.fx("tap");
    switch (id) {
      case "toggle":
        if (val === "slow") this.s.slow = !this.s.slow;
        else sound.change(val as keyof typeof pref);
        break;
      case "go":
        this.goto(i);
        return;
      case "leave":
        this.exit(action.split(":").slice(2).join(":"));
        return;
      case "home":
        this.t.save();
        this.t.hud.classList.remove("valley");
        this.hush();
        this.t.leave("title");
        return;
      case "accept":
        m.phase = "search";
        this.world();
        return;
      case "track":
        this.visit(val || this.goal);
        return;
      case "start":
        this.play();
        return;
      case "old":
        this.exit("lesson:" + i);
        return;
      case "back":
        if (!this.enabled) {
          this.exit("menu");
          return;
        }
        this.world();
        return;
      case "resume":
        if (a.pending) this.page("study");
        else this.world();
        return;
      case "mail": {
        const jobs = dispatch(this.b);
        if (jobs.length < 3 || !this.enabled) return;
        a.trail = jobs;
        a.route = keys[jobs[0]].lesson;
        this.world();
        return;
      }
      case "helpPet": {
        const q = this.rescue;
        if (
          !q ||
          !this.team.includes(q.helper) ||
          !m.done ||
          m.safe ||
          m.escort
        )
          return;
        a.pet = q.helper;
        m.escort = true;
        this.flash = this.time + 950;
        sound.fx("flip");
        this.world();
        return;
      }
      case "weave":
        if (this.leaves >= 2 && !a.gear.includes("Leaf crown")) {
          a.gear.push("Leaf crown");
          sound.fx("equip");
        }
        break;
      case "walk":
        a.trail = [];
        a.route = "";
        this.world();
        return;
      case "take":
        if (!this.enabled || +val.slice(0, 2) - 3 > this.limit) return;
        if (this.i !== +val.slice(0, 2) - 3) this.goto(+val.slice(0, 2) - 3);
        a.trail = [];
        a.route = val;
        this.world();
        return;
      case "focus":
        a.focus = i;
        this.page("book");
        return;
      case "board":
        a.focus = this.i;
        this.page("book");
        return;
      case "job":
        a.highlight = val;
        this.page("detail");
        return;
      case "math":
        this.math(val, "practice");
        return;
      case "review":
        this.math(val, "review");
        return;
      case "prior":
        a.name = val;
        this.math(prior(val), "prerequisite");
        return;
      case "friend":
        a.pet = val;
        break;
      case "evolve":
        if (this.bond >= 10 && !a.evolved.includes(a.pet)) {
          a.evolved.push(a.pet);
          const r = this.t.r;
          if (r.done && a.pet === r.starter)
            r.longWay = { beat: "trainOut", ...r.longWay, choice: "grow" };
          sound.fx("win");
        }
        break;
      case "buy": {
        const [title, cost] = shop[i];
        if (!a.gear.includes(title) && this.s.coins >= cost) {
          this.s.coins -= cost;
          a.gear.push(title);
          sound.fx("equip");
        }
        break;
      }
      case "again":
        this.math(route(this.b, keys[a.highlight].lesson).code, "practice");
        return;
      case "next":
        if (this.i === 17) this.page("festival");
        else this.goto(this.i + 1);
        return;
      default:
        this.page(id);
        return;
    }
    this.draw();
  }
  panel(title: string, body: string, back = "back") {
    return `<div class="vshade"><section class="vpanel" role="dialog" aria-label="${esc(title)}"><header>${hub(back, "‹", "circle")}<h2>${title}</h2>${reader()}</header><div class="vpaper">${body}</div></section></div>`;
  }
  talk(portrait: string, title: string, line: string, buttons: string) {
    this.audio = line;
    return `<div class="vstory">${pic(portrait)}<section><h2>${title}</h2><p>${line}</p>${row(reader() + buttons)}</section></div>`;
  }
  mailButton() {
    return this.enabled && dispatch(this.b).length === 3
      ? row(
          hub(
            "mail",
            icon("bag") + "Mail run · 3 mixed jobs · +15 coins",
            "teal",
          ),
        )
      : "";
  }
  board() {
    const a = this.a,
      focus = a.focus,
      allJobs = chaptersFor(focus);
    const line =
      "Pick a job. Follow the bags to make deliveries, or tap Try to practice here.";
    this.audio = line;
    return this.panel(
      valley[focus].area,
      `<p>${line}</p>${this.mailButton()}${allJobs
        .map((l) => {
          const r = route(this.b, l),
            ready = focus <= this.limit;
          return `<div class="vlist"><div class="vflex">${icon(r.finished ? "medal" : "bag")}<div><h3>${rewardText(l)}</h3><small>${l} · ${r.finished ? "Route finished" : r.done + " of " + r.quota + " tasks · Work on your own to finish early"}${a.badges.includes(l) ? " · Mastery badge" : ""}</small></div>${ready ? hub("take:" + l, "On the trail", "primary") : ""}</div>
 ${groups[l].map((k) => `<div class="vline"><div><b>${k} · ${esc(keys[k].name)}</b><small>${status(this.b[k])}</small></div>${hub("job:" + k, "Details") + hub("math:" + k, "Try", "teal")}</div>`).join("")}</div>`;
        })
        .join("")}`,
      "catalog",
    );
  }
  details() {
    const k = this.a.highlight,
      r = keys[k],
      sc = this.b[k];
    this.audio = "Here’s what you’ve tried. You can try another one.";
    return this.panel(
      k + " · " + esc(r.name),
      `<p>${r.id} · ${r.lesson} · ${r.standards.join(" / ") || "Additional practice"}</p>
 <p>${status(sc)} · ${sc?.alone || 0} independent · ${sc?.total || 0} completed${sc?.best ? " · Mastery earned" : ""}</p>
 ${row(big("math:" + k, "Try a fresh task") + (prior(k) ? hub("prior:" + k, "Warm up with " + prior(k)) : ""))}
 ${
   sc?.rows
     .slice()
     .reverse()
     .map((e) => {
       const task = taskFor({
         code: k,
         seed: e.seed,
         challenge: e.form.includes(" · check a claim"),
       } as Study);
       return `<div class="vlist"><b>${new Date(e.at).toLocaleDateString()} · ${e.ind ? "Independent" : "With help"} · ${e.where}</b><p>${esc(task.steps.map((x) => x.ask).join(" "))}</p>
 <small>${esc(e.form)} · ${e.help} hints or examples · ${Math.ceil(e.ms / 1000)} seconds${e.transfer ? " · New application" : ""}</small>
 <p>${esc(e.attempts.join(" / "))}</p>${e.tips?.length ? "<details><summary>What the tutor showed</summary>" + e.tips.map((x) => "<p>" + esc(x) + "</p>").join("") + "</details>" : ""}</div>`;
     })
     .join("") || ""
 }`,
      "book",
    );
  }
  progress() {
    const a = this.a,
      sc = Object.values(this.b),
      pending = due(this.b),
      old = [...this.t.baseRows(), ...this.s.book].filter((r) => !r.example);
    const total = sc.reduce((s, x) => s + x.total, old.length),
      alone = sc.reduce(
        (s, x) => s + x.alone,
        old.filter((r) => r.strategy).length,
      );
    const mastered = all.filter(
      (x) => status(this.b[x.code]) === "Mastered",
    ).length;
    const finished =
      ids.filter((l) => route(this.b, l).finished).length +
      lessons.filter(
        (v, l) =>
          this.s.cursor[l] >= v.length || pathway(this.s.book, l).complete,
      ).length;
    const count =
      sc.filter((r) => r.total).length + new Set(old.map((r) => r.ref)).size;
    this.audio =
      "Pick a place to see your jobs. You can go back to any skill you want to practice.";
    return this.panel(
      "Your field guide",
      `<div class="vsummary">${this.trial ? "<b>Preview · Separate save</b>" : ""}
 <h3>${count} of 357 skills tried</h3><progress value="${count}" max="357"></progress>
 <small>${finished} of 118 lesson routes complete</small><small>${alone} independent demonstrations in ${total} tasks · ${this.s.badges.length + a.badges.length} lesson badges earned</small>
 <small>${mastered} mastered skills on trails 3–20 · First two adventures use lesson badges.</small>
 ${row(hub("leave:report", "Opening report") + hub("reviewList", "Follow-up jobs · " + pending.length, "primary"))}</div>
 <details><summary>How this works</summary><p>Each new lesson has a route and individual skill practice. Two independent examples per skill and at least five total can shorten a route. Assisted work counts for travel. Each skill needs four independent successes among five distinct tasks for proficiency. Mastery takes six of seven, a new application, and a different problem in a later session after 24 hours. Reviews are due after 1, 7, 21 and 42 days. Only independent work earns mastery badges.</p></details>
 <details><summary>Practice a Millbrook or railway skill</summary>${refs.map((list, index) => "<h3>" + objectives[index] + "</h3>" + row(list.map((k) => hub("leave:single:" + k, k + " · " + old.filter((x) => x.ref === k && x.strategy).length + " on your own")).join(""))).join("")}</details>
 <div class="vchap">${chapters
   .map((title, j) => {
     const list = chaptersFor(j - 2);
     return hub(
       j < 2 ? "leave:orders" : "focus:" + (j - 2),
       `<span>${j + 1}. ${title}<small>${j < 2 ? (j === 0 ? 2 : 4) + " lessons · Deliveries" : list.filter((l) => route(this.b, l).finished).length + " / " + list.length + " routes complete"}</small></span>›`,
     );
   })
   .join("")}</div>`,
      this.enabled ? "menu" : "back",
    );
  }
  screen() {
    const a = this.a,
      m = this.m,
      z = this.z,
      i = this.i;
    const buttons = hub("back", "Back to the trail");
    const find = due(this.b),
      lead = find[0];
    this.audio = this.prompt;
    switch (a.view) {
      case "brief":
        return this.talk(
          z.who,
          names[z.who],
          z.intro,
          big("accept", "I’ll help") + hub("map", "Map"),
        );
      case "treasure":
        return this.talk(
          "treasure",
          "A hidden chest!",
          "You found 25 coins and a shield. The shield will protect you in this part of the valley.",
          big("back", "Take it"),
        );
      case "game":
        this.audio = z.mission;
        return this.talk(
          a.pet,
          this.friend,
          z.mission,
          big("start", "Play") + buttons,
        );
      case "fight":
        this.audio = m.fight!.log;
        return duel.display(m.fight!, this.t.hero, this.team, this.t.r);
      case "break":
        this.audio = "The fight is paused.";
        return this.panel(
          "Take a break",
          row(big("resume", "Keep playing") + hub("home", "Save & quit")),
          "resume",
        );
      case "rescue": {
        const q = this.rescue!;
        const ready = this.team.includes(q.helper);
        return this.talk(
          q.baby,
          "Can you help?",
          q.trouble + (ready ? "" : " " + rescueHint(q)),
          (ready
            ? big("helpPet", q.action)
            : hub("map", "Find " + crew[q.helper][0])) + buttons,
        );
      }
      case "homecoming":
        return this.talk(
          this.rescue!.baby,
          "You earned a golden leaf!",
          this.rescue!.reunion +
            " Take two leaves to the outfitters to make a crown.",
          big("back", "Keep exploring") + hub("gear", "Outfitters"),
        );
      case "mailDone":
        return this.talk(
          "bag",
          "You delivered all three bags!",
          "Your friends sent you 15 extra coins.",
          big("back", "Keep exploring") + hub("catalog", "Field guide"),
        );
      case "errandBreak":
        return this.talk(
          a.pet,
          "Three more deliveries!",
          "Want to play a game before we take the next bag?",
          big("back", "Keep delivering") +
            hub("start", "Play a game") +
            hub("walk", "Follow the story"),
        );
      case "won": {
        const job = chaptersFor(i).find((l) => !route(this.b, l).finished);
        return this.talk(
          z.join || "medal",
          z.reward + " earned",
          z.close,
          big("back", i === 17 ? "Meet the town" : "Explore") +
            (job
              ? hub("take:" + job, "Help out · " + rewardText(job))
              : hub("team", "Friends")) +
            big("next", i === 17 ? "Celebrate" : valley[i + 1].area),
        );
      }
      case "orderDone":
      case "worked": {
        const k = a.highlight,
          sc = this.b[k],
          l = keys[k].lesson;
        const msg = sc.rows.at(-1)?.ind
          ? "You did that on your own."
          : "You got it with help. Let’s try another one later.";
        const job = chaptersFor(a.focus).find(
          (id) => !route(this.b, id).finished,
        );
        const more =
          a.view === "orderDone"
            ? job
              ? big("take:" + job, rewardText(job))
              : big("next", i === 17 ? "Celebrate" : "Next trail")
            : big("again", "Next job");
        return this.talk(
          a.pet,
          a.view === "orderDone" ? "Delivery complete!" : rewardText(l),
          msg,
          more + hub("book", "Pick a skill") + buttons,
        );
      }
      case "festival":
        this.audio =
          "The valley is open! All your friends are back in Millbrook.";
        return this.panel(
          "The Heart of Millbrook",
          `<div class="vfest"><div>${this.team.map((k) => pic(k)).join("")}</div><h2>${this.audio}</h2><p>${Object.values(a.sites).filter((x) => x.done).length + (this.trial ? 0 : 2)} trails cleared${this.trial ? " in preview" : ""} · ${this.s.xp} XP in the valley</p></div>${row(big("map", "Visit your friends") + hub("catalog", "Field guide") + hub("leave:mill", "Ranger Lodge"))}`,
        );
      case "study": {
        const s = a.pending!,
          task = taskFor(s),
          x = task.steps[s.index];
        const topic =
          s.job === "hinge"
            ? z.hinge
            : s.job === "post"
              ? "Get a shield"
              : s.job === "battle"
                ? "Power your glove"
                : rewardText(keys[s.code].lesson);
        this.audio =
          s.complete || s.showDemo
            ? x.worked
            : s.showExample
              ? task.example
              : s.hint || [x.ask, x.say].filter(Boolean).join(" ");
        return studyView({
          ...s,
          task,
          pet: a.pet,
          context: topic,
          hp: s.job === "battle" ? m.fight?.hp : undefined,
        });
      }
      case "detail":
        return this.details();
      case "board":
        a.focus = i;
        return this.board();
      case "book":
        return this.board();
      case "catalog":
        return this.progress();
      case "reviewList":
        this.audio = lead
          ? "Your friends saved a job for you. Give it a try."
          : "Nothing is due yet. Come back another day.";
        return this.panel(
          "Follow-up jobs",
          `<p>${this.audio}</p>${this.mailButton()}${find.map((k) => `<div class="vlist"><h3>${esc(keys[k].name)}</h3><small>${k} · ${this.b[k].rows.at(-1)?.ind ? "Time for a fresh check" : "Let’s try it again"}</small>${row(big("review:" + k, "Try it") + (prior(k) ? hub("prior:" + k, "Warm up first") : ""))}</div>`).join("")}${row(hub("leave:orders", "Millbrook deliveries"))}`,
          "catalog",
        );
      case "map":
        this.audio = "Pick a place to visit.";
        return this.panel(
          "Millbrook Valley",
          `<div class="vmap">${chapters
            .map((title, j) => {
              const open = j <= this.limit + 2;
              return hub(
                j === 0
                  ? "leave:mill"
                  : j === 1
                    ? "leave:railway"
                    : "go:" + (j - 2),
                `<img src="${image(j === 0 ? "village" : j === 1 ? "east" : "land" + (j - 2))}" alt=""><span><small>${j + 1} · ${j < 2 ? "Millbrook" : valley[j - 2].area}</small>${title}${j > 1 && a.sites[j - 2]?.done ? (a.sites[j - 2]?.safe ? " ★" : calls.some((q) => q.at === j - 2) ? " ✓ · Help!" : " ✓") : ""}</span>`,
                j - 2 === i ? "here" : "",
                !open,
              );
            })
            .join("")}</div>`,
        );
      case "team":
        this.audio =
          "Pick a friend to walk with you. Finish ten jobs together to help your friend grow.";
        return this.panel(
          "Ranger team",
          `<p>${this.audio}</p>${row(a.evolved.includes(a.pet) ? "<b>★ " + this.friend + "</b>" : hub("evolve", "Help " + this.friend + " grow · " + Math.min(this.bond, 10) + "/10", "primary", this.bond < 10))}<div class="vchap">${this.team.map((k) => hub("friend:" + k, icon(k) + "<span>" + crew[k][+a.evolved.includes(k)] + "<small>" + crew[k][2] + " · " + crew[k][3] + "</small></span>", k === a.pet ? "selected" : "")).join("")}</div>`,
        );
      case "gear":
        this.audio = "Choose some gear for the trail.";
        return this.panel(
          "Outfitters · " + this.s.coins + " coins",
          `<div class="vlist"><h3>Golden leaves · ${this.leaves} of 6</h3><p>Find little animals that need help on the trails you cleared. Weave two leaves into a crown to earn two extra coins on each new job.</p>${hub("weave", a.gear.includes("Leaf crown") ? "Crown equipped" : "Make a leaf crown", "primary", this.leaves < 2 || a.gear.includes("Leaf crown"))}</div>` +
            shop
              .map(
                ([n, c, d], i) =>
                  `<div class="vlist"><div class="vflex"><span>${n}<small>${d}</small></span>${hub("buy:" + i, a.gear.includes(n) ? "Equipped" : c + " coins", "primary", a.gear.includes(n) || this.s.coins < c)}</div></div>`,
              )
              .join("") +
            "<p>" +
            a.gear.join(" · ") +
            "</p>",
          "menu",
        );
      case "menu":
        this.audio = "Where would you like to go?";
        return this.panel(
          "Ranger pack",
          `<div class="vflex">${icon(this.t.hero + "0")}<div>Level ${this.t.level} · ${this.t.xp} XP<small>${this.s.coins} coins · ${a.gear.length} keepsakes and upgrades</small></div>${icon(a.pet)}</div>
 <div class="vchap">${hub("map", "Valley map") + hub("team", "Friends") + hub("gear", "Outfitters") + hub("catalog", "Learning report") + hub("reviewList", "Review · " + find.length) + hub("leave:orders", "Deliveries") + hub("leave", "Back to Millbrook") + hub("home", "Save & quit")}</div>
 ${row(
   [
     ["voice", "Read new lines"],
     ["music", "Music"],
     ["effects", "Sounds"],
     ["motion", "Motion"],
     ["slow", "Slow play"],
   ]
     .map(([k, v]) =>
       hub(
         "toggle:" + k,
         v +
           " · " +
           ((k === "slow" ? this.s.slow : pref[k as keyof typeof pref])
             ? "on"
             : "off"),
       ),
     )
     .join(""),
 )}`,
        );
      default: {
        const guide = a.route
          ? hub("walk", "Follow story")
          : hub("board", icon("book") + "Jobs");
        return `<div class="vtop">${hub("map", icon("compass") + "<span><small>Trail " + (i + 3) + (this.trial ? " · Preview" : "") + "</small>" + z.area + "</span>", "vplace")}<div>${guide}${hub("team", icon(a.pet), "circle")}${hub("menu", icon("bag"), "circle")}</div></div>
 <div class="vtargets">${this.nodes.map((n) => hub("track:" + n.id, n.label || "★", "vnode" + (n.hot ? " hot" : "") + (n.label ? "" : " bare"))).join("")}</div>
 <div class="vfoot">${reader()}${big("track", this.prompt + (m.phase === "search" && !a.route ? "　" + m.items.length + "/3" : ""))}${lead ? hub("reviewList", "Review") : ""}</div>`;
      }
    }
  }

  draw() {
    const t = this.t,
      a = this.a;
    if (this.arcade) return;
    if (this.pause) {
      t.keys.clear();
      this.path = [];
      this.to = "";
    }
    if (
      (a.view === "study" && !a.pending) ||
      (a.view === "fight" && !this.m.fight)
    )
      a.view = "";
    const saved = t.hud.querySelector(".vpaper, .lesson-mask")?.scrollTop || 0;
    const prev = t.hud.dataset.view;
    const focus = (document.activeElement as HTMLElement)?.dataset.x;
    t.hud.dataset.view = a.view;
    t.hud.classList.add("valley");
    t.hud.style.setProperty("--tint", this.z.tint);
    t.hud.innerHTML = this.screen();
    const p = t.hud.querySelector(".vpaper, .lesson-mask");
    const sameStep = a.view !== "study" ||
      (!a.pending?.complete && Number(t.hud.dataset.part) === a.pending?.index);
    if (prev === a.view && p && sameStep) p.scrollTop = saved;
    if (t.quick && focus)
      t.hud
        .querySelector<HTMLButtonElement>('[data-x="' + focus + '"]')
        ?.focus({ preventScroll: true });
    if (this.audio !== this.lastVoice) {
      this.hush();
      document.getElementById("live")!.textContent = this.audio;
      this.speak(this.audio, true);
      this.lastVoice = this.audio;
    }
    if (a.view === "study") {
      const s = a.pending!;
      t.hud.dataset.ref = s.code;
      t.hud.dataset.seed = String(s.seed);
      t.hud.dataset.level = s.challenge ? "1" : "0";
      t.hud.dataset.part = String(s.index);
      if (s.job === "battle" && this.flash > this.time && s.hint && !s.complete)
        t.hud.insertAdjacentHTML(
          "beforeend",
          '<div class="xhit">' +
            pic("f" + this.i) +
            "<b>Lost a turn!</b></div>",
        );
    }
    t.save();
  }
  move(dt: number) {
    const a = this.a,
      k = this.t.keys,
      p = pos(a.x, a.y);
    const x =
        +(k.has("arrowright") || k.has("d")) -
        +(k.has("arrowleft") || k.has("a")),
      y =
        +(k.has("arrowdown") || k.has("s")) - +(k.has("arrowup") || k.has("w"));
    if (x || y) this.walk(a.x + x * 45, a.y + y * 45);
    const speed =
      (k.has("shift") ? 0.78 : 0.53) *
      (a.gear.includes("Trail boots") ? 1.23 : 1);
    advance(p, this.path, dt * speed);
    const dx = p.x - a.x,
      dy = p.z - a.y;
    this.walking = Math.abs(dx) + Math.abs(dy) > 0.04;
    advance(this.mate, [outerPlace(this.mate, this.pet, p)], dt * speed * 1.35);
    if (this.walking) {
      a.x = p.x;
      a.y = p.z;
      this.steps += dt;
      this.dir = Math.abs(dx) > Math.abs(dy) * 0.7 ? 4 : dy < 0 ? 8 : 0;
      this.flip = this.dir === 4 && dx < 0;
      const d = Math.hypot(p.x - this.pet.x, p.z - this.pet.z);
      if (d > 93) advance(this.pet, [p], Math.min(d - 93, dt * speed * 1.3));
      if (this.time - this.last > 980) {
        this.last = this.time;
        this.t.save();
      }
    }
    if (!this.path.length && this.to) {
      const id = this.to,
        n = this.nodes.find((n) => n.id === id);
      this.to = "";
      if (n && Math.hypot(n.x - p.x, n.y - p.z) < 125) this.interact(id);
      else this.toast("Open the gate first.");
    }
  }
  tick(w: number, h: number, dt: number) {
    const t = this.t,
      c = t.ctx,
      a = this.a,
      m = this.m;
    this.time += dt;
    if (this.travel && !this.arcade) this.move(dt);
    else if (a.view === "study" && a.pending) a.pending.ms += dt;
    sound.step(rangeMusic(a, this.z.area, !!this.arcade, this.s.bossTrack), 1, !!t.swipe);
    const frame = pref.motion ? this.time * 0.001 : 0;
    const k =
      Math.max(w / 1536, h / 1024) * (!this.pause && w / h > 1 ? 1.08 : 1);
    const x = clamp((this.pause ? 768 : a.x) - w / (2 * k), 0, 1536 - w / k);
    const y = clamp(
      (this.pause ? 554 : a.y - 120) - h / (2 * k),
      0,
      1024 - h / k,
    );
    this.camera = { x, y, k };
    c.save();
    c.scale(k, k);
    c.translate(-x, -y);
    const bg = t.art("land" + (a.view === "festival" ? 17 : this.i));
    if (bg.naturalWidth) c.drawImage(bg, 0, 0, 1536, 1024);
    if (!this.pause) {
      const reversed = this.i % 2 === 1;
      c.save();
      if (reversed) {
        c.translate(1536, 0);
        c.scale(-1, 1);
      }
      const open = ["game", "duel", "open"].includes(m.phase);
      gate(
        c,
        this.i,
        open,
        frame,
        open && pref.motion
          ? clamp(1 - (this.flash - this.time) / 1100, 0, 1)
          : 1,
      );
      c.restore();
      if (this.path.length) {
        c.strokeStyle = "#fff5aa";
        c.lineWidth = 4;
        const to = this.path.at(-1)!;
        c.beginPath();
        c.ellipse(to.x, to.z, 24, 11, 0, 0, 7);
        c.stroke();
      }
      const list = this.nodes;
      const activeHero =
        t.hero +
        (this.dir + (this.walking ? Math.floor(this.steps / 94) % 4 : 0));
      const actors = [
        ...list,
        { id: "hero", label: "", art: activeHero, x: a.x, y: a.y, h: 163 },
        {
          id: "pet",
          label: "",
          art: growthBonus(a.pet, this.t.r) ? "longway/" + a.pet : a.pet,
          x: this.pet.x,
          y: this.pet.z,
          h: a.evolved.includes(a.pet) ? 132 : 98,
        },
      ];
      if (this.s.east && a.pet !== "pup" && !this.i)
        actors.push({ id: "crumb", label: "", art: "opening/smile", x: a.x + 80, y: a.y + 40, h: 87 });
      if (this.s.east?.roster.includes("claw") && a.pet !== "claw" && !this.i)
        actors.push({ id: "claw-mate", label: "", art: "claw", x: this.mate.x, y: this.mate.z, h: 74 });
      if (this.m.escort && this.rescue)
        actors.push({
          id: "baby",
          label: "",
          art: this.rescue.baby,
          x: this.pet.x + (this.pet.x < a.x ? -53 : 53),
          y: this.pet.z + 18,
          h: 68,
        });
      const nodes = t.hud.querySelectorAll<HTMLElement>(".vnode");
      const boxes: { x: number; y: number; w: number }[] = [];
      for (const o of actors.sort((l, r) => l.y - r.y)) {
        const hero = o.id === "hero",
          pet = o.id === "pet",
          idx = list.indexOf(o);
        const item = o.id.startsWith("item"),
          bob = hero
            ? 0
            : Math.sin(
                frame * (item ? 4 : pet && this.walking ? 14 : 3) + o.x,
              ) * (item ? 8 : pet ? 5 : 2.5);
        if (item || (pet && a.evolved.includes(a.pet))) {
          const g = c.createRadialGradient(
            o.x,
            o.y - glowOffset,
            15,
            o.x,
            o.y - glowOffset,
            glowRadius,
          );
          g.addColorStop(0, "#fff18ed9");
          g.addColorStop(1, "#ffe13b00");
          c.fillStyle = g;
          c.fillRect(o.x - 95, o.y - 145, 190, 200);
        }
        if (item) {
          c.save();
          c.translate(o.x, o.y - 54 + bob);
          c.rotate(Math.sin(frame + o.x) * 0.13);
          c.fillStyle = "#fff5c8";
          c.strokeStyle = "#8a481d";
          c.lineWidth = 6;
          c.beginPath();
          c.arc(0, 0, 46, 0, 7);
          c.fill();
          c.stroke();
          const stamp = t.art("token" + this.i);
          if (stamp.naturalWidth) {
            const ratio =
              72 / Math.max(stamp.naturalWidth, stamp.naturalHeight);
            c.drawImage(
              stamp,
              (-stamp.naturalWidth * ratio) / 2,
              (-stamp.naturalHeight * ratio) / 2,
              stamp.naturalWidth * ratio,
              stamp.naturalHeight * ratio,
            );
          }
          c.restore();
        } else
          t.sprite(
            o.art,
            o.x,
            o.y + (pet ? bob : 0),
            o.h + (pet ? 0 : bob),
            hero ? this.flip : pet || o.id === "claw-mate" ? o.x > a.x : false,
          );
        if (pet && a.gear.includes("Leaf crown")) {
          c.save();
          c.translate(o.x, o.y - o.h - 10 + bob);
          c.beginPath();
          c.moveTo(-23, 0);
          c.lineTo(-28, -22);
          c.lineTo(-10, -11);
          c.lineTo(0, -29);
          c.lineTo(10, -11);
          c.lineTo(28, -22);
          c.lineTo(23, 0);
          c.closePath();
          c.lineWidth = 4;
          c.strokeStyle = "#62381a";
          c.fillStyle = "#ffc92a";
          c.stroke();
          c.fill();
          c.beginPath();
          c.arc(0, -9, 5, 0, 7);
          c.fillStyle = "#2fdca8";
          c.fill();
          c.restore();
        }
        const el = nodes[idx];
        if (el) {
          el.setAttribute(
            "aria-label",
            o.label ||
              (item
                ? "Pick up " + this.z.find
                : o.id === "secret"
                  ? "Check the bushes"
                  : "Gate"),
          );
          const nx = (o.x - x) * k,
            ny = (o.y - y) * k;
          const width = el.offsetWidth;
          let top = clamp(ny - (o.h + 9) * k - 42, 83, h - 143),
            center = clamp(nx, width / 2 + 5, w - width / 2 - 5);
          if (!o.label && !item) {
            top = ny - 70 * k;
            el.style.opacity = "0";
          }
          for (
            let i = 0;
            i < 3 &&
            boxes.some(
              (p) =>
                Math.abs(p.x - center) < (p.w + width) / 2 + 3 &&
                Math.abs(p.y - top) < 46,
            );
            i++
          )
            top += 49;
          el.style.visibility =
            nx < 0 || nx > w || ny < 20 || ny > h + 40 ? "hidden" : "visible";
          if (el.style.visibility === "visible" && o.label)
            boxes.push({ x: center, y: top, w: width });
          el.style.left = center + "px";
          el.style.top = top + "px";
        }
      }
    }
    if (pref.motion) {
      for (let i = 0; i < 34; i++) {
        const px = (i * 197 + frame * 20) % 1536,
          py = (i * 137 + frame * (16 + (i % 5))) % 1024;
        c.fillStyle = i % 3 ? "#ffeca69e" : "#fffddbc0";
        c.beginPath();
        c.ellipse(px, py, 4, 2.3, i + frame, 0, 7);
        c.fill();
      }
    }
    c.restore();
    if (!this.pause && this.until > this.time) {
      c.font = "22px Ranger, sans-serif";
      c.textAlign = "center";
      const size = c.measureText(this.msg).width + 47;
      c.fillStyle = "#16332feb";
      c.beginPath();
      c.roundRect((w - size) / 2, h * 0.2 - 32, size, 54, 22);
      c.fill();
      c.fillStyle = "#fff2c5";
      c.fillText(this.msg, w / 2, h * 0.2 + 3, w - 25);
    }
  }
}
const shop = [
  ["Heart clasp", 45, "Start each guardian fight with a shield."],
  ["Trail boots", 55, "Run faster on the new trails."],
] as const;

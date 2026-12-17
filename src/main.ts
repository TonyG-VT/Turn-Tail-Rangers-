import { prepareBlazetail } from "./portraits";
import { growthArt } from "./growth";
import { rampContact, type RescueFrame } from "./rescueStage";
import { LongWay } from "./longway";
import { EndingPlayer, endingArt } from "./endingPlayer";
import { OpeningPlayer } from "./openingPlayer";
import { cels } from "./openingStage";
import { millbrookMusic } from "./music";
import { Journey } from "./journey";
import { rescueNext } from "./rescue";
import { nextCue } from "./chapterStart";
import Phaser from "phaser";
import "./style.css";
import "./adventure.css";
import { Interface } from "./interface";
import {
  start,
  aim,
  rushing,
  retry,
  takeJacket,
  opening,
  missedTurn,
  missRisk,
  bellCue,
  lossCue,
  aimBrack,
  needsRefill,
  reflecting,
  flip,
  friends,
  strikeName,
  resolve,
  intent,
  type Hero,
  type Pet,
  type Route,
  type Fight,
} from "./battle";
import {
  navigation,
  pos,
  distance,
  advance,
  type Point,
  type Area,
} from "./navigation";
import { preferences as pref, image, sound, type Line } from "./sound";

type RescueMotion = Partial<RescueFrame> & {
  title?: string;
  detail?: string;
  caption?: Line;
  hud?: Fight;
  bounced?: boolean;
};

const clamp = Phaser.Math.Clamp;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const arc = (t: number) => Math.sin(Math.PI * t);
const ease = (t: number) => t * t * (3 - 2 * t);

const startPictures = [
  "nell",
  "wave",
  "glove",
  "path",
  "shield",
  "treasure",
].map((name) => "start/" + name);
const preloadNames = [
  ...startPictures,
  ...endingArt,
  "ending/deck",
  ...cels.map((name) => "opening/" + name),
  "lodge",
  "bun",
  "pip",
  "pipready",
  "pipwin",
  "bison",
  "bisonup",
  "village",
  "bridge",
  "mill",
  "turtle",
  "runturtle",
  "backturtle",
  "bat",
  "runbat",
  "backbat",
  "runpup",
  "backpup",
  "ram",
  "f17",
  "ramup",
  "ramcharge",
  "parent",
  "badge",
  "lever",
  "basketlift",
  "beam",
  "wheel",
  "bell",
  ...["a", "b"].flatMap((c) => Array.from({ length: 16 }, (_, i) => c + i)),
  "arch",
  "base",
  "vineCurtain",
  "ramp",
  "fox",
  "backfox",
  "runfox",
  "bug",
  "charge",
  "wings",
  "wave",
  "nell",
  "pup",
  "crystal",
  "chest",
  "treasure",
  "basket",
  "spring",
  "mirror",
  "shield",
  "berry",
  "fire",
  "glove",
  "medal",
  ...Array.from({ length: 16 }, (_, i) => "h" + i),
];
type Mode =
  | "roam"
  | "talk"
  | "opening"
  | "plan"
  | "source"
  | "choose"
  | "busy"
  | "reward"
  | "lost"
  | "end"
  | "math"
  | "scene";
export type Spot = {
  id: string;
  name: string;
  p: Point;
  approach: Point;
  high: number;
};
type Sprite = Phaser.GameObjects.Image;
type Actor = { body: Sprite; shade: Phaser.GameObjects.Ellipse };
type Cue = {
  at: number;
  duration: number;
  tick: (t: number) => void;
  end: () => void;
};
const entry = () => pos(512, 641);
const arena = pos(1105, 506);
const pathMouth = pos(89, 386);
import { Trail } from "./trail";
export class Millbrook extends Phaser.Scene {
  trail!: Trail;
  ui!: Interface;
  prologue?: OpeningPlayer;
  ending?: EndingPlayer;
  private openingArt = new Map<string, HTMLCanvasElement>();
  private dialogueArt: HTMLImageElement[] = [];
  mode: Mode = "scene";
  j = new Journey(this);
  area: Area = "village";
  nav = navigation("village");
  avatar = entry();
  pet = pos(582, 662);
  path: Point[] = [];
  petPath: Point[] = [];
  keys = new Set<string>();
  pending = "";
  running = false;
  lastTap = -1;
  tap = pos(0, 0);
  timeNow = 0;
  dir = 0;
  left = false;
  petLeft = false;
  strides = 0;
  moving = false;
  cam = pos(514, 460);
  zoomNow = 1;
  first = true;
  viewW = 0;
  viewH = 0;
  active?: Cue;
  paused = false;
  inFight = false;
  line: Line = "start";
  stage = 0;
  fight = start();
  hero?: Hero;
  buddy?: Pet;
  glove = false;
  store = false;
  charm = false;
  gateReady = false;
  secret = false;
  berry = false;
  dock = false;
  jacket = false;
  lastRoute?: Route;
  seen = new Set<Route>();
  wins = 0;
  losses = 0;
  hint = true;
  assisted = false;
  mirrored = false;
  bg!: Sprite;
  heroArt!: Actor;
  fox!: Actor;
  nell!: Actor;
  bug!: Actor;
  objects: Record<string, Actor> = {};
  graph!: Phaser.GameObjects.Graphics;
  floor!: Phaser.GameObjects.Graphics;
  door!: Phaser.GameObjects.Graphics;
  panel!: Phaser.GameObjects.Container;
  pad!: Phaser.GameObjects.Container;
  mirror!: Phaser.GameObjects.Container;
  portal!: Sprite;
  vines!: Actor;
  cleared = false;
  effects: {
    x: number;
    z: number;
    age: number;
    life: number;
    dx: number;
    dy: number;
    size: number;
    color: number;
  }[] = [];
  lastFollow = 0;
  lastPet = pos(0, 0);
  movingPet = false;
  lastPress = 0;
  tracks: Point[] = [];
  preload() {
    sound.prepare();
    for (const key of preloadNames) this.load.image(key, image(key));
  }
  create() {
    prepareBlazetail(this.textures.get("longway/fox").getSourceImage() as HTMLImageElement);
    // The SVG overlays use image() URLs. Warm those exact URLs too,
    // even when Phaser made its own temporary URL for the same WebP.
    this.dialogueArt = startPictures.map((key) => {
      const pic = new Image();
      pic.src = image(key);
      void pic.decode().catch(() => {});
      return pic;
    });
    this.bg = this.add
      .image(0, 0, "village")
      .setOrigin(0, 0)
      .setDisplaySize(1536, 1024);
    this.floor = this.add.graphics().setDepth(20);
    this.door = this.add.graphics().setDepth(10);
    this.portal = this.add
      .image(1208, 341, "arch")
      .setDepth(30)
      .setOrigin(0.5, 1)
      .setDisplaySize(172, 202)
      .setVisible(false);
    this.vines = this.actor("vineCurtain", 136, 0);
    this.graph = this.add.graphics().setDepth(4000);
    this.heroArt = this.actor("h0", 106, 51);
    this.fox = this.actor("fox", 66, 46);
    this.bug = this.actor("bug", 124, 113);
    this.nell = this.actor("wave", 110, 58);
    for (const [k, name, h, w] of [
      ["parent", "parent", 111, 69],
      ["pip", "pip", 154, 75],
      ["bison", "bison", 125, 89],
      ["bun", "bun", 80, 53],
      ["award", "medal", 70, 44],
      ["bell", "bell", 74, 45],
      ["wheel", "wheel", 180, 0],
      ["lever", "lever", 48, 33],
      ["lift", "basketlift", 72, 46],
      ["beam", "beam", 44, 85],
      ["extra", "crystal", 36, 12],
      ["basket", "basket", 51, 44],
      ["chest", "chest", 49, 52],
      ["charm", "shield", 54, 0],
      ["crystal", "crystal", 58, 52],
      ["dock", "medal", 42, 22],
      ["pup", "pup", 73, 45],
      ["boost", "spring", 75, 81],
      ["reflect", "mirror", 108, 88],
    ] as const)
      this.objects[k] = this.actor(name, h, w);
    this.panel = this.platform(1235, 526, 176);
    this.pad = this.platform(939, 535, 114);
    this.mirror = this.platform(1041, 487, 89);
    this.trail = new Trail(this);
    this.ui = new Interface(this);
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        this.prologue?.pause();
        this.ending?.pause();
      }
    });
    this.j.boot();
    this.ui.render();
    // A loaded WebP can still decode on the first draw at each zoom.
    // Rasterize once at native resolution while the title is on screen.
    // Reuse those surfaces across cuts, then release them at the picker.
    for (const key of [
      ...cels.map((n) => "opening/" + n),
      "lever",
      "wheel",
      "beam",
    ]) {
      const source = this.textures
        .get(key)
        .getSourceImage() as HTMLImageElement;
      const sheet = document.createElement("canvas");
      sheet.width = source.width;
      sheet.height = source.height;
      const ctx = sheet.getContext("2d");
      if (!ctx) continue;
      ctx.drawImage(source, 0, 0);
      this.openingArt.set(key, sheet);
    }
    this.game.canvas.addEventListener("pointerdown", (e) => {
      if (e.button === 2) {
        this.cancelWalk();
        return;
      }
      if (this.paused || this.mode === "busy") return;
      if (this.mode === "talk") {
        this.talk();
        return;
      }
      const pt = this.fromScreen(e.clientX, e.clientY);
      if (this.inFight) {
        if (this.mode === "plan" && this.fight.boss) {
          if (distance(pt, pos(1352, 473)) < 60 && this.fight.bell)
            this.act("target:bell");
          else if (distance(pt, pos(1235, 460)) < 97) this.act("target:boss");
          return;
        }
        if (this.mode === "opening" && distance(pt, pos(1235, 478)) < 135)
          this.act("opening");
        else if (this.mode === "source" && distance(pt, pos(844, 467)) < 85)
          this.act("source");
        else if (this.mode === "choose") {
          if (distance(pt, pos(927, 397)) < 86) this.act("spring");
          else if (distance(pt, pos(1041, 454)) < 86) this.act("mirror");
        } else if (this.mode === "plan" && distance(pt, pos(1235, 473)) < 106)
          this.act("strike");
        return;
      }
      if (this.mode !== "roam") return;
      const nearby = this.spots().filter(
        (o) =>
          Math.abs(o.p.x - pt.x) < Math.max(34, o.high * 0.51) &&
          o.p.z - pt.z < o.high + 10 &&
          pt.z < o.p.z + 17,
      );
      if (nearby.length) {
        this.visit(nearby[0].id);
        return;
      }
      this.walk(pt);
      this.running =
        this.timeNow - this.lastTap < 325 && distance(pt, this.tap) < 42;
      this.tap = pt;
      this.lastTap = this.timeNow;
    });
    this.game.canvas.oncontextmenu = (e) => {
      e.preventDefault();
      this.cancelWalk();
    };
    window.addEventListener("keydown", (e) => this.key(e));
    window.addEventListener("keyup", (e) => this.keys.delete(e.code));
    window.addEventListener("blur", () => this.keys.clear());
    document.getElementById("loading")!.remove();
    this.cameraFrame(1, true);
    this.drawWorld();
    this.ui.follow();
    if (import.meta.env.DEV) (window as any).ranger = this;
  }
  actor(k: string, h: number, width: number): Actor {
    const body = this.add.image(0, 0, k).setOrigin(0.5, 1).setData("size", h);
    return {
      body,
      shade: this.add.ellipse(0, 0, width, width * 0.34, 0x3a251e, 0.34),
    };
  }
  place(a: Actor, p: Point, k?: string, face = false, jump = 0, scale = 1) {
    const s = a.body;
    if (a === this.heroArt && k?.startsWith("h"))
      k = "hab"[this.j.run.skin] + k.slice(1);
    if (a === this.fox && k) {
      const active = this.j.active;
      const art = growthArt(active, this.j.run);
      if (art !== active) {
        // One grown texture for every stride, at Eastbank's relative size.
        k = art;
        scale *= 127 / 92;
      } else k = k.replace("fox", active);
      if (this.j.active === "bat" && pref.motion)
        jump += 9 + 4 * Math.sin(this.timeNow * 0.007);
      if (this.j.active === "pup" && k === "pup") face = !face;
    }
    if (a === this.bug && this.area === "bridge") {
      if (k) k = k === "bug" ? "ram" : k === "charge" ? "ramcharge" : "ramup";
      scale *= 1.12;
    }
    if (k && k !== s.texture.key) s.setTexture(k);
    const h =
      s.getData("size") * (s.texture.key.startsWith("run") ? 0.78 : 1) * scale;
    s.setVisible(true)
      .setPosition(p.x, p.z - jump)
      .setFlipX(face)
      .setScale(h / s.height)
      .setDepth(p.z + 100);
    a.shade
      .setVisible(true)
      .setPosition(p.x, p.z - 2)
      .setDepth(p.z + 95)
      .setScale(clamp(1 - jump / 250, 0.4, 1) * scale);
  }
  hide(a: Actor) {
    a.body.setVisible(false);
    a.shade.setVisible(false);
  }
  platform(x: number, z: number, w: number) {
    const tile = this.add
      .image(0, 0, w > 130 ? "ramp" : "base")
      .setOrigin(0.5, 1)
      .setDisplaySize(w, w * 0.34);
    return this.add.container(x, z, [tile]).setDepth(26);
  }
  get goal() {
    if (this.area === "lodge") return this.j.run.met ? "atlas" : "rival";
    if (this.area === "bridge") return "guardian";
    if (this.area === "mill") return "finish";
    if (this.lastRoute) return this.lastRoute === "spring" ? "spring" : "door";
    if (!this.glove) return "nell";
    if (this.gateReady) return "battle";
    if (!this.cleared) return "thorns";
    return "chest";
  }
  get battlePoint() {
    return pos(
      1162 + Math.sin(this.timeNow * 0.0009) * 136,
      519 + Math.cos(this.timeNow * 0.0018) * 38,
    );
  }
  spots(): Spot[] {
    const a: Spot[] = [];
    const add = (
      id: string,
      name: string,
      h: number,
      x: number,
      z: number,
      p = this.nav.points[id],
    ) => a.push({ id, p, approach: pos(x, z), name, high: h });
    if (this.area === "lodge") {
      add("rival", "Challenge Pip", 159, 914, 589);
      add("friends", "Pick a friend", 86, 1255, 611);
      add("pond", "Visit Willow Creek", 65, 397, 471);
      add("atlas", "Explore the world map", 12, 770, 438);
      return a;
    }
    if (this.area === "bridge") {
      if (!this.j.run.safe) add("guardian", "Stop Brack", 201, 608, 540);
      return a;
    }
    if (this.area === "mill") {
      add(
        "finish",
        this.j.run.lifted ? "Pull the handle" : "Look for Crumb",
        56,
        this.lastRoute === "spring" ? 698 : 875,
        276,
        pos(786, 276),
      );
      add(
        this.lastRoute === "spring" ? "rooftop" : "garden",
        "Back to the plaza",
        38,
        this.lastRoute === "spring" ? 282 : 1222,
        903,
      );
    } else {
      add("nell", "Talk to Nell", 112, 425, 515);
      if (!this.berry) add("basket", "Look in the basket", 55, 238, 497);
      if (this.goal === "chest")
        add("chest", "Open the hidden chest", 53, 95, 389);
      if (this.goal === "thorns")
        add("thorns", "Clear the vines", 131, 149, 460, pathMouth);
      add("fountain", "Look in the fountain", 87, 396, 685);
      if (!this.dock) add("dock", "Pick up the medal", 52, 1295, 817);
      if (!this.store && this.jacket)
        add("crystal", "Pick up the shield crystal", 60, 806, 507);
      if (this.goal === "battle")
        add("battle", "Approach the beetle", 145, 988, 540, this.battlePoint);
      else if (this.lastRoute === "spring")
        add("spring", "Jump onto the roof", 87, 938, 544);
      else if (this.lastRoute === "mirror")
        add("door", "Enter the garden", 108, 1203, 340);
    }
    return a;
  }
  cancelWalk() {
    this.path = [];
    this.pending = "";
    this.running = false;
  }
  walk(target: Point, id = "") {
    this.cancelWalk();
    this.hint = false;
    this.pending = id;
    this.path = this.nav.grid.findPath(this.avatar, target) ?? [];
    sound.fx("move");
  }
  visit(id: string) {
    if (this.mode !== "roam" || this.paused) return;
    const o = this.spots().find((v) => v.id === id);
    if (!o) return;
    this.walk(o.approach, id);
    if (distance(this.avatar, o.approach) < 34) {
      this.cancelWalk();
      this.interact(id);
    }
  }
  get near() {
    return this.spots()
      .filter((o) => distance(this.avatar, o.approach) < 75)
      .sort(
        (a, b) =>
          distance(this.avatar, a.approach) - distance(this.avatar, b.approach),
      )[0];
  }
  key(e: KeyboardEvent) {
    if (e.metaKey || e.altKey || e.ctrlKey) return;
    if (e.code === "KeyR" && !this.paused) {
      if (!e.repeat) this.ui.read();
      return;
    }
    if (this.paused) {
      if (e.code === "Escape") this.ui.close();
      return;
    }
    if (e.code === "Escape") {
      this.cancelWalk();
      this.ui.dialog("settings");
      return;
    }
    if (
      (e.target as HTMLElement).closest("button") &&
      ["Space", "Enter"].includes(e.code)
    )
      return;
    const c = e.code;
    if (
      [
        "KeyW",
        "KeyA",
        "KeyS",
        "KeyD",
        "ArrowUp",
        "ArrowDown",
        "ArrowLeft",
        "ArrowRight",
        "ShiftLeft",
        "ShiftRight",
      ].includes(c)
    ) {
      e.preventDefault();
      this.keys.add(c);
      return;
    }
    if (e.repeat) return;
    if (
      ((c === "KeyB" || c === "KeyM") && this.mode === "roam") ||
      (c === "KeyB" && this.j.canChangePin())
    ) {
      this.ui.dialog(c === "KeyB" ? "bag" : "map");
      return;
    }
    if (this.mode === "math" || this.mode === "scene") {
      if (c === "Enter" || c === "Space") {
        e.preventDefault();
        document
          .querySelector<HTMLButtonElement>("#ui [data-primary]")
          ?.click();
      }
      return;
    }
    if (this.mode === "plan" && c.startsWith("Digit"))
      this.act(
        ["", "strike", "guard", "snack", "bite", "flame"][Number(e.key)] || "",
      );
    if (this.mode === "choose" && ["Digit1", "Digit2"].includes(c))
      this.act(c === "Digit1" ? "spring" : "mirror");
    if (["Space", "Enter", "KeyE"].includes(c)) {
      e.preventDefault();
      if (this.mode === "roam")
        this.visit(c === "Enter" ? this.goal : (this.near?.id ?? this.goal));
      else
        this.act(
          (
            {
              talk: "next",
              opening: "opening",
              plan: reflecting(this.fight) ? "guard" : "go",
              source: "source",
              reward: "explore",
              lost: "retry",
              end: "village",
            } as Record<string, string>
          )[this.mode],
        );
    }
  }
  mountEnding(root: HTMLElement | null) {
    if (!root) {
      this.ending?.pause();
      this.ending = undefined;
      return;
    }
    if (this.ending && this.ending.way.run !== this.j.run) {
      this.ending.pause();
      this.ending = undefined;
    }
    this.ending ??= new EndingPlayer(
      (key) => this.textures.get(key).getSourceImage() as HTMLImageElement,
      new LongWay(this.j.run, this.jacket, () => this.j.save()),
      this.fight,
    );
    this.ending.mount(root);
  }
  mountOpening(root: HTMLElement | null) {
    if (!root) {
      this.prologue?.unmount();
      this.openingArt.clear();
      this.prologue = undefined;
      return;
    }
    const first = !this.prologue;
    this.prologue ??= new OpeningPlayer(
      (key) =>
        this.openingArt.get(key) ??
        (this.textures.get(key).getSourceImage() as HTMLImageElement),
    );
    this.prologue.mount(root);
    // Start sound during the Play gesture. Only update() advances the clock.
    if (first && !this.paused && !document.hidden)
      this.prologue.tick(performance.now());
  }
  inform(id: Line, toast = false) {
    sound.hush();
    this.line = id;
    if (id !== "story") this.ui.announce(id, toast);
    if (toast) this.j.first(id);
  }
  private cueAt = 0;
  private barkPending = false;
  advanceCue() {
    const rescue = rescueNext(this.line);
    if (rescue && this.mode !== "busy") {
      if (this.line === "liftIn") return this.j.ask(1, "lift");
      if (this.barkPending && pref.effects) {
        this.barkPending = false;
        sound.momBark();
        return;
      }
      return this.show(this.mode, rescue);
    }
    const next = nextCue(this.line);
    if (!next) return;
    if (
      this.mode === "talk" ||
      this.mode === "roam" ||
      (this.mode === "reward" && !this.jacket)
    )
      this.show(this.mode, next);
  }
  show(m: Mode, line?: Line) {
    sound.hush();
    this.mode = m;
    if (line !== "charmCrack") this.charmResult = false;
    if (line) this.inform(line);
    this.ui.render();
    if (line) {
      if (
        m === "roam" &&
        ["start", "meetNell", "gloveSparks", "field", "ready"].includes(line)
      )
        this.ui.toast(line);
      this.j.first(line);
      // Wait for the recording, including a replay. With voices off, allow
      // time to read the two walk-up prompts. Dialogue still has Next.
      this.barkPending = line === "meet";
      this.cueAt =
        this.timeNow +
        (sound.speaking
          ? 0
          : line === "gloveSparks"
            ? 7500
            : line === "rampGoal"
              ? 6500
              : rescueNext(line)
                ? 4200
                : 3000);
    }
    this.j.save();
  }
  interact(id: string) {
    if (this.mode !== "roam") return;
    this.cancelWalk();
    this.hint = false;
    const burst = (k: string) => {
      sound.fx("found");
      this.sparks(this.nav.points[k], 0xffdf61, 26);
    };
    if (this.j.world(id)) return;
    switch (id) {
      case "nell":
        this.dir = 8;
        this.left = false;
        this.stage = 0;
        if (this.glove) {
          this.inform(
            this.lastRoute
              ? "after"
              : this.gateReady
                ? "ready"
                : this.cleared
                  ? "path"
                  : "field",
            true,
          );
          break;
        }
        this.show("talk", "nell");
        break;
      case "fountain":
        sound.fx("guard");
        this.inform(this.cleared ? "water" : "fountain", true);
        break;
      case "basket":
        burst(id);
        this.berry = true;
        this.inform("berry", true);
        break;
      case "thorns":
        if (this.goal !== id) return;
        this.burn();
        break;
      case "chest":
        if (this.goal !== id) return;
        burst(id);
        this.secret = true;
        this.show("talk", "chest");
        break;
      case "crystal":
        burst(id);
        this.store = true;
        this.inform("spark", true);
        break;
      case "dock":
        burst(id);
        this.dock = true;
        this.inform("pin", true);
        break;
      case "battle":
        if (!this.glove) this.inform("wait", true);
        else if (this.goal === id) this.enterBattle();
        break;
      case "door":
      case "spring":
        if (this.j.run.crossed && !this.j.run.reeds)
          this.travel("mill", id === "spring");
        else {
          this.j.creek(id === "spring", true);
          return;
        }
        break;
      case "rooftop":
      case "garden":
        this.travel("village");
        break;
    }
    // show() already installed and saved any dialogue or encounter.
    if (this.mode === "roam") {
      this.ui.render();
      this.j.save();
    }
  }
  talk() {
    if (this.mode !== "talk") return;
    if (this.line === "chest") {
      this.charm = this.gateReady = true;
      sound.fx("equip");
      this.show("roam", "ready");
      return;
    }
    if (this.line === "nellGlove" && !this.glove) {
      this.glove = true;
      sound.fx("equip");
      this.sparks(this.avatar, 0x4df5ff, 30);
      this.show("roam", "gloveSparks");
    } else this.advanceCue();
  }
  travel(area: Area, spring = false) {
    const from = { ...this.avatar },
      to =
        area === "mill"
          ? this.lastRoute === "spring"
            ? pos(275, 795)
            : pos(1227, 790)
          : pos(1008, 564);
    this.inFight = false;
    this.cancelWalk();
    sound.fx(spring ? "leap" : "flip");
    const crossing = area === "mill" && this.j.run.page === "creek";
    this.animate(
      700,
      (t) => {
        if (spring)
          this.place(
            this.heroArt,
            pos(from.x + 70 * t, from.z - 95 * t),
            "h15",
            false,
            arc(t) * 150,
          );
        this.ui.fade(t, false);
      },
      () => {
        this.setArea(area, to);
        this.ui.fade(0);
        this.show(
          "roam",
          area === "mill"
            ? this.lastRoute === "spring"
              ? "top"
              : "flowers"
            : "after",
        );
      },
      crossing,
    );
  }
  setArea(area: Area, where: Point) {
    this.area = area;
    this.nav = navigation(area);
    if (this.cleared) this.nav.clearVines();
    this.nav.open(area !== "bridge" && this.lastRoute === "mirror");
    this.bg.setTexture(area).setDisplaySize(1536, 1024).setPosition(0, 0);
    this.avatar = { ...where };
    this.pet =
      area === "village"
        ? pos(where.x - 63, where.z + 10)
        : pos(where.x - 18, where.z + 64);
    this.dir = area === "mill" ? 8 : 0;
    this.petPath = [];
    this.tracks = [];
    this.effects = [];
    this.first = true;
  }
  move(delta: number) {
    const p = this.avatar,
      before = { ...p },
      key = (s: string, k: string) => +(this.keys.has(s) || this.keys.has(k));
    const dx = key("ArrowRight", "KeyD") - key("ArrowLeft", "KeyA"),
      dz = key("ArrowDown", "KeyS") - key("ArrowUp", "KeyW");
    const step =
      ((this.running || key("ShiftLeft", "ShiftRight") ? 290 : 169) * delta) /
      1000;
    if (dx || dz) {
      this.cancelWalk();
      this.hint = false;
      const vx = (dx * step) / Math.hypot(dx, dz),
        vz = (dz * step) / Math.hypot(dx, dz);
      const g = this.nav.grid;
      if (g.lineFree(p, pos(p.x + vx, p.z + vz))) {
        p.x += vx;
        p.z += vz;
      } else if (g.lineFree(p, pos(p.x + vx, p.z))) p.x += vx;
      else if (g.lineFree(p, pos(p.x, p.z + vz))) p.z += vz;
    } else advance(p, this.path, step);
    const d = distance(before, p);
    this.moving = d > 0.02;
    if (this.moving) {
      this.strides += d;
      const mx = p.x - before.x,
        mz = p.z - before.z;
      this.dir = Math.abs(mz) > 0.96 * Math.abs(mx) ? (mz > 0 ? 0 : 8) : 4;
      this.left = mx < 0;
      if (!this.tracks.length || distance(p, this.tracks.at(-1)!) > 6)
        this.tracks.push({ ...p });
      if (this.tracks.length > 16) this.tracks.shift();
      if (this.strides >= this.lastPress + 40) {
        this.lastPress = this.strides;
        this.sparks(p, 0xffeeaf, 3, 1);
      }
    }
    if (
      this.avatar.x < 206 &&
      this.avatar.z < 473 &&
      !this.secret &&
      this.glove &&
      this.area === "village"
    ) {
      this.secret = true;
      if (this.line !== "field" && this.line !== "gloveSparks")
        this.inform("field", true);
      sound.fx("found");
      this.ui.render();
    }
    if (
      this.area === "village" &&
      this.goal === "battle" &&
      distance(p, this.battlePoint) < 146
    ) {
      this.enterBattle();
      return;
    }
    if (this.area === "bridge" && !this.j.run.safe && p.x >= 630) {
      this.interact("guardian");
      return;
    }
    // Walking can finish before a two-part prompt does. Keep the selected
    // destination until both lines have played. A fresh tap still works.
    const explaining =
      (this.pending === "nell" &&
        (this.line === "start" ||
          (this.line === "meetNell" && sound.speaking))) ||
      (this.pending === "thorns" &&
        (this.line === "gloveSparks" ||
          (this.line === "field" && sound.speaking)));
    if (this.pending && !this.path.length && !explaining) {
      const id = this.pending,
        o = this.spots().find((a) => a.id === id);
      this.pending = "";
      if (o && distance(p, o.approach) < 42) this.interact(id);
    }
    if (this.mode !== "roam") return;
    if (this.timeNow - this.lastFollow > 120) {
      const target = this.tracks.at(-10) ?? this.avatar;
      if (
        distance(this.pet, p) > 79 &&
        (distance(target, this.lastPet) > 12 || !this.petPath.length)
      ) {
        this.lastPet = { ...target };
        this.petPath = this.nav.grid.findPath(this.pet, target) ?? [];
      } else if (distance(this.pet, p) < 63) this.petPath = [];
      this.lastFollow = this.timeNow;
    }
    const old = { ...this.pet };
    advance(this.pet, this.petPath, Math.max(step * 1.17, delta * 0.211));
    this.movingPet = distance(this.pet, old) > 0.01;
    if (this.movingPet) this.petLeft = this.pet.x < old.x;
  }
  burn() {
    this.secret = true;
    this.dir = 4;
    this.left = true;
    sound.fx("leap");
    const start = { ...this.pet };
    this.animate(
      1230,
      (t) => {
        const v = arc(t);
        this.place(
          this.fox,
          pos(mix(start.x, 114, v), mix(start.z, 444, v)),
          "runfox",
          true,
          v * 38,
        );
        if (t > 0.3 && t < 0.77)
          this.sparks(
            pos(95, 419),
            this.j.active === "fox"
              ? 0xff851f
              : this.j.active === "bat"
                ? 0xb178ff
                : 0x4afcbc,
            5,
          );
        this.place(
          this.vines,
          pathMouth,
          "vineCurtain",
          false,
          0,
          Math.max(0.01, 1 - ease(t)),
        );
      },
      () => {
        this.cleared = true;
        this.nav.clearVines();
        this.show("roam");
        this.inform("path", true);
        this.j.save();
        sound.fx("found");
      },
    );
  }
  enterBattle(skip = false) {
    sound.hush();
    this.ui.clearToast();
    this.cancelWalk();
    this.hero = undefined;
    this.buddy = undefined;
    this.mirrored = false;
    if (this.area === "mill") this.setArea("village", pos(965, 563));
    const a = { ...this.avatar },
      b = { ...this.pet },
      foe = this.battlePoint;
    this.lastRoute = undefined;
    this.nav.open(false);
    this.inFight = true;
    this.moving = false;
    this.movingPet = false;
    this.petPath = [];
    this.tracks = [];
    this.fight =
      this.fight.outcome === "lost" && !this.fight.boss
        ? retry(this.fight, this.j.run.reeds?.worn ?? null)
        : start(
            this.jacket,
            Number(this.charm),
            this.j.run.starter,
            false,
            this.j.run.reeds?.worn,
          );
    this.fight.berry = this.berry;
    sound.fx("alarm");
    this.animate(
      skip ? 260 : 980,
      (t) => {
        const u = ease(t),
          pull = (p: Point, q: Point) =>
            pos(mix(p.x, q.x, u), mix(p.z, q.z, u));
        this.avatar = pull(a, pos(927, 550));
        this.pet = pull(b, pos(1005, 586));
        this.place(this.heroArt, this.avatar, "h12", false, arc(t) * 18);
        this.place(this.fox, this.pet, "fox", false, arc(t) * 24);
        this.place(
          this.bug,
          pull(foe, pos(1235, 523)),
          "wings",
          false,
          arc(t) * 50,
          1 + t * 0.2,
        );
      },
      () => this.show("opening", "aimBeetle"),
    );
  }
  animate(
    duration: number,
    tick: (t: number) => void,
    end: () => void,
    holdScene = false,
    pinContact?: number,
  ) {
    // Keep the last creek picture over the village until the mill is ready.
    // Input and autosave still see the usual in-progress transition.
    if (holdScene) {
      sound.hush();
      this.mode = "busy";
    } else this.show("busy", this.rescueMotion?.caption ?? this.fightCaption);
    // Keep the pin at contact through its short line even with motion off.
    // The lunge itself still runs at the normal battle speed.
    const motion = pref.motion || this.fightCaption ? duration : Math.min(duration, 190);
    const hold = pinContact ? 2600 : 0;
    this.active = {
      at: this.timeNow,
      duration: motion + hold,
      tick: pinContact
        ? (u) => {
            const elapsed = u * (motion + hold);
            const pause = clamp(elapsed - motion * pinContact, 0, hold);
            tick((elapsed - pause) / motion);
          }
        : tick,
      end,
    };
  }
  act(id: string) {
    if (this.paused || (this.active && !/^(jump:|profile:)/.test(id))) return;
    if (this.j.act(id)) return;
    if (id === "next") return this.talk();
    if (
      id === "guardDemo" &&
      this.mode === "lost" &&
      !this.fight.boss &&
      this.losses >= 2
    ) {
      const loss = this.line;
      // A demonstration changes neither the checkpoint nor the earned charge.
      sound.fx("guard");
      this.animate(
        2580,
        (t) => {
          const lunge = arc(clamp((t - 0.26) * 1.55, 0, 1)) ** 2;
          this.place(this.heroArt, this.avatar, t < 0.25 ? "h12" : "h14");
          this.place(this.fox, this.pet, "fox");
          if (t >= 0.25) this.barrier(this.avatar);
          this.place(
            this.bug,
            pos(1235 - 205 * lunge, 523),
            "charge",
            false,
            0,
            1.2,
          );
        },
        () => this.show("lost", loss),
      );
      return;
    }
    if (
      (id === "retry" || id === "rematch" || id === "assist") &&
      ["reward", "lost", "end", "roam"].includes(this.mode)
    ) {
      this.assisted = id === "assist";
      this.enterBattle(true);
      return;
    }
    if (id === "explore" && this.mode === "reward") {
      if (!this.jacket && this.line === "won") return this.advanceCue();
      if (!this.jacket) {
        this.fight = takeJacket(this.fight);
        this.jacket = true;
        this.j.run.millHp = this.fight.hp;
        sound.fx("equip");
        this.sparks(this.avatar, 0xffcf49, 36);
        this.show("reward");
        return;
      }
      this.inFight = false;
      this.nav.open(this.lastRoute === "mirror");
      this.dir = 0;
      this.avatar = pos(1027, 574);
      this.pet = pos(1087, 589);
      this.show("roam", this.lastRoute === "spring" ? "roof" : "door");
      return;
    }
    if (id === "village" || id === "leave") {
      this.inFight = false;
      this.setArea("village", pos(751, 549));
      this.show("roam", this.wins ? "after" : "ready");
      return;
    }
    if (
      this.mode === "opening" &&
      !this.fight.aimed &&
      (id === "opening" || id === "aim")
    ) {
      this.fight = aim(this.fight);
      sound.fx("tap");
      this.show("opening", "intro");
      return;
    }
    if (this.mode === "opening" && id === "opening") {
      sound.fx("flip");
      this.sparks(pos(967, 511), 0x70fffe, 33);
      let triggered = false;
      this.animate(
        1270,
        (t) => {
          this.place(
            this.heroArt,
            this.avatar,
            t < 0.18 ? "h12" : "h13",
            false,
            arc(t) * 10,
          );
          this.place(this.fox, this.pet, "runfox", false, arc(t) * 74);
          const u = clamp((t - 0.23) / 0.77, 0, 1);
          this.panel.setScale(
            1,
            Math.abs(Math.cos(Math.PI * u * 1.1)) * (1 - u) + 2.1 * arc(u) ** 3,
          );
          this.place(
            this.bug,
            pos(1235 + arc(u) * 34, 523),
            u ? "wings" : "bug",
            false,
            arc(u) * 147,
            1.2,
          );
          this.bug.body.setAngle(pref.motion ? u * 360 : 0);
          if (t > 0.32 && !triggered) {
            triggered = true;
            this.impact(pos(1225, 475), 3);
            this.fight = opening(this.fight);
            this.ui.render();
          }
        },
        () => {
          this.bug.body.setAngle(0);
          this.show("plan", "newplan");
        },
      );
      return;
    }
    if (this.mode === "plan") {
      if (id === "guard") return this.turn("guard", "bite");
      if (id === "flame" && this.fight.friend === "pup" && !this.fight.bounces)
        return;
      if (!this.fight.boss && (id === "flame" || id === "snack")) return;

      if (id === "go" && this.hero && this.buddy && this.fight.aimed)
        return this.turn(this.hero, this.buddy);
      if (
        id === "flame" &&
        this.fight.friend === "pup" &&
        this.fight.bell &&
        this.fight.leap
      )
        this.fight = aimBrack(this.fight, "bell", true);
      if (
        id === "strike" ||
        (id === "snack" && this.fight.snack && this.fight.hp < this.fight.max)
      )
        this.hero = id;
      else if (
        id === "bite" ||
        (id === "flame" &&
          this.fight.leap &&
          !(this.fight.friend === "pup" && !this.fight.bell))
      )
        this.buddy = id;
      else return;
      sound.fx("tap");
      if (!this.fight.boss) sound.hush();
      this.ui.render();
      this.j.save();
      return;
    }
    if (this.mode === "source" && id === "source") {
      this.store = true;
      sound.fx("equip");
      this.sparks(pos(848, 470), 0x73faff, 35);
      this.show("choose", this.powerOffer());
      return;
    }
    if (
      this.mode === "choose" &&
      !this.charmResult &&
      (id === "spring" || id === "mirror")
    ) {
      this.j.ask(this.fight.boss ? 2 : 0, id);
    }
  }
  power(id: Route, bonus: number) {
    const spring = id === "spring",
      item = this.objects[spring ? "boost" : "reflect"],
      base = spring ? this.pad : this.mirror;
    const before = this.fight,
      enemy = before.enemy;
    this.fight = flip(this.fight, id, bonus);
    if (this.fight.boss) {
      this.rescueBeat(
        "refill",
        1550,
        "flip",
        () =>
          this.show(
            "plan",
            this.fight.bell
              ? bellCue(this.fight)
              : rushing(this.fight)
                ? "heavyA"
                : spring
                  ? "spring"
                  : "mirrorReady",
          ),
        {
          before,
          bonus: spring ? enemy - this.fight.enemy : bonus,
          detail: spring
            ? this.fight.bell
              ? "The bell blocked your hit"
              : "Your extra sparks hit Brack. He lost " +
                (enemy - this.fight.enemy) +
                " ♥"
            : "You got " + bonus + (bonus === 1 ? " shield" : " shields"),
        },
      );
      return;
    }
    sound.fx("flip");
    this.animate(
      980,
      (t) => {
        this.place(
          item,
          pos(base.x, base.y),
          undefined,
          false,
          arc(t) * 20,
          Math.max(0.03, ease(t)),
        );
        base.setScale(1, Math.max(0.05, 1 - arc(t)));
        if (t > 0.5)
          this.sparks(
            spring ? pos(1235, 489) : this.avatar,
            spring ? 0xffb92c : 0x4afffe,
            2,
          );
      },
      () => {
        if (spring) this.impact(pos(1235, 490), bonus);
        else this.ui.number(this.avatar, "+" + bonus + " shield", "#95ffff");
        for (let i = 0; i < bonus; i++)
          this.sparks(pos((spring ? 1210 : 900) + i * 17, 477), 0xffcc4a, 7);
        this.show(
          "plan",
          !spring
            ? this.fight.boss
              ? "heavyB"
              : bonus === 1
                ? "mirrorLock"
                : "reflect"
            : intent(this.fight) === 5
              ? this.fight.boss
                ? "heavyA"
                : "heavy"
              : "spring",
        );
      },
    );
  }
  impact(p: Point, n: number, move = "") {
    sound.fx("hurt");
    this.sparks(p, 0xffce38, 22);
    this.ui.number(p, (move ? move + " " : "") + "−" + n, "#fff4a4");
    if (pref.motion && this.fight.boss) this.cameras.main.shake(100, 0.004);
  }
  // The game clock owns each motion. Only the action that started it
  // can advance the rules once the last pose is reached.
  rescueMotion?: RescueMotion;
  rescueBeat(
    beat: RescueFrame["beat"],
    ms: number,
    effect: string,
    end: () => void,
    extra: RescueMotion & { before?: Fight; after?: Fight } = {},
  ) {
    const { before, after, detail, ...pose } = extra;
    const at = rampContact(beat, extra.bonus);
    const shot: RescueMotion = {
      ...pose,
      beat,
      u: 0,
      hud: before,
      detail: at && beat !== "guard" ? undefined : detail,
    };
    this.rescueMotion = shot;
    const impactSound =
      effect === "hurt" || effect === "guard" || effect === "strike";
    if (!impactSound) sound.fx(effect);
    let contact = false;
    this.animate(
      ms,
      (u) => {
        shot.u = u;
        if (!contact && u >= (at || 0.5)) {
          contact = true;
          if (at) {
            shot.hud = after;
            shot.detail = detail;
            this.ui.render();
          }
          if (extra.bounced) sound.fx("clang");
          else if (impactSound) sound.fx(effect);
          if (extra.dropped) sound.fx("found");
          if (extra.shell) {
            shot.caption = extra.saved === 1 ? "shellOne" : "shellSave";
            this.show("busy", shot.caption);
          }
          if (beat === "hoist" || beat === "lower") sound.fx("woof");
        }
      },
      () => {
        this.rescueMotion = undefined;
        end();
      },
      false,
      extra.shell ? at + 0.04 : undefined,
    );
  }
  fightCaption?: Line;
  gateReply?: string;
  private fightCue(id: Line, end: () => void) {
    this.fightCaption = id;
    this.animate(id === "chargeAgain" ? 3400 : 2000, () => {}, () => {
      this.fightCaption = undefined;
      end();
    });
  }
  missedAnswer() {
    const before = this.fight;
    const next = missedTurn(before);
    const hit = missRisk(before);
    // Save the settled state before playing the reply. A reload cannot
    // reopen the submitted question or charge for the same hit twice.
    this.fight = next;
    this.hero = this.buddy = undefined;
    this.mode = next.outcome ? "lost" : "plan";
    this.line = next.outcome
      ? lossCue(next, true)
      : next.boss
        ? "again"
        : "newplan";
    if (next.outcome) this.losses++;
    this.j.save();
    const finish = () => {
      this.fight = next;
      if (next.outcome) {
        sound.fx("lose");
        this.show("lost", lossCue(next, true));
      } else {
        this.fightCue("turnOver", () =>
          this.fightCue("chargeAgain", () => this.afterTurn()),
        );
      }
    };
    this.fight = before;
    this.fightCue("missFight", () => {
      if (!before.boss) {
        this.receive(
          before,
          {
            ...hit,
            next,
            reflect: false,
            bite: 0,
            bitesBell: false,
            block: 0,
          },
          false,
          finish,
        );
        return;
      }
      this.rescueBeat("reply", 1560, hit.hurt ? "hurt" : "guard", finish, {
        before,
        after: next,
        saved: hit.saved,
        shell: hit.shell,
        blocking: !hit.hurt && !hit.shell,
        detail: hit.hurt
          ? "Brack hit you. You lost " + hit.hurt + " ♥"
          : hit.shell
            ? undefined
            : "You blocked his hit and saved 2 ♥",
      });
    });
  }
  private brackTurn(hero: Hero, pet: Pet, hit: ReturnType<typeof resolve>) {
    const f = this.fight,
      next = hit.next,
      rush = rushing(f);
    const guarding = hero === "guard",
      dropped = !!f.bell && !next.bell;
    const pounce = pet === "flame" && f.friend === "pup";
    const scrape = !rush && rushing(next);
    const spill = dropped && needsRefill(next);
    // Keep the displayed hearts separate from the saved turn. The reply
    // spends shields only after the ranger and friend have landed.
    const struck = {
      ...f,
      enemy: next.enemy,
      bell: next.bell,
      hp: f.hp + hit.heal,
    };
    const warning = `Brack's getting ready to charge at ${this.j.run.name}!`;
    const finish = () => {
      this.fight = next;
      if (next.outcome === "lost") return this.finishBattle(!rush && !dropped);
      if (!spill) return this.afterTurn();
      // The bell landed just before Brack's reply. Carry that same caption,
      // voice and reading time into the choice without restarting the take.
      this.mode = "choose";
      this.ui.render();
      this.j.save();
    };
    const reply = () => {
      this.fight = struck;
      if (scrape)
        return this.rescueBeat("scrape", 1700, "alarm", finish, {
          rush: true,
          detail: warning,
        });
      const shell = hit.shell;
      this.rescueBeat(
        rush ? "rush" : "reply",
        1560,
        hit.hurt ? "hurt" : "guard",
        finish,
        {
          after: next,
          caption: spill ? "bellSpill" : undefined,
          shell,
          saved: hit.saved,
          blocking: guarding || hit.skip || (!!hit.absorb && !shell),
          detail: hit.skip
            ? "You dodged it!"
            : hit.hurt
              ? "Brack hit you. You lost " + hit.hurt + " ♥"
              : shell
                ? undefined
                : "You blocked his hit and saved " +
                  (hit.block || hit.absorb) +
                  " ♥",
        },
      );
    };
    if (guarding && rush) {
      // Start the rebound here, then continue it in the very same view.
      return this.rescueBeat("guard", 2400, "guard", finish, {
        after: next,
        title: "Guard",
        detail: "You're holding the wall",
        blocking: true,
      });
    }
    if (guarding) return reply();
    const damage = hit.arrows
      .filter((a) => a.target === "body")
      .reduce((n, a) => n + a.damage, 0);
    this.rescueBeat(
      pounce ? "pounce" : "pair",
      1590,
      pounce ? "leap" : hero === "snack" ? "heal" : "strike",
      reply,
      {
        after: struck,
        bounced: hit.bounced,
        dropped,
        aimBell: f.aimBell,
        friendBell: f.friendBell,
        snack: hero === "snack",
        title: pounce ? "Pounce!" : hero === "snack" ? "Snack" : undefined,
        detail: [
          hit.heal ? "You got " + hit.heal + " ♥ back" : "",
          dropped
            ? spill
              ? ""
              : "The bell's down!"
            : f.bell
              ? next.bell < f.bell
                ? "The bell lost " + (f.bell - next.bell) + " ♥"
                : "The bell blocked your hit"
              : "",
          damage
            ? (dropped || hit.heal
                ? "Brack lost "
                : "You hit Brack. He lost ") +
              damage +
              " ♥"
            : !f.bell && !hit.heal
              ? warning
              : "",
        ]
          .filter(Boolean)
          .join(hit.heal ? "\n" : " "),
      },
    );
  }
  turn(hero: Hero, pet: Pet) {
    const f = this.fight,
      hit = resolve(f, hero, pet, this.j.run),
      leap = pet === "flame",
      power = hero === "strike" && f.route === "spring";
    if (f.boss) {
      this.hero = this.buddy = undefined;
      return this.brackTurn(hero, pet, hit);
    }
    const target = pos(1214, 455),
      bellAim = pos(1352, 444),
      a = { ...this.avatar },
      b = { ...this.pet };
    const land = (
      bell: boolean,
      amount: number,
      left: number,
      move: string,
    ) => {
      if (!amount) return;
      const label = left ? move : bell ? "Bell down!" : "Last hit!";
      this.impact(bell ? bellAim : target, amount, label);
    };
    let done = 0;
    this.hero = this.buddy = undefined;
    sound.hush();
    sound.fx(hero === "snack" ? "heal" : hero);
    if (hero === "guard") return this.receive(f, hit, true);
    this.animate(
      1500,
      (t) => {
        const u = clamp(t * 1.78, 0, 1),
          v = clamp((t - 0.37) * 1.59, 0, 1);
        const part = arc(u),
          dash = arc(v);
        const move = hero === "strike";
        this.place(
          this.heroArt,
          pos(a.x + part * (move ? 178 : 0), a.z - 15 * part),
          move ? (u < 0.26 ? "h12" : "h13") : "h15",
          false,
          part * (power ? 103 : move ? 24 : 6),
        );
        this.place(
          this.fox,
          pos(
            b.x + dash * (hit.bitesBell ? 323 : 172),
            b.z - (hit.bitesBell ? 76 : 45) * dash,
          ),
          dash > 0.1 ? "runfox" : "fox",
          false,
          dash * (leap ? 98 : 37),
        );
        this.place(
          this.bug,
          pos(
            1235 +
              ((hit.hitsBell ? 0 : part ** 9) +
                (hit.bitesBell ? 0 : dash ** 9)) *
                22,
            523,
          ),
          "bug",
          false,
          (part ** 10 + dash ** 10) * 14,
          1.2,
        );
        this.bug.body.setTint(
          (!hit.hitsBell && part > 0.93 && move) ||
            (!hit.bitesBell && dash > 0.93)
            ? 0xff9977
            : 0xffffff,
        );
        if (move && u > 0.2 && u < 0.7)
          this.sparks(
            pos(
              940 + u * (hit.hitsBell ? 601 : 370),
              486 - part * (power ? 79 : 12),
            ),
            0x80faff,
            4,
          );
        if (leap && v > 0 && v < 0.65)
          this.sparks(
            pos(987 + dash * (hit.bitesBell ? 325 : 165), 555 - dash * 133),
            { fox: 0xff852a, turtle: 0x87ffff, bat: 0xbf90ff, pup: 0xffcf45 }[
              f.friend
            ],
            5,
          );
        if (t > 0.24 && done === 0) {
          done++;
          land(
            hit.hitsBell,
            hit.hit,
            (hit.hitsBell ? f.bell : f.enemy) - hit.hit,
            strikeName,
          );
          if (hero === "snack") {
            this.sparks(a, 0x85ff77, 25);
            this.ui.number(a, "+" + hit.heal, "#b4ffb1");
          }
          this.fight = {
            ...f,
            hp: f.hp + hit.heal,
            enemy: f.enemy - (hit.hitsBell ? 0 : hit.hit),
          };
          this.ui.render();
        }
        if (t > 0.46 && done === 1) {
          done++;
          sound.fx(leap ? "leap" : "bite");
        }
        if (t > 0.65 && done === 2) {
          done++;
          land(
            hit.bitesBell,
            hit.bite,
            hit.bitesBell ? hit.next.bell : hit.next.enemy,
            friends[f.friend][leap ? 2 : 1],
          );
          if (f.bell && !hit.next.bell) {
            sound.fx("equip");
            this.sparks(bellAim, 0xffe055, 42);
          }
          if (leap && f.friend === "turtle")
            this.ui.number(a, "+3 shield", "#a5fffc");
          this.fight.bell = hit.next.bell;
          this.fight.enemy =
            hit.reflect && f.boss
              ? Math.max(0, f.enemy - hit.hit - hit.bite)
              : hit.next.enemy;
          this.ui.render();
        }
      },
      () => {
        this.bug.body.clearTint();
        if (hit.skip && hit.next.enemy) {
          this.ui.number(target, "Missed!", "#fff7a9");
          this.fight = hit.next;
          this.afterTurn();
          return;
        }
        if (!hit.next.enemy && !hit.reflect) {
          this.fight = hit.next;
          this.finishBattle();
          return;
        }
        this.receive(f, hit, false);
      },
    );
  }
  receive(
    f: Fight,
    hit: Pick<
      ReturnType<typeof resolve>,
      | "next"
      | "reflect"
      | "hurt"
      | "cracked"
      | "shell"
      | "saved"
      | "block"
      | "absorb"
      | "bite"
      | "bitesBell"
    >,
    guarding: boolean,
    finish?: () => void,
  ) {
    const a = { ...this.avatar },
      b = { ...this.pet },
      target = pos(1214, 455);
    let struck = false;
    const heavy = rushing(f),
      mirror = hit.reflect,
      gateMirror = mirror && !f.boss;
    this.animate(
      gateMirror ? 2320 : mirror ? 1700 : hit.cracked ? 1480 : 1090,
      (t) => {
        // Hold the point of contact before the tumble, even on slower screens.
        const m = gateMirror
          ? Math.min(0.5, t * 1.85)
          : mirror
            ? clamp(t * 1.84, 0, 1)
            : t;
        const l = arc(m);
        const push = mirror
          ? clamp(
              (t - (gateMirror ? 0.46 : 0.32)) / (gateMirror ? 0.43 : 0.51),
              0,
              1,
            )
          : 0;
        const p = gateMirror
          ? pos(1235 - l ** 3 * 119 + push * 88, 523 - push * 160)
          : mirror && t > 0.32
            ? pos(
                mix(1005, f.boss ? 1235 : 1204, push),
                mix(522, f.boss ? 523 : 370, push),
              )
            : pos(1235 - l ** 3 * 245, 523);
        this.place(
          this.heroArt,
          pos(a.x - Math.pow(l, 9) * 12, a.z),
          guarding ? "h14" : "h12",
          false,
          hit.hurt ? l ** 9 * 12 : 0,
        );
        this.place(this.fox, b, "fox");
        if (guarding) this.barrier(a);
        if (gateMirror && push < 0.97) {
          this.place(
            this.objects.reflect,
            pos(1000, 536),
            "mirror",
            false,
            0,
            1.12,
          );
          this.objects.reflect.body.setDepth(670);
          if (t > 0.26 && !push) {
            this.graph.lineStyle(3, 0xeaffff, 0.9);
            for (const [x, z] of [
              [23, -29],
              [34, -3],
              [26, 24],
            ]) {
              this.graph.lineBetween(
                1035 + x * 0.35,
                467 + z * 0.4,
                1035 + x,
                467 + z,
              );
            }
          }
        }
        if (hit.cracked && t < 0.78) {
          const point = pos(982, 516);
          this.place(
            this.objects.charm,
            point,
            "shield",
            false,
            0,
            t < 0.47 ? 1.18 : 1,
          );
          this.objects.charm.body.setDepth(690);
          if (t > 0.46) {
            this.graph
              .lineStyle(4, 0x351e1e)
              .beginPath()
              .moveTo(984, 463)
              .lineTo(976, 487)
              .lineTo(986, 483)
              .lineTo(978, 514)
              .strokePath();
          }
        }
        if (heavy && t < 0.35) this.sparks(pos(p.x + 15, 518), 0xff9843, 4, 1);
        this.place(
          this.bug,
          p,
          heavy ? "charge" : "bug",
          mirror && push > 0,
          mirror ? arc(push) * 77 : l * 10,
          1.2,
        );
        if (mirror && push > 0 && pref.motion)
          this.bug.body.setAngle(push * 360);
        if (!struck && m > 0.46) {
          struck = true;
          if (hit.cracked) {
            this.charm = false;
            this.sparks(pos(981, 480), 0x77faff, 28);
          }
          this.fight = {
            ...this.fight,
            hp: hit.next.hp,
            shield: gateMirror ? f.shield : hit.next.shield,
          };
          if (finish && !hit.shell)
            this.gateReply = hit.hurt
              ? "The beetle hit you. You lost " + hit.hurt + " ♥"
              : "Your shield blocked the hit.";
          if (hit.shell) {
            this.show("busy", hit.saved === 1 ? "shellOne" : "shellSave");
          } else if (hit.cracked) {
            this.charmResult = true;
            this.charmAt = this.timeNow;
            this.show("busy", "charmCrack");
          } else this.ui.render();
          if (hit.hurt) this.impact(pos(a.x, 487), hit.hurt);
          else {
            sound.fx("guard");
            if (mirror && f.boss) this.ui.number(a, "Bounce!", "#a8ffff");
            this.sparks(pos(970, 510), 0x80ffff, 28);
          }
          const stopped = hit.block + hit.absorb;
          if (stopped)
            this.ui.number(
              f.boss ? a : pos(1030, 390),
              "Blocked " + stopped,
              "#a8ffff",
            );
        }
        if (mirror && push > 0.98 && !this.mirrored) {
          this.mirrored = true;
          if (f.boss) this.impact(target, 6);
          this.sparks(pos(1200, f.boss ? 485 : 300), 0xffb037, 58);
          sound.fx("flip");
          if (pref.motion && f.boss) this.cameras.main.shake(200, 0.008);
        }
      },
      () => {
        this.bug.body.setAngle(0);
        if (!f.boss && guarding && hit.bite)
          this.impact(target, hit.bite, "Guard");
        if (f.boss && guarding && hit.bite && !mirror) {
          const to = hit.bitesBell ? pos(1352, 444) : target;
          let landed = false;
          this.animate(
            620,
            (t) => {
              const u = arc(t);
              this.place(this.heroArt, a, "h12");
              this.place(
                this.fox,
                pos(mix(b.x, to.x - 26, u), mix(b.z, to.z + 45, u)),
                "runfox",
                false,
                u * 37,
              );
              this.place(this.bug, pos(1235, 523), "bug", false, 0, 1.2);
              if (!landed && t >= 0.44) {
                landed = true;
                this.impact(to, hit.bite, friends[f.friend][1]);
                this.fight = hit.next;
                this.ui.render();
              }
            },
            () => this.afterTurn(),
          );
          return;
        }
        if (finish) {
          this.gateReply = undefined;
          return finish();
        }
        this.fight = hit.next;
        if (hit.next.outcome === "lost") return this.finishBattle(!heavy);
        this.afterTurn(hit.cracked && !hit.shell);
      },
      false,
      hit.shell ? 0.5 : undefined,
    );
  }
  charmResult = false;
  private charmAt = -Infinity;
  syncCharm() {
    if (this.mode !== "choose" || this.line !== "charmCrack") return;
    // The approved take pauses at 2.46–2.85 s. Follow playback on replay
    // too. A muted player gets the same reading time on the game clock.
    const seconds =
      sound.speaking && sound.audio?.dataset.cue === "charmCrack"
        ? sound.audio.currentTime
        : (this.timeNow - this.charmAt) / 1000;
    const result = seconds < 2.65;
    if (result === this.charmResult) return;
    this.charmResult = result;
    this.ui.render();
  }
  private powerOffer() {
    if (this.fight.boss) return "chooseBoss";
    const { rows, mathAttempts } = this.j.run;
    const gate = mathAttempts?.filter((a) => a.step === 0);
    return !rows.some((r) => r.step === 0) && gate?.at(-1)?.outcome === "miss"
      ? "chargeChance"
      : "choosePower";
  }
  afterTurn(cracked = false) {
    if (this.fight.outcome) this.finishBattle();
    else if (needsRefill(this.fight)) {
      if (cracked) {
        // The take began at contact. Carry it through the end of the block.
        this.mode = "choose";
        this.ui.render();
        this.j.save();
      } else
        this.show("choose", this.powerOffer());
    } else if (!this.fight.boss)
      this.show(
        "plan",
        rushing(this.fight)
          ? reflecting(this.fight)
            ? "reflect"
            : "gateRush"
          : this.fight.route === "spring"
            ? "spring"
            : "newplan",
      );
    else
      this.show(
        "plan",
        rushing(this.fight)
          ? reflecting(this.fight)
            ? "heavyB"
            : "heavyA"
          : bellCue(this.fight),
      );
  }
  barrier(p: Point) {
    this.floor
      .fillStyle(0x65faff, 0.35)
      .fillEllipse(p.x + 23, p.z - 51, 105, 125)
      .lineStyle(3, 0xb8ffff, 0.96)
      .strokeEllipse(p.x + 23, p.z - 51, 105, 125);
  }
  finishBattle(ordinary = false) {
    const lost = this.fight.outcome === "lost";
    const placeHere = pos(this.bug.body.x, this.bug.body.y);
    sound.fx(lost ? "lose" : "win");
    if (lost) this.losses++;
    else {
      if (!this.fight.boss) this.lastRoute = this.fight.route;
      if (!this.fight.boss) this.wins++;
      this.losses = 0;
      this.sparks(this.avatar, 0xffd12f, 75);
    }
    if (lost && this.fight.boss) {
      this.show("lost", lossCue(this.fight, ordinary));
      return;
    }
    if (!lost && this.fight.boss) {
      this.bug.body.setAngle(0);
      this.heroArt.body.setAngle(0);
      this.j.driveBack();
      return;
    }
    this.animate(
      880,
      (t) => {
        this.place(
          this.heroArt,
          this.avatar,
          lost ? "h0" : "h15",
          false,
          arc(t) * (lost ? 12 : 45),
        );
        this.place(this.fox, this.pet, "fox", lost, arc(t) * 28);
        this.heroArt.body.setAngle(lost ? -t * 24 : 0);
        this.place(
          this.bug,
          placeHere,
          lost ? "bug" : "wings",
          false,
          lost ? 0 : arc(t) * 39,
          1.2 - (lost ? 0 : t),
        );
        this.bug.body.setAngle(lost || !pref.motion ? 0 : t * 94);
      },
      () => {
        this.bug.body.setAngle(0);
        this.heroArt.body.setAngle(0);
        this.show(
          lost ? "lost" : "reward",
          lost
            ? lossCue(this.fight, ordinary)
            : !this.jacket
              ? "won"
              : this.mirrored
                ? "rematchGarden"
                : "rematchRoof",
        );
      },
    );
  }
  sparks(p: Point, color: number, n: number, size = 2.6) {
    if (!pref.motion) return;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283,
        v = (6 + Math.random() * 30) * size;
      this.effects.push({
        x: p.x,
        z: p.z,
        age: 0,
        life: 300 + Math.random() * 540,
        dx: Math.sin(a) * v,
        dy: v * Math.cos(a) - size * 23,
        color: i % 3 ? color : 0xfffad1,
        size: size * (0.75 + Math.random() * 0.85),
      });
    }
  }
  cameraFrame(delta: number, force = false) {
    const c = this.cameras.main,
      w = c.width,
      h = c.height;
    let zoom = Math.max(w / 1110, h / 754);
    if (this.inFight)
      zoom = this.fight.boss
        ? Math.min(w / 745, h / 480)
        : Math.min(w / 651, h / 635);
    if (this.area === "mill" && !this.inFight)
      zoom = Math.max(w / 930, h / 720);
    if (!this.inFight && w < h) zoom = Math.max(w / 675, h / 977);
    if (this.area === "lodge") zoom = Math.max(w / 1510, h / 1010);
    zoom = Math.max(zoom, w / 1536, h / 1024);
    if (!pref.motion) force = true;
    const t =
      force || this.first
        ? 1
        : 1 - Math.exp(-delta / (this.inFight ? 210 : 108));
    this.zoomNow = mix(this.zoomNow, zoom, t);
    const z = this.zoomNow;
    const hw = w / (2 * z),
      hh = h / (2 * z);
    let target = this.inFight
      ? arena
      : pos(this.avatar.x + 29, this.avatar.z - Math.min(138, hh * 0.34));
    if (this.area === "lodge") target.z = 515;
    // Move to the left edge while the glove is explained, so the whole
    // arch and its marker are already in view when the vines are named.
    // Keep following if the ranger walks back across the square.
    if (
      this.area === "village" &&
      !this.cleared &&
      !this.inFight &&
      (this.line === "gloveSparks" || this.line === "field")
    )
      target.x = Math.min(target.x, Math.max(hw, this.avatar.x - hw + 54));
    // Keep the padlock (z 256–321) above the fighters and below the HUD,
    // including during the rush. Brack retains his original framing.
    if (this.inFight)
      target = pos(
        arena.x,
        this.fight.boss ? arena.z + (h < 630 ? 41 : 25) : 451,
      );
    const edge = (x: number, extent: number, r: number) =>
      clamp(x, r, extent - r);
    const track = (v: number, f: number, r: number, max: number) => {
      let dest = edge(f, max, r);
      if (Math.abs(dest - v) < 12 && !force && !this.inFight && !this.first)
        dest = v;
      return edge(mix(v, dest, t), max, r);
    };
    this.cam = pos(
      track(this.cam.x, target.x, hw, 1536),
      track(this.cam.z, target.z, hh, 1024),
    );
    c.setZoom(z).centerOn(this.cam.x, this.cam.z);
    this.first = false;
    this.viewH = h;
    this.viewW = w;
  }
  screen(p: Point) {
    return {
      x: (p.x - this.cam.x) * this.zoomNow + this.viewW / 2,
      y: (p.z - this.cam.z) * this.zoomNow + this.viewH / 2,
    };
  }
  fromScreen(x: number, y: number) {
    return pos(
      (x - this.viewW / 2) / this.zoomNow + this.cam.x,
      (y - this.viewH / 2) / this.zoomNow + this.cam.z,
    );
  }
  drawWorld() {
    const time = pref.motion ? this.timeNow : 0,
      phase = time * 0.003,
      field = this.area === "village",
      p = this.nav.points;
    const busy = this.mode === "busy";
    const ground = this.floor;
    const boss = this.area === "bridge" && this.inFight;
    this.bg.x = boss ? 640 : 0;
    if (this.area !== "village") {
      for (const actor of [this.nell, ...Object.values(this.objects)])
        this.hide(actor);
      if (!busy || !this.inFight) this.hide(this.bug);
    }
    if (this.area === "village") {
      for (const k of [
        "pip",
        "bison",
        "bun",
        "award",
        "bell",
        "parent",
        "lift",
        "lever",
        "wheel",
        "beam",
        "extra",
      ])
        this.hide(this.objects[k]);
    }
    if (field || boss) {
      if (!boss) {
        this.place(
          this.nell,
          p.nell,
          !this.glove && time % 4200 < 1680 ? "wave" : "nell",
          false,
          0,
          1 + 0.012 * Math.sin(phase),
        );
        if (!this.cleared) this.place(this.vines, pathMouth, "vineCurtain");
        else this.hide(this.vines);
        if (!this.berry) {
          this.place(this.objects.basket, p.basket, "basket");
          this.objects.basket.body.angle =
            time % 4300 < 720 ? Math.sin(phase * 11) * 6 : 0;
        } else {
          this.hide(this.objects.basket);
          this.place(
            this.objects.extra,
            pos(p.basket.x + 42, p.basket.z - 12),
            this.j.run.starter === "turtle" ? "bat" : "turtle",
            false,
            Math.max(0, Math.sin(phase * 1.6)) * 8,
            1.38,
          );
        }
        if (this.cleared)
          this.place(
            this.objects.chest,
            p.chest,
            this.gateReady ? "treasure" : "chest",
          );
        else this.hide(this.objects.chest);
        if (!this.dock)
          this.place(
            this.objects.dock,
            p.dock,
            "medal",
            false,
            4 + Math.sin(phase) * 3,
          );
        else this.hide(this.objects.dock);
        if (this.jacket && !this.inFight && !this.store)
          this.place(
            this.objects.crystal,
            p.crystal,
            "crystal",
            false,
            3 + Math.sin(phase) * 2,
          );
        else this.hide(this.objects.crystal);
        this.hide(this.objects.charm);
        // The padlock sits on the seam until the rush dislodges it.
        if (
          this.inFight &&
          !this.mirrored &&
          !this.lastRoute &&
          !this.fight.unlocked
        ) {
          ground
            .lineStyle(12, 0x522712)
            .strokeCircle(1206, 276, 14)
            .lineStyle(7, 0xffdb70)
            .strokeCircle(1206, 276, 14)
            .fillStyle(0x572915)
            .fillRoundedRect(1178, 275, 56, 46, 8)
            .fillStyle(0xef982e)
            .fillRoundedRect(1181, 278, 50, 39, 6)
            .fillStyle(0xffda63)
            .fillRoundedRect(1183, 279, 46, 30, 4)
            .fillStyle(0x542b1b)
            .fillCircle(1206, 291, 6)
            .fillTriangle(1206, 290, 1201, 305, 1211, 305);
        }
        if (
          this.inFight &&
          this.fight.aimed &&
          (this.mode === "plan" || this.mode === "opening")
        ) {
          ground
            .lineStyle(7, 0x4e271e)
            .strokeEllipse(1235, 526, 160, 45)
            .lineStyle(4, 0xffdf5f)
            .strokeEllipse(1235, 526, 160, 45);
        }
      }
      if (boss && this.mode === "plan") {
        const x = this.fight.aimBell ? 1352 : 1235,
          z = this.fight.aimBell ? 504 : 526;
        ground
          .lineStyle(4, 0x75361d)
          .strokeEllipse(x, z, 106, 30)
          .lineStyle(3, 0xffdc5f)
          .strokeEllipse(x, z, 110, 34);
      }
      if (boss && this.fight.bell)
        this.place(
          this.objects.bell,
          pos(1352, 500),
          "bell",
          false,
          2 * Math.sin(phase * 3),
        );
      this.panel.visible = !this.lastRoute && !boss;
      this.pad.visible = this.mirror.visible =
        this.inFight && (!this.lastRoute || boss);
      this.pad.setPosition(927, 420);
      if (!busy) {
        this.panel.setScale(1, this.inFight && this.fight.round > 0 ? 0.62 : 1);
        if ((this.lastRoute && !boss) || (boss && this.j.run.safe))
          this.hide(this.bug);
        else if (this.inFight)
          this.place(
            this.bug,
            pos(1235, 523),
            this.mode === "opening"
              ? "wings"
              : rushing(this.fight)
                ? "charge"
                : "bug",
            false,
            0,
            1.18 + 0.02 * Math.sin(phase),
          );
        else
          this.place(
            this.bug,
            this.battlePoint,
            Math.sin(time * 0.0009) > 0.94 ? "wings" : "bug",
            Math.cos(time * 0.0009) > 0,
            Math.abs(Math.sin(phase * 2)) * 3,
          );
        if (
          (!boss && this.lastRoute === "spring") ||
          (this.inFight && this.fight.route === "spring")
        )
          this.place(
            this.objects.boost,
            this.inFight ? pos(927, 420) : p.spring,
            "spring",
            false,
            2 * Math.sin(phase),
            0.95,
          );
        else this.hide(this.objects.boost);
        if (this.inFight && this.fight.route === "mirror" && !this.mirrored)
          this.place(
            this.objects.reflect,
            pos(1041, 487),
            "mirror",
            false,
            Math.sin(phase) * 2,
            0.75,
          );
        else this.hide(this.objects.reflect);
      }
      this.door.clear();
      this.portal.visible = false;
      if (!boss && (this.lastRoute === "mirror" || this.mirrored)) {
        this.portal.visible = true;
        if (time > 0 && Math.random() < 0.24)
          this.sparks(pos(1207 + Math.sin(phase * 2) * 42, 339), 0xffff67, 1);
      }
      this.hide(this.objects.pup);
    } else {
      this.panel.visible = this.pad.visible = this.mirror.visible = false;
      this.door.clear();
      this.portal.visible = false;
      this.hide(this.vines);
      this.landmarks(phase);
    }
    if (!busy) {
      if (this.inFight) {
        this.place(
          this.heroArt,
          this.avatar,
          this.mode === "lost"
            ? "h0"
            : this.mode === "reward"
              ? "h15"
              : this.hero === "guard"
                ? "h14"
                : "h12",
          false,
          0,
          1.12 + 0.015 * Math.sin(phase),
        );
        this.place(
          this.fox,
          this.pet,
          "fox",
          false,
          Math.abs(Math.sin(phase)) * 3,
          1.17,
        );
      } else {
        const step = this.mode === "roam" && this.moving;
        const frame = step
          ? [1, 2, 3, 0][Math.floor(this.strides / 15) % 4]
          : 0;
        this.place(
          this.heroArt,
          this.avatar,
          "h" + (this.dir + frame),
          this.left,
          step ? Math.abs(Math.sin(this.strides / 9.6)) * 3 : 0,
          1 + 0.009 * Math.sin(phase),
        );
        const follow = this.movingPet && this.mode === "roam";
        this.place(
          this.fox,
          this.pet,
          follow ? (this.dir === 8 ? "backfox" : "runfox") : "fox",
          follow ? this.petLeft : this.pet.x > this.avatar.x,
          follow
            ? Math.abs(Math.sin(phase * 4)) * 9
            : Math.sin(phase * 1.3) * 2,
        );
      }
    }
    if (!this.inFight && this.mode === "roam") {
      const pt = this.avatar;
      ground
        .lineStyle(2.4, 0xfffaad, 0.92)
        .strokeEllipse(pt.x, pt.z, 67 + Math.sin(phase) * 4, 23);
      if (this.path.length) {
        let prev = pt;
        for (const q of this.path) {
          const d = distance(prev, q);
          for (let j = 11; j < d - 10; j += 16) {
            const x = mix(prev.x, q.x, j / d),
              z = mix(prev.z, q.z, j / d);
            ground
              .fillStyle(0x633918, 0.6)
              .fillCircle(x, z, 3.6)
              .fillStyle(0xfff6b1)
              .fillCircle(x, z, 2.7);
          }
          prev = q;
        }
        ground
          .lineStyle(3, 0x1e907c)
          .strokeEllipse(prev.x, prev.z, 34, 16)
          .lineStyle(2, 0xfffdce)
          .strokeEllipse(prev.x, prev.z, 40, 20);
      }
    }
    if (time > 0) {
      const g = this.graph;
      for (let i = 0; i < (this.area === "lodge" ? 0 : 86); i++) {
        const x =
          this.area === "bridge"
            ? (boss ? 1800 : 1135) + Math.sin(i * 42) * 118
            : field
              ? (i * 47.4) % 1536
              : 780 + Math.sin(i * 61) * (i < 21 ? 113 : 144);
        if (field && ((x > 453 && x < 730) || (x > 1222 && x < 1402))) continue;
        const y = field
          ? 863 + ((i * 17) % 72)
          : 376 + ((i * 95 + time * 0.046) % 631);
        const v = Math.sin(i * 10 + time * 0.004);
        if (v > 0.36)
          g.fillStyle(0xe8ffff, v * 0.79)
            .fillEllipse(x + v * 16, y, 16 * v, 2)
            .fillEllipse(x + v * 16, y, 1.7, v * 7);
      }
      if (field) {
        for (let i = 0; i < 20; i++) {
          const t = ((time + 67 * i) % 800) / 800;
          g.fillStyle(0xb8faff, 0.73).fillCircle(
            310 + Math.sin(17 * i) * 27 * t,
            569 + 56 * t * t,
            1.8,
          );
        }
        for (let i = 0; i < 6; i++) {
          const t = (time / 4900 + i / 6) % 1;
          g.fillStyle(0xfffeed, 0.45 * (1 - t)).fillCircle(
            261 + t * 59 + Math.sin(phase + i) * 4,
            102 - t * 104,
            9 + t * 22,
          );
        }
      }
      for (let i = 0; i < 21; i++) {
        const x = (i * 643 + time * 0.037 + Math.sin(phase + i) * 13) % 1536,
          z = (i * 541 + time * 0.028 + Math.sin(phase * 0.5 + i) * 28) % 1000;
        g.fillStyle(i % 2 ? 0xecf277 : 0xffc993, 0.89).fillEllipse(
          x,
          z,
          5 + 3 * Math.sin(i + phase * 2),
          3,
        );
      }
      if (!this.inFight) {
        for (let i = 0; i < 5; i++) {
          const x = 175 + i * 241 + Math.cos(i + phase * 0.41) * 51,
            z = 494 + ((i * 70) % 180) + Math.sin(phase * 0.71 + i) * 13;
          const w = 4 + Math.sin(time * 0.025 + i) * 2;
          g.fillStyle(0x5e3635).fillEllipse(x, z, 2, 8);
          for (let f of [-1, 1])
            g.fillStyle(i % 2 ? 0xffba34 : 0xfffdeb).fillEllipse(
              x + (f * w) / 2,
              z,
              w,
              7,
            );
        }
      }
    }
  }
  landmarks(phase: number) {
    const j = this.j,
      r = j.run,
      o = this.objects;
    if (this.area === "lodge") {
      this.place(
        o.pip,
        pos(1020, 555),
        r.ribbon ? "pipwin" : Math.sin(phase * 0.6) > 0.65 ? "pipready" : "pip",
        false,
        r.ribbon ? Math.abs(Math.sin(phase)) * 7 : 0,
        1 + 0.013 * Math.cos(phase),
      );
      this.place(
        o.bison,
        pos(1157, 631),
        Math.sin(phase * 0.45) > 0.8 ? "bisonup" : "bison",
        false,
        0,
        1 + 0.02 * Math.sin(phase),
      );
      this.place(
        o.pup,
        pos(1401, 581),
        r.walkWith === "pup" ? growthArt(r.starter, r) : "pup",
        false,
        3 * Math.sin(phase),
        1.2,
      );
      if (r.bunny)
        this.place(
          o.bun,
          pos(1294, 668),
          "bun",
          false,
          Math.max(0, Math.sin(phase * 2)) * 9,
        );
      if (r.ribbon)
        this.place(
          o.award,
          pos(536, 315),
          "medal",
          false,
          1.6 * Math.sin(phase),
        );
      for (let i = 0; i < 14; i++)
        this.graph
          .fillStyle(0xffcf53, 0.5 + 0.45 * Math.sin(phase + i))
          .fillCircle(
            1400 + 27 * Math.cos(i * 83 + phase),
            334 - ((phase * 27 + i * 22) % 80),
            2.8,
          );
      return;
    }
    if (this.area === "mill") {
      const u = j.rescuing ? j.liftUp : r.recruit ? 1 : 0;
      this.place(o.wheel, pos(741, 224), "wheel", false, 0, 1.02);
      o.wheel.body
        .setOrigin(0.5, 0.5)
        .setPosition(742, 145)
        .setAngle(r.lifted ? this.timeNow * 0.068 : 0)
        .setDepth(55);
      const z = 405 - 147 * u,
        x = 800 + 110 * (1 - u);
      if (r.lifted || j.hoist) {
        const y = j.hoist < 1 && !r.recruit ? 248 + 157 * j.hoist : z;
        this.floor.lineStyle(4, 0x684321).lineBetween(810, 180, x, y - 46);
        this.place(o.lift, pos(x, y), "basketlift");
        const count = r.rows.find((e) => e.step === 1)?.outside ?? 4;
        for (let i = 0; i < count; i++)
          this.floor.fillStyle(0xffec70, 1).fillCircle(676 + i * 28, 224, 7);
      }
      if (!r.recruit)
        this.place(
          o.pup,
          pos(x, z - 13),
          "pup",
          false,
          3 * Math.sin(phase),
          0.79,
        );
      if (!j.rescuing && r.lifted && !r.recruit)
        this.place(o.lever, pos(790, 273), "lever");
      if ((!r.lifted || j.hoist < 1) && !r.recruit) {
        const away = j.hoist;
        this.place(
          this.bug,
          pos(742 + away * 325, 183 - away * 215),
          away > 0 || Math.sin(phase) > 0.55 ? "wings" : "bug",
          false,
          3 * Math.sin(phase),
          0.75,
        );
      }
      return;
    }
    const board = this.door;
    for (let i = 0; i < 14; i++) {
      const x = 973,
        y = 486 - i * 14;
      const w = 4;
      board
        .fillStyle(0x57311b)
        .fillRect(x - 3, y - 3, w + 5, 132)
        .fillStyle(i % 2 ? 0xb3703a : 0xd59350)
        .fillRect(x, y, w, 122)
        .fillStyle(0xf6c676)
        .fillRect(x, y, w, 5)
        .fillRect(x, y + 114, w, 4)
        .fillStyle(0x67412a)
        .fillCircle(x + w / 2, y + 14, 3)
        .fillCircle(x + w / 2, y + 108, 3);
    }
    for (const y of [486, 605])
      for (let i = 0; i <= 4; i++) {
        const x = 972,
          v = y - i * 42;
        board
          .fillStyle(0x533220)
          .fillRoundedRect(x - 9, v - 33, 18, 38, 4)
          .fillStyle(0xe5a848)
          .fillCircle(x, v - 33, 10);
      }
    this.place(o.parent, pos(1449, 554), "parent", false, 2 * Math.sin(phase));
    this.place(o.lever, pos(909, 510), "lever", false, 0, 1.3);
    if (!r.safe)
      this.place(
        this.bug,
        pos(792, 553),
        Math.sin(phase) > 0.55 ? "ramup" : "ram",
        false,
        2 * Math.sin(phase),
        1.58,
      );
  }
  update(_ts: number, dt: number) {
    if (this.trail?.active) return this.trail.tick(dt);
    if (!this.ui) return;
    if (this.paused) sound.quietMusic();
    if (this.ending) {
      if (!this.paused && !document.hidden) {
        sound.step(this.ending.way.beat === "trainOut" ? "rail-2" : "field");
        const arrived = this.ending.tick(performance.now());
        const atStation = this.ending.way.beat === "trainOut" || arrived;
        if (atStation && this.trail.stationReady() && arrived) {
          this.j.depart();
          // Paint and position the labels in the same frame as the swap.
          this.trail.tick(0);
        }
      }
      return;
    }
    if (this.prologue) {
      if (!this.paused && !document.hidden) {
        const exit = this.prologue.tick(performance.now());
        if (exit) this.act(exit);
      }
      return;
    }
    const delta = Math.min(45, dt);
    if (!this.paused) {
      if (
        this.mode === "math" &&
        this.j.run.task &&
        this.j.run.task.stage !== "done" &&
        !document.hidden
      )
        this.j.run.task.duration += delta;
      if (this.mode === "math" && !document.hidden) this.j.tickBoard(delta);
      this.timeNow += delta;
      this.syncCharm();
      const rescue = this.mode !== "busy" && rescueNext(this.line);
      if (!document.hidden && (nextCue(this.line) || rescue)) {
        if (sound.speaking)
          this.cueAt =
            this.timeNow + (this.mode === "talk" ? 1700 : rescue ? 180 : 550);
        else if (
          this.timeNow >= this.cueAt &&
          (rescue || this.mode === "roam" || pref.voice)
        )
          this.advanceCue();
      }
      this.j.tickOuting(delta);
      sound.step(millbrookMusic(this));
      if (this.mode === "roam") this.move(delta);
      this.nav.grid.warm(this.avatar.x, this.avatar.z, 350);
    }
    if (!this.ui.rescueCanvas) {
      this.cameraFrame(delta);
      this.floor.clear();
      this.graph.clear();
      this.drawWorld();
    }
    const seq = this.active;
    if (seq) {
      if (this.fightCaption && sound.speaking && !this.paused)
        seq.at = Math.max(seq.at, this.timeNow - seq.duration + 160);
      const u = clamp((this.timeNow - seq.at) / seq.duration, 0, 1);
      seq.tick(u);
      if (u >= 1) {
        this.active = undefined;
        seq.end();
      }
    }
    this.effects = this.effects.filter((d) => {
      if (!this.paused) d.age += delta;
      const u = d.age / d.life;
      if (u >= 1) return false;
      const x = d.x + u * d.dx,
        y = d.z + u * d.dy + u * u * 45,
        s = d.size * (1 - u);
      this.graph
        .fillStyle(d.color, 1 - u * u)
        .fillEllipse(x, y, s * 3, s)
        .fillEllipse(x, y, s, s * 3);
      return true;
    });
    this.ui.follow();
  }
}
new Phaser.Game({
  type: location.search.includes("canvas") ? Phaser.CANVAS : Phaser.AUTO,
  parent: "world",
  transparent: false,
  backgroundColor: "#24483e",
  scene: [Millbrook],
  disableContextMenu: true,
  banner: false,
  audio: { noAudio: true },
  loader: { imageLoadType: "HTMLImageElement" },
  scale: { mode: Phaser.Scale.RESIZE, width: innerWidth, height: innerHeight },
  render: {
    antialias: true,
    roundPixels: false,
    powerPreference: "high-performance",
  },
  input: { keyboard: false, touch: false, mouse: false },
});

import { arriveEast, commitEast, eastSnapshot, restoreGates } from "./east/restore";
import { arrivals, dispatch as eastDispatch, stamp, type RouteAction } from "./east/route";
import type { EastCommand, EastState, RideControl, FightMove } from "./east/contract";
import { advanceRide, restoreRide, rideInput, type Ride } from "./east/ride";
import { mountRideControls } from "./east/rideInput";
import { checkLoad, editLoad, type LoadEvidence, type LoadJob } from "./east/loads";
import { loadKeyAction, loadView } from "./east/loadView";
import "./east/load.css";
import { nextLoadReview } from "./problemSession";
import {
  caption as eastCaption,
  cueSequence,
  eastCues,
  sayCue as sayEastCue,
  type EastCueId,
} from "./east/cues";
import {
  closeStage,
  finished as stageFinished,
  pauseStage,
  prepareStage,
  present as stagePresent,
  replayStage,
} from "./east/stage";
import { fightView, playFight } from "./east/fightView";
import { drawEastMap } from "./longwayMap";
import { crew } from "./valley";
import { pinArt, shellCard, swimmerPortrait, pinPortrait } from "./pins";
import { eastMusic, nextBossTrack, trailMusic } from "./music";
import { farTail } from "./longwayCreek";
import { growthArt, growthName } from "./growth";
import { playPackGrowth, starterCard } from "./packGrowth";
import { bakeryOrder, collectBakeryMark } from "./rescue";
import type { Run } from "./journey";
import type { Millbrook } from "./main";
import {
  type Expedition,
  places,
  createExpedition,
  trailParty,
  jobs,
  reward,
  stops,
} from "./expedition";
import {
  verified,
  reviewTask,
  pathway,
  nextIndex,
  objectives,
  work,
  lessons,
  readiness,
  fact,
  freshProblem,
  refs,
  summary,
  tierLevel,
  answer,
  submitWork,
  result,
  question,
  nextTask,
  signature,
  isAdd,
  type RecordRow,
  type Problem,
} from "./academy";
import {
  routes,
  newRide,
  drawRide,
  railStep,
  resetFork,
  setDirection,
} from "./rail";
import {
  mates,
  clash,
  penalty,
  turn,
  incoming,
  resolveTurn,
  rollRun,
  type MineFight,
  type FightEvent,
  type Mate,
  type Action,
  type Target,
} from "./mining";
import {
  eastCueBar,
  panel,
  bar,
  btn,
  pic,
  reader,
  notice,
  rails,
  updateRail,
  school,
  handleWork,
  message,
  battleUI,
} from "./trailUI";
import { image, sound, preferences as pref, type Line } from "./sound";
import { advance, outerPlace, pos, distance, type Point } from "./navigation";
import { WalkGrid } from "./walk-grid.mjs";
import grade from "./grade1.json";
import lines from "./lines.json";
import "./trail.css";
import { Range } from "./range";
type Spot = {
  id: string;
  name: string;
  art: string;
  x: number;
  y: number;
  size: number;
  goal?: boolean;
  door?: boolean;
};
const clamp = (n: number, min: number, max: number) =>
  Math.max(min, Math.min(max, n));
// Bottom centre of the wheels on east.webp, from the mine to the bridge.
const railPath = [
  [1390, 305], [1320, 359], [1240, 400], [1150, 417], [1060, 425],
  [970, 434], [880, 444], [790, 456], [700, 475], [618, 501],
  [561, 529], [514, 568], [496, 616], [510, 669], [548, 736],
  [583, 810], [606, 891], [627, 980], [650, 1070], [676, 1160], [705, 1250],
];
// Walking destinations relative to each story target, in map pixels.
// Continue places the grown friend 115 px to the left and Crumb below.
// Leave the speaker, the next handle and the cart clear in both views.
const eastApproach: Partial<Record<string, [number, number]>> = {
  "east:otto": [200, -40],
  "east:tess": [-145, 22],
  "station:otto": [195, 25],
  "station:cart": [-145, -24],
  "mine:tess": [185, 25],
  "mine:cart": [-145, -24],
  "repair:claw": [210, 22],
  "repair:lever": [95, 108],
  "repair:mara": [140, 25],
  "repair:switch": [125, 12],
  "repair:cart": [125, 12],
  "yard:clatter": [-188, 42],
  "yard:cart": [-160, 28],
  "river:tess": [-145, -36],
  "river:cart": [-155, 0],
  "forge:foreman": [-175, 35],
  "forest:tess": [190, 25],
  "forest:bird": [-128, 22],
};
const names: Record<string, string> = {
  square: "Village square",
  lodge: "Ranger Lodge",
  ...Object.fromEntries(Object.entries(places).map(([k, v]) => [k, v.name])),
};
const toys = ["fox", "turtle", "bat", "pup", "bun", "claw", "bird", "bison"];
const actor = [
  "nell",
  "otto",
  "gus",
  "mara",
  "tess",
  "pip",
  "tilly",
  "reed",
  "juniper",
];
const voices = new Map(Object.entries(lines).map(([k, v]) => [v, k as Line]));
const stock = [
  ["berry", "Bread", "Heal once in a mine battle.", 5],
  ["bag", "Delivery bag", "Find one more coin with each delivery.", 15],
  ["medal", "Brass cart trim", "Give your cart a golden glow.", 25],
  ["jacket", "Padded jacket", "Two extra hearts in the mines.", 40],
] as const;
const rounds = [
  ["bakery", "market", "shop", "market", "pier", "market"],
  ["market", "bakery", "market", "orchard", "market", "shop"],
  ["station", "east", "hall", "east", "station", "east"],
  ["mine", "repair", "mine", "east", "station", "east"],
  ["yard", "river", "yard", "repair", "mine", "yard"],
  ["station", "east", "hall", "east", "mine", "east"],
];
const mail = [
  "Fill the trays",
  "Deliver rolls",
  "Load the train",
  "Ship full carts",
  "Pack the orders",
  "Check the cargo",
];
const session = Date.now().toString(36);
export class Trail {
  range = new Range(this);
  root = document.createElement("div");
  cv = document.createElement("canvas");
  stageHost = document.createElement("div");
  eastOverlay = document.createElement("div");
  hud = document.createElement("div");
  ctx = this.cv.getContext("2d")!;
  timer = 0;
  lock = 0;
  stepTime = 0;
  last = 0;
  heading = 0;
  flip = false;
  walking = false;
  speed = 0;
  clock = 0;
  auto = false;
  quick = false;
  lastMove = 0;
  imgs = new Map<string, HTMLImageElement>();
  keys = new Set<string>();
  path: Point[] = [];
  friend = pos(720, 710);
  mate = pos(636, 713);
  tail: Point[] = [];
  target = "";
  grid?: WalkGrid;
  spots: Spot[] = [];
  readText = "";
  popup = "";
  sub = "";
  burst = "";
  burstLeft = 0;
  session = session;
  turnStart = 0;
  guard = false;
  swipe = 0;
  acc = 0;
  testSound = false;
  camera = { x: 0, y: 0, k: 1 };
  private eastAt = 0;
  private brakeAt = 0;
  private lineId = "";
  private reportCopy?: Run;
  private rideUI?: { paint(ride: Ride): void; destroy(): void };
  private activeRide?: Ride;
  private rideCaption = "";
  private rideCaptionLeft = 0;
  private rideCaptionIds: string[] = [];
  private fightBusy = false;
  private fightCaption = "";
  private fightCaptionIds: string[] = [];
  private loadCueKey = "";
  private loadCelebration?: LoadJob;
  private stageKey = "";
  private wheelsRunning = false;
  get east() {
    return this.s.east && eastSnapshot(this.r, this.g.j.slot, this.g.jacket, this.g.charm, this.g);
  }
  private eastPhase() {
    return this.s.east && this.s.view !== "range" ? this.s.east.phase : undefined;
  }
  private speakEastIds(ids: string[], control?: HTMLButtonElement) {
    if (!ids.length || !pref.voice) return;
    const expanded = ids.flatMap((id) =>
      Object.hasOwn(eastCues, id)
        ? [id]
        : id.startsWith("row")
          ? cueSequence(id, { pupName: this.r.name })
          : [],
    );
    const keys = expanded
      .filter((id): id is EastCueId => Object.hasOwn(eastCues, id))
      .map((id) => eastCues[id].key as Line);
    if (keys.length) sound.readSequence(keys, control);
  }
  private setWheels(on: boolean) {
    if (on === this.wheelsRunning) return;
    this.wheelsRunning = on;
    if (on) sound.eastFx("wheels");
    else sound.stopWheels();
  }
  private tearDownEastUI(keep?: "ride" | "load" | "fight" | "cue") {
    if (keep !== "ride") {
      if (this.rideUI) {
        this.rideUI.destroy();
        this.rideUI = undefined;
      }
      this.activeRide = undefined;
      this.rideCaption = "";
      this.rideCaptionLeft = 0;
      this.rideCaptionIds = [];
      this.setWheels(false);
    }
    if (keep !== "cue" && keep !== "load") {
      closeStage(this.stageHost);
      this.stageKey = "";
    }
    if (keep !== "load") {
      this.loadCueKey = "";
      if (keep !== "walk" as never) this.loadCelebration = undefined;
    }
    if (keep !== "fight") {
      this.fightCaption = "";
      this.fightCaptionIds = [];
    }
    if (!keep || keep === "cue") {
      this.eastOverlay.replaceChildren();
    }
  }
  private playStageCue(cue: NonNullable<EastState["cue"]>) {
    if (cue.id === "row49.6") sound.eastFx("chirp");
    if (cue.id === "row38.4") sound.eastFx("crab");
    const readerBtn = this.hud.querySelector<HTMLButtonElement>('[data-x="read"]') ?? undefined;
    sayEastCue(cue, readerBtn);
  }
  private playSilentShotFx(id: string) {
    if (id === "stopped") {
      sound.eastFx("brake");
      sound.eastFx("stop");
    } else if (id === "aligned") sound.eastFx("magnet");
    else if (id === "lift") sound.eastFx("lift");
    else if (id === "shutoff") sound.eastFx("motor");
  }
  private showRideCaption(ids: string[]) {
    const expanded = ids.flatMap((id) =>
      Object.hasOwn(eastCues, id) ? [id] : cueSequence(id, { pupName: this.r.name }),
    );
    const text = expanded.map((id) => eastCaption(id)).filter(Boolean).join(" ");
    if (!text) return;
    this.rideCaptionIds = expanded;
    this.rideCaption = text;
    this.rideCaptionLeft = 4500;
    this.paintRideCaption();
    this.speakEastIds(expanded);
  }
  private paintRideCaption() {
    let el = this.eastOverlay.querySelector<HTMLElement>(".er-caption");
    if (!this.rideCaption) {
      el?.remove();
      return;
    }
    if (!el) {
      el = document.createElement("div");
      el.className = "er-caption";
      el.setAttribute("aria-live", "polite");
      this.eastOverlay.append(el);
    }
    el.textContent = this.rideCaption;
  }
  private showFightCaption(ids: string[]) {
    const filtered = ids.filter((id) => id !== "row42.3" && id !== "row48.2");
    if (!filtered.length) return;
    const expanded = filtered.flatMap((id) =>
      Object.hasOwn(eastCues, id) ? [id] : cueSequence(id, { pupName: this.r.name }),
    );
    const text = expanded.map((id) => eastCaption(id)).filter(Boolean).join(" ");
    if (!text) return;
    this.fightCaptionIds = expanded;
    this.fightCaption = text;
    this.paintFightCaption();
    this.speakEastIds(expanded);
  }
  private paintFightCaption() {
    let el = this.eastOverlay.querySelector<HTMLElement>(".ef-caption");
    if (!this.fightCaption) {
      el?.remove();
      return;
    }
    if (!el) {
      el = document.createElement("div");
      el.className = "ef-caption";
      el.setAttribute("aria-live", "polite");
      this.eastOverlay.append(el);
    }
    el.textContent = this.fightCaption;
  }
  private fightFx(e: FightEvent) {
    switch (e.kind) {
      case "bounce": sound.eastFx("plateBounce"); break;
      case "strip": sound.eastFx("plateBreak"); break;
      case "cart": sound.eastFx("plateBreak"); break;
      case "strike": case "friend": case "hit": case "counter": sound.eastFx("armHit"); break;
      case "repair": sound.eastFx("armRepair"); break;
      case "block": sound.eastFx("block"); break;
      case "reverse": sound.eastFx("belt"); break;
      case "charge": sound.eastFx("load"); break;
      case "care": sound.eastFx("wheels"); break;
    }
  }
  private handleRideControl(control: RideControl) {
    const east = this.east;
    if (!east || east.phase !== "ride" || !this.activeRide) return;
    const prev = this.activeRide;
    const next = rideInput(prev, control);
    if (next === prev) return;
    this.activeRide = next;
    this.s.assist = next.help;
    this.s.slow = next.slow;
    if (control.control === "left" || control.control === "right") sound.eastFx("rail");
    else if (control.control === "brake" && control.down) sound.eastFx("brake");
    else if (control.control === "glove" && !prev.gate && next.gate) sound.eastFx("gate");
    if (next.detail.paused) this.setWheels(false);
    if (next.detail.cues.length) this.showRideCaption(next.detail.cues);
    this.rideUI?.paint(next);
    this.sendEast({ ...stamp(east), type: "ride", result: next }, { deferRender: true });
    this.save();
  }
  private handleRideListen(ids?: string[]) {
    const list = ids?.length ? ids : this.rideCaptionIds.length ? this.rideCaptionIds : ["row59.1"];
    this.showRideCaption(list);
  }
  private appendLoadEvidence(ev: LoadEvidence) {
    const s = this.s;
    if (s.book.some((r) => r.at === ev.at && r.ref === ev.ref && r.a === ev.a)) return;
    s.book.push(ev);
    if (ev.accepted && !ev.warmup && !ev.example) {
      const doneCount = s.book.filter((r) => r.lesson === ev.lesson && r.independent && !r.example).length;
      s.reviewAt[ev.lesson] = nextLoadReview(ev.at, Math.max(0, doneCount - 1));
    }
  }
  private async handleEastLoad(cmd: string) {
    if (cmd === "continue-load" && this.loadCelebration) {
      this.loadCelebration = undefined;
      this.eastOverlay.replaceChildren();
      closeStage(this.stageHost);
      this.stageKey = "";
      this.draw();
      return;
    }
    const east = this.east;
    if (!east || east.phase !== "load" || !east.job) return;
    const token = stamp(east);
    const job = east.job as LoadJob;
    if (cmd === "listen") {
      const next = editLoad(job, "listen");
      this.speakEastIds(next.draft.cue);
      return;
    }
    if (cmd === "check") {
      const checked = checkLoad(job, Date.now());
      if (checked === job) return;
      if (checked.evidence && (checked.outcome === "accepted" || (checked.outcome === "missed" && job.source === "combat"))) {
        this.appendLoadEvidence(checked.evidence);
      }
      if (checked.outcome === "accepted") sound.eastFx("load");
      if (job.source === "combat" && (checked.outcome === "accepted" || checked.outcome === "missed") && east.fight) {
        const prevFight = east.fight as MineFight;
        this.sendEast({ ...token, type: "load", result: checked }, { deferRender: true });
        const afterEast = this.east;
        const nextFight = afterEast?.fight as MineFight | undefined;
        if (nextFight) {
          this.loadCueKey = "";
          closeStage(this.stageHost);
          this.stageKey = "";
          this.fightBusy = true;
          this.renderEastFightDom(east, prevFight);
          await playFight(this.eastOverlay, nextFight, (ev) => this.fightFx(ev));
          this.fightBusy = false;
          if (this.east?.fight) {
            this.renderEastFightDom(this.east, this.east.fight as MineFight);
            if (nextFight.cues.length) this.showFightCaption(nextFight.cues);
          }
          this.save();
          return;
        }
      }
      if (job.source === "wild" && checked.outcome === "accepted" && east.fight) {
        const prevFight = east.fight as MineFight;
        const repaired = resolveTurn(prevFight, { move: "care", load: "accepted" });
        this.sendEast({ ...token, type: "load", result: checked }, { deferRender: true });
        this.loadCueKey = "";
        closeStage(this.stageHost);
        this.stageKey = "";
        this.fightBusy = true;
        this.renderEastFightDom(east, prevFight);
        await playFight(this.eastOverlay, repaired, (ev) => this.fightFx(ev));
        sound.eastFx("stop");
        this.fightBusy = false;
        this.tearDownEastUI();
        this.draw();
        return;
      }
      if (checked.outcome === "accepted" && (job.source === "story" || job.source === "side")) {
        this.loadCelebration = checked;
        this.sendEast({ ...token, type: "load", result: checked }, { deferRender: true });
        this.renderEastLoadDom(checked);
        return;
      }
      this.sendEast({ ...token, type: "load", result: checked });
      return;
    }
    const edited = editLoad(job, cmd);
    if (edited === job) return;
    if (cmd.startsWith("touch:") || cmd === "add:1") sound.eastFx("crystal");
    else if (cmd === "pack" || cmd === "add:0" || cmd === "pour") sound.eastFx("load");
    this.sendEast({ ...token, type: "load", result: edited });
  }
  private renderEastLoadDom(job: LoadJob) {
    const html = loadView(job, {
      art: (name) => image(name),
      caption: (id) =>
        cueSequence(id, { pupName: this.r.name })
          .map((part) => eastCaption(part))
          .filter(Boolean)
          .join(" "),
      reducedMotion: !pref.motion,
    });
    this.eastOverlay.innerHTML = html;
    if (job.outcome === "accepted" && this.loadCelebration) {
      const barEl = this.eastOverlay.querySelector(".load-accepted-bar");
      if (barEl) {
        const cont = document.createElement("button");
        cont.type = "button";
        cont.className = "load-btn load-primary";
        cont.dataset.x = "continue-load";
        cont.textContent = "Continue ›";
        barEl.append(cont);
      }
    }
  }
  private renderEastFightDom(east: EastState, fight: MineFight) {
    const token = stamp(east);
    fightView(this.eastOverlay, fight, {
      ranger: this.hero + "4",
      pupName: east.crumb.name,
      portrait: (id) =>
        id === "swimmer"
          ? "swimmer"
          : (east.grown.includes(id) ? "longway/" : "") + id,
      move: async (choice: FightMove) => {
        if (this.fightBusy) return;
        const cur = this.east;
        if (!cur || cur.phase !== "fight" || !cur.fight) return;
        const curToken = stamp(cur);
        if (choice.move === "retry") {
          this.fightCaption = "";
          this.sendEast({ ...curToken, type: "retry" });
          return;
        }
        const liveFight = cur.fight as MineFight;
        const next = choice.move === "run" ? rollRun(liveFight) : resolveTurn(liveFight, choice);
        if (next === liveFight) return;
        this.fightCaption = "";
        this.sendEast({ ...curToken, type: "fight", result: next }, { deferRender: true });
        this.fightBusy = true;
        await playFight(this.eastOverlay, next, (ev) => this.fightFx(ev));
        this.fightBusy = false;
        const updated = this.east;
        if (updated?.phase === "fight" && updated.fight) {
          this.renderEastFightDom(updated, updated.fight as MineFight);
          if (next.cues.length) this.showFightCaption(next.cues);
        } else {
          this.tearDownEastUI();
          this.draw();
        }
      },
      load: () => {
        if (this.fightBusy) return;
        const cur = this.east;
        if (!cur || cur.phase !== "fight") return;
        this.fightCaption = "";
        this.sendEast({ ...stamp(cur), type: "loadCart", book: this.s.book, at: Date.now() });
      },
      care: () => {
        if (this.fightBusy) return;
        const cur = this.east;
        if (!cur || cur.phase !== "fight") return;
        this.fightCaption = "";
        this.sendEast({ ...stamp(cur), type: "care", book: this.s.book, at: Date.now() });
      },
      leave: () => {
        if (this.fightBusy) return;
        const cur = this.east;
        if (!cur || cur.phase !== "fight") return;
        this.fightCaption = "";
        this.sendEast({ ...token, ...stamp(cur), type: "leaveFight" });
      },
      cue: (id: string) => this.showFightCaption([id]),
    });
    this.paintFightCaption();
  }
  private syncEastUI(east: EastState, prev?: EastState) {
    if (this.popup) {
      pauseStage(true, this.stageHost);
      this.setWheels(false);
      this.eastOverlay.hidden = true;
      return;
    }
    this.eastOverlay.hidden = false;
    pauseStage(false, this.stageHost);
    if (this.loadCelebration) {
      this.renderEastLoadDom(this.loadCelebration);
      return;
    }
    if (east.phase === "walk" || east.phase === "post") {
      this.tearDownEastUI();
      return;
    }
    if (east.phase === "cue" && east.cue) {
      this.tearDownEastUI("cue");
      const key = east.lastActionId + ":" + east.cue.id;
      if (this.stageKey !== key) {
        this.stageKey = key;
        const cueObj = east.cue;
        stagePresent(east, cueObj, {
          root: this.stageHost,
          skin: this.r.skin,
          reduced: !pref.motion,
          drawEastMap: (c, elapsed, motion, picture) => drawEastMap(c, elapsed, motion, picture),
          sayCue: (cue) => this.playStageCue(cue),
        });
        if (!cueObj.id.startsWith("row")) this.playSilentShotFx(cueObj.id);
      }
      return;
    }
    if (east.phase === "ride" && east.ride) {
      this.tearDownEastUI("ride");
      if (!this.rideUI) {
        const restored = restoreRide(east.ride);
        restored.detail.rail.gold = east.gear.trim;
        this.activeRide = restored;
        this.rideUI = mountRideControls(
          this.eastOverlay,
          this.art,
          (ctrl) => this.handleRideControl(ctrl),
          (ids) => this.handleRideListen(ids),
        );
        this.rideUI.paint(restored);
        // Have the place it ends at ready to draw before the cart gets there.
        void this.art(places[arrivals[restored.route]].ground).decode().catch(() => {});
        if (restored.route === 0 && !restored.replay && !east.rideTipDone) {
          this.showRideCaption(["row59.1"]);
        }
      } else if (this.activeRide) {
        this.activeRide.detail.rail.gold = east.gear.trim;
        this.rideUI.paint(this.activeRide);
      }
      return;
    }
    if (east.phase === "load" && east.job) {
      this.tearDownEastUI("load");
      const bgKey = "load:" + east.map + ":" + east.job.item;
      if (this.stageKey !== bgKey) {
        this.stageKey = bgKey;
        stagePresent(
          east,
          { id: "load", scene: east.map, actors: [], contacts: {}, audio: east.map },
          { root: this.stageHost, skin: this.r.skin, reduced: !pref.motion },
        );
      }
      const job = east.job as LoadJob;
      this.renderEastLoadDom(job);
      const cueKey = job.item + ":" + job.attempt + ":" + job.draft.cue.join(",");
      if (cueKey !== this.loadCueKey) {
        this.loadCueKey = cueKey;
        if (job.draft.cue.length) this.speakEastIds(job.draft.cue);
      }
      return;
    }
    if (east.phase === "fight" && east.fight && !this.fightBusy) {
      this.tearDownEastUI("fight");
      const fight = east.fight as MineFight;
      const mount = () => {
        if (this.east?.phase !== "fight" || this.fightBusy) return;
        this.renderEastFightDom(this.east, this.east.fight as MineFight);
        if (!prev?.fight && fight.encounter === "wild" && fight.cues.length) {
          this.showFightCaption(fight.cues);
        }
      };
      void prepareStage().then(mount, mount);
    }
  }
  private sendEast(command?: EastCommand | RouteAction, opts?: { deferRender?: boolean }) {
    const old = this.east;
    if (!old || !command) return;
    const s = this.s;
    const next = eastDispatch(old, command, {
      help: s.assist,
      slow: s.slow,
      book: s.book,
      at: Date.now(),
    });
    if (old === next) return;
    this.popup = "";
    this.keys.clear();
    this.path = [];
    this.target = "";
    commitEast(this.r, next);
    this.g.charm = !!next.gear.charms;
    this.g.store = !!next.gear.storedShield;
    this.g.berry = !!next.gear.berry;
    if (old.fight?.outcome !== "lost" && next.fight?.outcome === "lost") s.failures++;
    if (old.stop !== next.stop) s.activeJob = undefined;
    if (old.map !== next.map) {
      const [x, , u, v] = places[next.map].limits;
      s.x = (x + u) / 2;
      s.y = v - 75;
      this.loadMap();
    }
    this.eastAt = this.timer;
    s.dialog = undefined;
    s.view = "world";
    if (next.phase === "post") {
      this.tearDownEastUI();
      sound.stopEastFx();
      this.range.enter("arrival");
      return;
    }
    if (next.phase === "walk" && next.offers?.length) this.popup = "team";
    this.refreshSpots();
    if (!opts?.deferRender) {
      this.draw();
      this.syncEastUI(next, old);
    } else {
      this.save();
    }
  }
  private travel() {
    const s = this.s;
    if (!s.east || s.view !== "world" || s.east.phase !== "walk") return;
    this.popup = "";
    if (s.east.home) {
      const saved = s.east.home;
      delete s.east.home;
      Object.assign(s, saved);
      this.loadMap();
      this.draw();
    } else {
      s.east.home = { map: s.map, x: s.x, y: s.y };
      this.place("pier");
    }
  }
  get r() {
    return this.reportCopy ?? this.g.j.run;
  }
  get s(): Expedition {
    return (this.r.expedition ??= createExpedition(this.r.starter));
  }
  get hero() {
    return "hab"[this.r.skin];
  }
  get members() {
    return [
      this.r.starter,
      ...(this.r.recruit ? ["pup"] : []),
      ...(this.r.bunny ? ["bun"] : []),
      ...(this.s.step > 9 ? ["claw"] : []),
    ] as Mate[];
  }
  get xp() {
    return (
      this.s.xp +
      (this.g.wins ? 25 : 0) +
      (this.r.done ? 120 : 0) +
      (this.r.ribbon ? 25 : 0) +
      (this.r.bunny ? 30 : 0) +
      (this.g.secret ? 10 : 0) +
      (this.g.seen.size ? 15 : 0)
    );
  }
  get level() {
    return [
      0, 100, 250, 450, 700, 1000, 1400, 1800, 2300, 2900, 3500, 4100, 4800,
      5600, 6400, 7200, 8100, 9100, 10200, 11500,
    ].filter((x) => this.xp >= x).length;
  }
  get active() {
    return this.root.isConnected;
  }
  get stage() {
    return stops[Math.min(stops.length - 1, this.s.step)];
  }
  constructor(public g: Millbrook) {
    this.root.id = "beyond";
    this.stageHost.className = "east-stage-host";
    this.eastOverlay.className = "east-overlay";
    this.hud.className = "xui";
    this.root.append(this.cv, this.stageHost, this.eastOverlay, this.hud);
    this.eastOverlay.addEventListener("click", (e) => {
      const b = (e.target as HTMLElement).closest<HTMLButtonElement>(".east-load [data-x]");
      if (!b || b.disabled) return;
      sound.unlock();
      void this.handleEastLoad(b.dataset.x!);
    });
    this.hud.addEventListener("click", (e) => {
      const b = (e.target as HTMLElement).closest<HTMLButtonElement>(
        "[data-x]",
      );
      if (!b || b.disabled) return;
      this.quick = e.detail === 0;
      this.act(b.dataset.x!);
    });
    this.root.addEventListener("pointerdown", (e) => {
      sound.unlock();
      if (this.s.east) sound.prepareEastFx();
      if (this.s.view === "range") {
        if (e.target === this.cv) this.range.point(e.clientX, e.clientY);
        return;
      }
      const phase = this.eastPhase();
      if (phase && phase !== "walk") return;
      if (this.loadCelebration) return;
      const id = (e.target as HTMLElement).closest<HTMLElement>("[data-x]")
        ?.dataset.x;
      if (id === "brake" || id === "fast") {
        this.keys.add(id);
        (e.target as HTMLElement).setPointerCapture(e.pointerId);
      }
      if (!this.popup && this.s.view === "ride" && e.target === this.cv) {
        this.act(e.clientX < this.cv.clientWidth / 2 ? "left" : "right");
        return;
      }
      if (this.popup || this.s.view !== "world" || e.target !== this.cv) return;
      const { x, y, k } = this.camera,
        p = pos(x + e.clientX / k, y + e.clientY / k);
      const spot = this.spots.find(
        (o) =>
          Math.abs(o.x - p.x) < 56 && p.z > o.y - o.size - 30 && p.z < o.y + 23,
      );
      if (spot) this.walk(spot);
      else {
        this.auto = performance.now() - this.lastMove < 310;
        this.lastMove = performance.now();
        this.walkTo(p);
      }
    });
    for (const evt of ["pointerup", "pointercancel"])
      this.root.addEventListener(evt, () => {
        this.keys.delete("fast");
        this.keys.delete("brake");
      });
    window.addEventListener(
      "keydown",
      (e) => {
        if (!this.active) return;
        if ((e.target as HTMLElement).closest?.(".packGrowth")) return;
        if (this.s.view === "range") {
          if (this.range.arcade) return;
          e.stopImmediatePropagation();
          this.range.key(e);
          return;
        }
        const eastPhase = this.eastPhase();
        if (eastPhase === "ride" && !this.popup) {
          // Lane B's mountRideControls owns ride keyboard input.
          return;
        }
        if ((eastPhase === "load" || this.loadCelebration) && !this.popup) {
          e.stopImmediatePropagation();
          if (this.loadCelebration) {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              void this.handleEastLoad("continue-load");
            }
            return;
          }
          const job = this.east?.job;
          if (job) {
            const cmd = loadKeyAction(job, e.key);
            if (cmd) {
              e.preventDefault();
              void this.handleEastLoad(cmd);
            }
          }
          return;
        }
        if (eastPhase === "fight" && !this.popup) {
          if (e.key.toLowerCase() === "r") {
            e.preventDefault();
            e.stopImmediatePropagation();
            if (this.fightCaptionIds.length) this.speakEastIds(this.fightCaptionIds);
          }
          return;
        }
        e.stopImmediatePropagation();
        const k = e.key.toLowerCase();
        if (k === "tab" || k === "shift") return;
        if (
          (k === "enter" || k === " ") &&
          document.activeElement?.closest("#beyond button")
        )
          return;
        e.preventDefault();
        if (this.s.view === "world" && !this.popup) this.keys.add(k);
        if (e.repeat) return;
        if (k === "r") this.act("read");
        else if (k === "escape") {
          if (this.popup) this.act("back");
          else if (this.s.view === "ride") this.act("pause");
          else if (this.s.view === "world") this.act("menu");
          else if (this.s.view === "school") this.act("away");
        } else if (!this.popup) {
          if (this.s.view === "ride") {
            if (k === "a" || k === "arrowleft") this.act("left");
            else if (k === "d" || k === "arrowright") this.act("right");
            else if (k === " ") this.act("flip");
            else if (k === "s" || k === "arrowdown") this.keys.add("brake");
            else if (k === "w" || k === "arrowup") this.keys.add("fast");
          } else if (this.s.view === "school" && /^\d$/.test(k))
            this.act("digit:" + k);
          else if (k === "enter" || k === "e" || k === " ") {
            if (this.s.view === "world") {
              const p = this.spots
                .slice()
                .sort(
                  (a, b) =>
                    Math.hypot(a.x - this.s.x, a.y - this.s.y) -
                    Math.hypot(b.x - this.s.x, b.y - this.s.y),
                )[0];
              if (p && Math.hypot(p.x - this.s.x, p.y - this.s.y) < 168)
                this.walk(p);
              else this.act("guide");
            } else
              this.hud
                .querySelector<HTMLButtonElement>(
                  "button.primary:not([disabled])",
                )
                ?.click();
          }
        }
      },
      true,
    );
    window.addEventListener(
      "keyup",
      (e) => {
        if (!this.active) return;
        this.keys.delete(e.key.toLowerCase());
        if (["s", "arrowdown"].includes(e.key.toLowerCase()))
          this.keys.delete("brake");
        if (["w", "arrowup"].includes(e.key.toLowerCase()))
          this.keys.delete("fast");
      },
      true,
    );
    window.addEventListener("blur", () => this.pause());
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) this.pause();
    });
    window.addEventListener("pagehide", () => {
      if (this.active) this.save();
    });
  }
  pause() {
    this.keys.clear();
    if (this.active && this.eastPhase() === "ride" && this.activeRide) {
      this.setWheels(false);
      if (!this.activeRide.detail.paused) {
        this.handleRideControl({ control: "pause", down: true });
      }
      this.save();
      return;
    }
    if (this.active && this.s.view === "ride" && !this.popup) {
      this.popup = "pause";
      this.draw();
      this.save();
    }
  }
  save() {
    this.g.j.save();
  }
  art = (name: string) => {
    if (!this.imgs.has(name)) {
      const im = new Image();
      im.src = name === "swimmer" ? swimmerPortrait : image(name);
      this.imgs.set(name, im);
    }
    return this.imgs.get(name)!;
  };
  private station?: { run: Run; ready: boolean };
  stationReady() {
    if (this.station?.run === this.r) return this.station.ready;
    const load = { run: this.r, ready: false };
    this.station = load;
    const party = trailParty(this.r, { map: "east", pet: this.s.pet }, false);
    const keys = [
      places.east.ground,
      ...places.east.locals.map(([art]) => art),
      "cart",
      "lever",
      this.hero + this.heading,
      party.art,
      ...(party.crumb ? [party.crumb] : []),
      "book",
      "bag",
      "compass",
      "map",
    ];
    // Start while the train is still moving. A damaged image shouldn't
    // strand the player on the train if the browser rejects its decode.
    Promise.allSettled([
      ...keys.map((key) => this.art(key).decode()),
      prepareStage(),
    ]).then(() => {
      load.ready = true;
    });
    return false;
  }
  enter() {
    if (this.active) return;
    this.g.keys.clear();
    this.g.cancelWalk();
    this.g.ui.clearToast();
    this.g.paused = true;
    sound.hush();
    document.body.append(this.root);
    document.body.classList.add("ontrail");
    for (const id of ["ui", "modal", "world", "markers", "float"])
      document.getElementById(id)!.inert = true;
    this.keys.clear();
    this.popup = "";
    this.lock = 0;
    this.burstLeft = 0;
    this.root.tabIndex = -1;
    this.root.focus();
  }
  leave(mode = "") {
    this.s.view = "";
    this.reportCopy = undefined;
    this.popup = "";
    if (this.swipe && "speechSynthesis" in window) {
      speechSynthesis.cancel();
      this.swipe = 0;
    }
    this.keys.clear();
    this.path = [];
    this.target = "";
    this.tearDownEastUI();
    sound.stopEastFx();
    sound.hush();
    this.root.remove();
    document.body.classList.remove("ontrail");
    for (const id of ["ui", "modal", "world", "markers", "float"])
      document.getElementById(id)!.inert = false;
    const g = this.g;
    g.paused = false;
    g.keys.clear();
    if (mode === "lodge") {
      g.j.hall();
      return;
    }
    if (mode === "square" && !this.r.done) {
      g.setArea("village", pos(580, 580));
      g.pet = pos(505, 636);
      g.show("roam", g.glove ? "ready" : "start");
      return;
    }
    if (mode === "title") {
      g.j.reset("home");
      g.j.page("title");
      return;
    }
    g.ui.render();
    this.save();
  }
  restore() {
    if (!this.s.view) return;
    arriveEast(this.r, this.g.jacket);
    this.eastAt = this.timer;
    this.brakeAt = this.timer;
    if (this.s.view === "range") {
      this.range.enter("restore");
      return;
    }
    this.enter();
    this.loadMap();
    if (this.s.view === "ride") {
      this.popup = "pause";
      this.s.ride!.boost = false;
    }
    if (this.s.view === "world" && this.s.east?.offers?.length) this.popup = "team";
    if (this.s.east) {
      void prepareStage().catch(() => {});
      sound.prepareEastFx();
    }
    this.draw();
    if (this.east) this.syncEastUI(this.east);
  }
  start(where = "east") {
    this.enter();
    if (where === "east" && !this.r.done) where = "market";
    if (where === "east" && this.r.done && !this.s.east && this.s.step > 0) {
      arriveEast(this.r, this.g.jacket);
    }
    if (where === "east" && this.s.east) {
      this.s.view ||= "world";
      this.restore();
      return;
    }
    if (where === "east") {
      arriveEast(this.r, this.g.jacket);
      this.brakeAt = this.timer;
      this.eastAt = this.timer;
      void prepareStage().catch(() => {});
      sound.prepareEastFx();
    }
    if (this.s.work && !this.s.work.done && this.s.work.source !== "combat") {
      this.s.view = "school";
      this.loadMap();
      this.draw();
      return;
    }
    this.place(where);
  }
  loadMap() {
    const s = this.s,
      p = places[s.map],
      [x, y, u, v] = p.limits;
    this.path = [];
    this.target = "";
    this.keys.clear();
    this.grid = new WalkGrid({
      bounds: { minX: 0, minZ: 0, maxX: 1536, maxZ: 1024 },
      radius: 8,
      cell: 8,
      walkable: (a: number, b: number) =>
        a > x - 17 && a < u + 17 && b > y - 17 && b < v + 17,
      maxOpen: 32000,
    });
    const offset = trailParty(this.r, s, false).grown ? 128 : 108;
    this.friend = pos(clamp(s.x - offset, x, u), clamp(s.y + 39, y, v));
    this.mate = outerPlace(this.friend, this.friend, pos(s.x, s.y));
    this.tail = [];
    this.art(p.ground);
    this.refreshSpots();
  }
  place(key: string) {
    const s = this.s;
    if (key === "square" || key === "lodge") {
      if (this.r.done && key === "square") {
        this.marketReturn();
        return;
      }
      if (!this.r.done && key === "lodge") {
        this.say(
          "Pip",
          "pip",
          "Let’s get Crumb home first. Then I’ll meet you at the Lodge.",
        );
        return;
      }
      if (key === "lodge" && s.accepted.includes(5) && this.r.ribbon)
        this.complete(5);
      this.leave(key);
      return;
    }
    const p = places[key];
    if (!p) return;
    const [x, y, u, v] = p.limits;
    const prev = s.map;
    s.map = key;
    s.view = "world";
    s.dialog = undefined;
    const entry = p.doors.find((a) => a[0] === prev);
    s.x = entry
      ? clamp(entry[1] + (entry[1] < 740 ? 112 : -112), x, u)
      : (x + u) / 2;
    s.y = entry
      ? clamp(entry[2] + (entry[2] < 625 ? 85 : -65), y, v)
      : key === "pier" && s.east?.home
        ? 740
        : v - 73;
    this.loadMap();
    if (!s.east && reward(s, "map:" + key, 10, 0)) this.toast("+10 XP  ·  " + p.name);
    this.draw();
  }
  marketReturn() {
    this.s.map = "square";
    this.s.view = "world";
    this.s.x = 550;
    this.s.y = 641;
    this.loadMap();
    this.draw();
  }
  toast(t: string) {
    this.burst = t;
    this.burstLeft = 2100;
  }
  getQuest() {
    const s = this.s;
    if (
      s.activeJob != null &&
      s.accepted.includes(s.activeJob) &&
      !s.side.includes(s.activeJob)
    ) {
      const j = jobs[s.activeJob];
      return { map: j[5], id: "job:" + s.activeJob, name: j[0] };
    }
    if (s.courier != null) {
      const l = s.courier,
        row = rounds[l],
        dest = row[s.cursor[l] % row.length];
      const target =
        l >= 2 && !this.r.done
          ? "market"
          : this.canVisit(dest)
            ? dest
            : this.r.done
              ? "east"
              : "market";
      return { map: target, id: "post", name: mail[l] + " · " + names[target] };
    }
    if (!this.r.done)
      return { map: "square", id: "square", name: "Return to Crumb’s rescue" };
    if (s.east?.home) return { map: "pier", id: "door:east", name: "Take the train to Eastbank" };
    if (s.step >= stops.length)
      return { map: "station", id: "cart", name: "Ride the railway again" };
    return { map: this.stage[0], id: this.stage[1], name: this.stage[2] };
  }
  canVisit(key: string) {
    if (this.s.east && !this.s.east.home && this.s.step < 2 && key !== "pier") return false;
    if (this.s.east && key === "forest" && !this.s.earned.includes("restored")) return false;
    if (this.s.east && this.s.map === "forest" && key === "market") return false;
    return key === "east"
      ? this.r.done
      : key === "mine"
        ? this.s.step >= 5
        : key === "repair"
          ? this.s.step >= 7
          : key === "yard"
            ? this.s.step >= 13
            : key === "river"
              ? this.s.step >= 18
              : key === "forge"
                ? this.s.step >= 22
                : key === "forest"
                  ? this.s.step >= 24
                  : key === "vault"
                    ? this.s.earned.includes("vaultKey")
                    : key === "roof"
                      ? this.s.accepted.includes(2) || this.s.side.includes(2)
                      : true;
  }
  pathNext(start: string, end: string) {
    const pending = [[start]],
      seen = new Set<string>();
    while (pending.length) {
      const route = pending.shift()!,
        last = route.at(-1)!;
      if (last === end) return route[1];
      if (seen.has(last)) continue;
      seen.add(last);
      for (const d of places[last]?.doors || [])
        if (this.canVisit(d[0])) pending.push([...route, d[0]]);
    }
  }
  refreshSpots() {
    const s = this.s,
      p = places[s.map],
      q = this.getQuest(),
      near = this.pathNext(s.map, q.map);
    this.spots = [];
    for (const [key, x, y] of p.doors) {
      if (
        (key === "east" && !this.r.done) ||
        (s.east && !s.east.home && s.step < 2 && key !== "pier") ||
        (s.east && s.map === "forest" && key === "market") ||
        (key === "vault" && !this.canVisit(key) && !s.east) ||
        (key === "roof" && !this.canVisit(key))
      )
        continue;
      this.spots.push({
        id: "door:" + key,
        name: s.east && ((key === "pier" && s.map === "east") || (s.map === "pier" && key === "east"))
          ? key === "pier" ? "Train to Millbrook" : "Train to Eastbank"
          : s.east && key === "forge" && s.step < 20
            ? "The hall"
            : names[key],
        x,
        y,
        size: 57,
        art: "",
        door: true,
        goal: q.id === "door:" + key || near === key || (key === q.id && q.map === "square"),
      });
    }
    for (const [art, name, x, y] of p.locals) {
      if (
        (art === "claw" && s.step >= 10) ||
        (art === "lever" && s.map === "repair" && s.step >= 10) ||
        (art === "bird" && s.map !== "forest" && s.step < 26) ||
        (art === "bird" && s.map === "forest" && s.step < 25) ||
        (art === "pup" && !!s.east) ||
        (art === "clatter" && s.step >= 16) ||
        (art === "foreman" && s.step >= 23) ||
        (art === "pup" && !this.r.recruit) ||
        (art === "bun" && !this.r.bunny)
      )
        continue;
      this.spots.push({
        id: art,
        name,
        art,
        x,
        y,
        size: actor.includes(art)
          ? 152
          : art === "foreman"
            ? 230
            : art === "clatter"
              ? 188
              : 96,
        goal: q.map === s.map && q.id === art,
      });
    }
    const add = (
      id: string,
      art: string,
      name: string,
      x: number,
      y: number,
      size = 85,
    ) =>
      this.spots.push({
        art,
        id,
        name,
        x,
        y,
        size,
        goal: q.map === s.map && q.id === id,
      });
    if (s.east && s.step >= 4 && s.step < 26 && !s.east.siding?.found && !s.east.siding?.escaped) {
      if (s.map === "mine") add("siding", "east/crawler", "Loose rail", 345, 735, 118);
      else if (s.map === "yard" && s.step >= 16) add("siding", "east/crawler", "Loose rail", 548, 725, 118);
    }
    if (s.map === "river" && s.step === 19)
      add("lever", "lever", "Raise lift", 727, 690);
    if (s.map === "east" && s.step < 2)
      add("lever", "lever", "Brake lever", 928, 616, 94);
    if (s.map === "repair" && s.step >= 11 && s.step <= 12)
      add(
        s.step === 12 ? "cart" : "switch",
        s.step === 12 ? "cart" : "east/switch",
        s.step === 12 ? "Ride" : "Track switch",
        740,
        720,
        96,
      );
    if (s.map === "forge" && s.step === 23)
      add("switch", "lever", "Stop the machine", 788, 633);
    if (
      s.map === "pier" &&
      s.side.includes(7) &&
      !s.earned.includes("lanternChest")
    )
      add("lightChest", "chest", "Open", 1059, 783);
    if (s.map === "workshop" && s.step > 10 && !s.earned.includes("magChest"))
      add("magChest", "treasure", "Pull the latch", 409, 713);
    if (s.map === "river" && s.step >= 20)
      add("medal", "medal", "Lift repaired", 802, 556);

    if (s.map === "mine" && s.step > 10 && !s.earned.includes("hiddenWheel"))
      add("hiddenWheel", "wheel", "Loose gear", 311, 553);
    if (
      s.step >= 26 && s.earned.includes("tracker") &&
      s.map === "orchard" &&
      !s.earned.includes("birdCache")
    )
      add("birdCache", "treasure", "Whistle’s stash", 1040, 669);
    if (q.id === "post" && q.map === s.map) {
      const [x, y, u, v] = p.limits;
      add(
        "post",
        s.courier === 1 ? "basket" : s.courier === 0 ? "berry" : "bag",
        "Delivery",
        x + (u - x) * 0.36,
        v - (v - y) * 0.17,
        85,
      );
    }
    if (q.id.startsWith("job:") && q.map === s.map) {
      const j = jobs[s.activeJob!];
      const [x, y, u, v] = p.limits;
      add(
        q.id,
        j[6],
        [
          "Boot tracks",
          "Fetch the stick",
          "Club chest",
          "Soft leaves",
          "Look closer",
          "Pip",
          "Order",
          "Lantern",
          "Parcels",
          "Check cargo",
          "Measure",
          "Delivery",
        ][s.activeJob!],
        u - (u - x) * 0.27,
        v - (v - y) * 0.37,
      );
    }
    if (s.map === "square" && !this.r.done)
      add("square", "glove", "Return to the rescue", 1137, 612);
    if (s.map === "pier" && !s.earned.includes("flotsam"))
      add("flotsam", "chest", "Search", 660, 765);
  }
  walkTo(p: Point, id = "") {
    const s = this.s,
      [x, y, u, v] = places[s.map].limits;
    this.target = id;
    const dest = pos(clamp(p.x, x, u), clamp(p.z, y, v));
    this.path = this.grid?.findPath(pos(s.x, s.y), dest) || [dest];
    if (!this.path.length) this.path = [dest];
  }
  walk(o: Spot) {
    this.auto = false;
    const s = this.s;
    if (s.east && s.step < stops.length && s.map === this.stage[0] && o.id === this.stage[1]) {
      const offset = eastApproach[s.map + ":" + o.id];
      if (offset) return this.walkTo(pos(o.x + offset[0], o.y + offset[1]), o.id);
    }
    this.walkTo(pos(o.x + (o.x > this.s.x ? -39 : 39), o.y + 15), o.id);
  }
  say(
    person: string,
    art: string,
    words: string,
    action = "world",
    button = "Okay",
  ) {
    this.s.dialog = { person, art, words, action, button };
    this.s.view = "dialog";
    this.draw();
  }
  speak(text: string, auto = true) {
    const key = this.lineId
      ? Object.hasOwn(lines, this.lineId) ? this.lineId as Line : undefined
      : voices.get(text);
    if (auto && (!pref.voice || !key || this.r.heard.includes(key))) return;
    const control =
      this.hud.querySelector<HTMLButtonElement>('[data-x="read"]');
    if (!control) return;
    if (key) {
      if (auto) this.r.heard.push(key);
      sound.readAloud(key, control);
    } else if (
      !auto &&
      text &&
      "speechSynthesis" in window &&
      !this.testSound
    ) {
      if (this.swipe) speechSynthesis.cancel();
      this.swipe = 1;
      const u = new SpeechSynthesisUtterance(text);
      u.onend = u.onerror = () => (this.swipe = 0);
      u.lang = "en-US";
      speechSynthesis.speak(u);
    }
  }
  next() {
    const s = this.s;
    reward(s, "step:" + s.step, 18, 6);
    s.step++;
    if (s.east) restoreGates(s);
    s.activeJob = undefined;
    this.world();
  }
  world() {
    this.s.view = "world";
    this.s.dialog = undefined;
    this.refreshSpots();
    this.draw();
  }
  startReady() {
    this.enter();
    this.s.map = "bakery";
    this.s.x = 742;
    this.s.y = 720;
    this.loadMap();
    this.say(
      "Nell",
      "nell",
      "Let's pack a few things for the trip to the mill.",
      "ready",
      "Pack the basket",
    );
  }
  study(q: Problem, source: string) {
    const s = this.s;
    const prior = s.drafts?.find(
      (p) => p.source === source && p.q.lesson === q.lesson,
    );
    if (prior) {
      s.work = prior;
      s.drafts = s.drafts!.filter((d) => d !== prior);
      s.view = "school";
      this.draw();
      return;
    }
    q = freshProblem(q, s.book, this.g.j.problems.answered);
    s.work = work(q, source);
    s.view = "school";
    if (q.form === "exchange")
      s.work.counts = [Math.floor(q.a / 10), q.a % 10, 0];
    if (q.form === "part") s.work.counts[0] = q.a;
    if (isAdd(q)) s.work.selected = 2;
    this.draw();
  }
  practice(l: number, source = "delivery") {
    const s = this.s;
    if (bakeryOrder(this.r, this.g.jacket, l, source)) {
      // Start with a recorded rolls problem. Keep any open draft in study().
      const rolls = lessons[l].filter((q) => q.form === "story");
      const used = new Set(this.g.j.problems.answered.map(fact));
      const next = rolls.find((q) => !used.has(fact(signature(q)))) ?? rolls[0];
      this.study(next, source);
      return;
    }
    let q = nextTask(l, s.book, s.cursor[l]);
    if (source === "review" && s.book.length) {
      const last = s.book.filter((z) => z.lesson === l).at(-1);
      if (last && !last.strategy && last.form === "exchange")
        q = question(l, "exchange", 28 + ((s.book.length * 7) % 58));
    }
    if (source === "review") q = reviewTask(l, s.book, s.cursor[l]);
    this.study(q, source);
  }
  complete(i: number) {
    const s = this.s;
    if (!s.side.includes(i)) {
      s.side.push(i);
      reward(s, "job:" + i, 20, 20);
      if (i === 6 || i === 9) s.rest++;
      if (i === 3 && !this.r.bunny) this.r.bunny = true;
      if (i === 4) reward(s, "tracker", 10, 3);
      if (i === 11) reward(s, "courierBag", 15, 5);
      if (i === 8 && !s.earned.includes("buy1")) s.earned.push("buy1");
    }
    s.activeJob = undefined;
  }
  sideDone(i: number) {
    this.complete(i);
    const j = jobs[i];
    this.say(j[3], j[2], j[7], "world", "Collect reward");
  }

  interact(id: string) {
    const s = this.s,
      p = s.map,
      j = jobs.findIndex((z) => z[1] === p && z[2] === id);
    const east = this.east;
    if (east && s.step < stops.length && east.phase === "walk") {
      const token = stamp(east);
      if ((id === "door:pier" && p === "east") || (id === "door:east" && p === "pier" && s.east?.home))
        return this.travel();
      if (id === "door:vault" && !this.canVisit("vault")) {
        this.popup = "railway";
        this.draw();
        return;
      }
      if (id === "siding") return this.sendEast({ ...token, type: "siding" });
      if (id === "treasure" && p === "vault") {
        if (!s.earned.includes("treasure")) this.sendEast({ ...token, type: "vault" });
        return;
      }
      if ((id === "job:9" || id === "job:11") && s.activeJob != null && s.accepted.includes(s.activeJob))
        return this.sendEast({ ...token, type: "side", item: id === "job:9" ? "C02" : "B02" });
      if (this.stage[0] === p && this.stage[1] === id) {
        const draft = s.drafts?.findIndex(w => w.source === "train" && "load" + w.q.lesson === this.stage[4]) ?? -1;
        if (draft >= 0) {
          s.work = s.drafts!.splice(draft, 1)[0];
          s.view = "school";
          this.draw();
          return;
        }
        return this.sendEast({ ...token, type: "visit", target: id });
      }
      if (p === "east" && s.step === 0 && id === "lever")
        return this.sendEast({ ...token, type: "visit", target: "otto" });
      if (p === "east" && s.step < 2 && !id.startsWith("door:")) return;
      if (p === "hall" && [9, 11].includes(j) && !s.side.includes(j) && !s.accepted.includes(j)) {
        const text = j === 9 ? eastCaption("row63.1") + " " + eastCaption("row63.1b") : eastCaption("row64.1");
        this.say(jobs[j][3], id, text, j === 9 ? "job:9" : "askMara", j === 9 ? "I’ll help" : "Next");
        return;
      }
      if (["clatter", "foreman", "bird", "lever", "switch", "medal", "claw"].includes(id)) return;
    }
    if (id === "post" && s.courier != null) {
      this.practice(s.courier, "post");
      return;
    }
    if (id.startsWith("door:")) {
      const key = id.slice(5);
      if (!this.canVisit(key)) {
        this.say(
          "Ranger tip",
          s.pet,
          "We can’t get through here yet. Follow the gold star to find another way.",
        );
        return;
      }
      if (key === "lodge" && s.activeJob === 5 && this.r.ribbon) {
        this.sideDone(5);
        return;
      }
      this.place(key);
      return;
    }
    if (id.startsWith("job:")) {
      const i = Number(id.split(":")[1]),
        l = jobs[i][8];
      if (l === -2) {
        this.popup = "measure";
        this.draw();
        return;
      }
      if (l < 0) {
        this.sideDone(i);
        return;
      }
      this.practice(l, "job:" + i);
      return;
    }
    if (s.east && s.step < 26 && j >= 0 && jobs[j][2] === "bird") return;
    if (j >= 0 && !s.side.includes(j) && (j !== 1 || this.r.recruit)) {
      if (!s.accepted.includes(j)) {
        const a = jobs[j];
        this.say(a[3], a[2], a[4], "job:" + j, "I’ll help");
        return;
      }
      s.activeJob = j;
      this.world();
      return;
    }
    if (
      [
        "birdCache",
        "magChest",
        "lightChest",
        "flotsam",
        "hiddenWheel",
        "treasure",
        "chest",
      ].includes(id)
    ) {
      const first = reward(s, id, 15, 15);
      this.say(
        "Hidden treasure",
        "treasure",
        first
          ? "You found a pouch with 15 Ranger Coins inside!"
          : "You’ve already collected the coins in this chest.",
      );
      return;
    }
    if (id === "square") {
      this.leave("square");
      return;
    }
    if (id === "cart" || (p === "station" && id === "otto")) {
      this.popup = "railway";
      this.draw();
      return;
    }
    if (id === "pup" && s.side.includes(1)) {
      this.popup = "fetch";
      this.draw();
      return;
    }
    if (
      (id === "tilly" && p === "shop") ||
      id === "glove" ||
      (id === "mara" && p === "workshop")
    ) {
      this.popup = "shop";
      this.draw();
      return;
    }
    if (id === "bison" && this.r.done) {
      this.leave("lodge");
      return;
    }
    if (id === "juniper" || id === "bun") {
      this.popup = "team";
      this.draw();
      return;
    }
    const l = (
      {
        nell: 1,
        reed: 0,
        tess: 4,
        gus: 5,
        otto: 3,
        bag: 2,
        basket: 0,
        homeGus: 4,
      } as Record<string, number>
    )[id];
    if (l !== undefined) {
      this.practice(l);
      return;
    }
    this.say(
      names[p],
      this.spots.find((x) => x.id === id)?.art || s.pet,
      (
        {
          bird: "Whistle hid something up on the roof. Look for the ladder by the apple tree.",
          pip: "Come to the Lodge when you’re ready for another battle.",
          lever: "The gate’s open. Those little crabs can get home now.",
          mara: "Take a look inside my workshop. I can help you get ready for the mines.",
          tilly:
            "I left a few parcels in the store. Can you take one to the workshop?",
          medal: "The lift’s working again. Everybody made it home.",
        } as Record<string, string>
      )[id] || "Let’s see what’s around the next corner.",
    );
  }
  bridgePractice(l: number) {
    this.enter();
    const s = this.s;
    s.map = l === 0 ? "bakery" : "pier";
    s.x = 767;
    s.y = 683;
    this.loadMap();
    this.practice(l, "bridge");
  }
  onEvent(a: string) {
    const s = this.s;
    if (a === "ready") {
      this.study(readiness[s.intro], "ready");
      return;
    }
    if (a === "askMara") {
      this.say("Mara", "mara", eastCaption("row64.2"), "job:11", "I’ll help");
      return;
    }
    if (a.startsWith("job:")) {
      const i = +a.slice(4);
      if (!s.accepted.includes(i)) s.accepted.push(i);
      s.activeJob = i;
      this.world();
      return;
    }
    if (a === "return") {
      this.leave();
      return;
    }
    if (a === "world") {
      this.world();
      return;
    }
    if (a === "report") {
      this.world();
      this.popup = "report";
      this.draw();
      return;
    }
    if (a === "backEast") {
      this.place("east");
      return;
    }
    this.world();
  }
  beginRide(id: number, replay = false, race = false) {
    const s = this.s;
    s.ride = newRide(id, replay, s.assist, race);
    s.ride.gold = s.earned.includes("buy2");
    s.ride.slow = s.slow;
    s.view = "ride";
    this.popup = "";
    this.acc = 0;
    this.keys.clear();
    this.draw();
  }
  endRide() {
    const s = this.s,
      r = s.ride!,
      p = routes[r.id];
    s.times[r.id] = Math.min(s.times[r.id] || Infinity, r.time);
    if (!r.replay) {
      reward(s, "ride:" + r.id, 25, 10);
      s.step++;
      if (s.east) restoreGates(s);
    }
    if (r.vault) reward(s, r.id === 4 ? "vaultKey" : "secretTrack", 15, 12);
    if (r.race && r.time < 1.15 * ((1400 * p.sections.length) / p.speed))
      reward(s, "pipRace", 25, 25);
    s.gems += r.bank;
    s.coins += Math.floor(r.bank / 4);

    s.ride = undefined;
    s.view = "world";
    if (!r.replay) this.place(p.to);
    sound.fx("win");
    this.say(
      r.race ? "Pip" : p.name,
      r.vault ? "treasure" : "cart",
      `You collected ${r.bank} crystals! ${r.vault ? (r.id === 4 ? "You found a key to the secret vault by the river!" : "You found a shortcut. Look for the other one on the express line.") : r.race ? (s.earned.includes("pipRace") ? "You beat me! Here’s your racing prize." : "Want to race again? Try using the boost on the straight parts.") : r.replay ? "You’re back at the station." : "We made it to " + places[p.to].name + "."}`,
      "world",
      "Hop out",
    );
  }
  battle(hero: Action, pet = false) {
    const s = this.s,
      b = s.clash!;
    if (!b || b.lost || b.won) return;
    s.clash = turn(b, hero, pet, this.r);
    if (hero === "snack" && s.rest > 0) {
      s.rest--;
      s.clash.snack = true;
    }
    this.guard = hero === "guard";
    this.turnStart = this.timer;
    this.lock = this.timer + (pref.motion ? 800 : 170);
    sound.fx(this.guard ? "guard" : "strike");
    this.draw();
  }
  afterBattle() {
    const s = this.s,
      b = s.clash!;
    if (b.lost) {
      sound.fx("lose");
      s.failures++;
      s.view = "lost";
      this.draw();
      return;
    }
    if (b.won) {
      const boss = b.enemy === "foreman";
      reward(s, boss ? "guardian" : "chassis", boss ? 100 : 60, boss ? 50 : 30);
      s.clash = undefined;
      s.work = undefined;
      s.step++;
      if (s.east) restoreGates(s);
      sound.fx("win");
      this.say(
        boss ? "The Foreman" : "Clatter",
        boss ? "medal" : "cart",
        boss
          ? "The Foreman’s out of power! Pull the lever to stop the empty carts."
          : "Clatter’s gone! His spare parts will give your cart two extra hearts in the next battle.",
        "world",
        "Collect reward",
      );
    } else this.draw();
  }
  submit() {
    const s = this.s,
      w = s.work!;
    if (w.done) return;
    const outcome = submitWork(w);
    if (outcome === "ok") {
      this.g.j.problems.remember(signature(w.q));
      const row = result(
        w,
        this.r.session + "-" + s.book.length,
        this.session,
        Date.now(),
      );
      if (w.source !== "ready") {
        s.book.push(row);
        const l = row.lesson,
          log = s.book.filter((z) => z.lesson === l),
          status = summary(log);
        if (status === "Mastered" && !s.badges.includes(l)) s.badges.push(l);
        if (
          !row.example &&
          (!row.strategy || status === "Review recommended")
        ) {
          if (!s.review.includes(l)) s.review.push(l);
        } else s.review = s.review.filter((n) => n !== l);
        const level = [1, 7, 21, 42][
          Math.min(
            3,
            log.filter((z) => z.strategy && z.source === "review").length,
          )
        ];
        s.reviewAt[l] = row.at + level * 86400000;
      }
      if (w.source === "ready") {
        this.r.warm[s.intro] = row.independent ? [3, 3, 14][s.intro] : -1;
      }
      if (
        w.source !== "ready" &&
        w.source !== "combat" &&
        !w.source.startsWith("focus:") &&
        w.source !== "review"
      ) {
        const l = w.q.lesson;
        const fixed = w.source === "train" && s.step >= 16;
        if (
          !fixed ||
          signature(lessons[l][s.cursor[l] % lessons[l].length]) ===
            signature(w.q)
        )
          s.cursor[l] = nextIndex(l, s.book, s.cursor[l] + 1);
      }
      sound.fx("win");
    } else if (w.source === "combat") {
      penalty(s.clash!);
      this.lock = this.timer + 650;
      this.turnStart = this.timer;
      this.guard = false;
      sound.fx("hurt");
      if (s.clash!.lost) {
        s.view = "lost";
        s.failures++;
      }
    } else sound.fx("move");
    this.draw();
  }
  collect() {
    const s = this.s,
      w = s.work!;
    if (!w?.done) return;
    s.work = undefined;
    if (w.source === "ready") {
      s.intro++;
      if (s.intro < 3) {
        this.say(
          "Nell",
          "nell",
          s.intro === 1
            ? "Thanks! Let’s save some berries for the trip."
            : "Can you check how many crystals we packed?",
          "ready",
          s.intro === 1 ? "Share berries" : "Check the cart",
        );
      } else {
        const n = this.r.warm.filter((x, i) => x === [3, 3, 14][i]).length;
        this.r.level = n === 3 ? 2 : 1;
        reward(s, "ready", 15, 5);
        if (n < 3) {
          s.review.push(0);
          this.practice(0, "bridge");
        } else this.leave();
      }
      return;
    }
    if (w.source === "combat") {
      const b = s.clash!;
      b.charge = b.spent = true;
      b.hero = "ram";
      b.shield += 2;
      b.log =
        "Loaded! You earned two shields. Aim your cart and choose a move for your friend.";
      s.view = "battle";
      this.draw();
      return;
    }
    if (w.source === "post") {
      const l = w.q.lesson;
      reward(
        s,
        "mail:" + s.book.length,
        12,
        7 +
          Number(s.earned.includes("buy1")) +
          Number(s.earned.includes("courierBag")),
      );
      const done =
        pathway(s.book, l).complete || s.cursor[l] >= lessons[l].length;
      if (done) {
        s.courier = undefined;
        reward(s, "post:" + l, 35, 20);
        this.say(
          "Delivery complete",
          "bag",
          "Everyone got their order! I’ve put your coins in your pack. Come back whenever you’d like another delivery.",
          "world",
          "Back to the trail",
        );
      } else {
        this.toast("Delivered!  +12 XP");
        this.world();
      }
      return;
    }
    if (w.source === "train") {
      this.toast("Shipment ready  ·  +18 XP");
      this.next();
      return;
    }
    if (w.source === "bridge") {
      this.leave();
      return;
    }
    if (w.source.startsWith("job:")) {
      collectBakeryMark(this.r, this.g.jacket, w);
      this.sideDone(+w.source.slice(4));
      return;
    }
    reward(s, "order:" + s.book.length, 8, s.earned.includes("buy1") ? 6 : 5);
    if (collectBakeryMark(this.r, this.g.jacket, w)) this.popup = "menu";
    this.toast("Delivery complete! +8 XP");
    this.world();
  }
  act(action: string) {
    if (this.s.view === "range") {
      this.range.act(action);
      return;
    }
    if (this.eastPhase() === "cue" && !this.popup && !action.startsWith("east:") && action !== "read" && action !== "feather") return;
    if (action === "valley") {
      this.range.enter(this.s.step >= stops.length ? "map" : "catalog");
      return;
    }
    const progress = this.s.east;
    if (action === "feather") {
      const east = this.east;
      if (east && east.stop === 25 && east.phase === "cue" && east.cue && !east.lines?.length && this.s.earned.includes("pass"))
        this.sendEast(stageFinished(stamp(east), east.cue.id));
      return;
    }
    if (action.startsWith("east:") && progress && progress.phase === "cue") {
      const [, id, input] = action.split(":");
      const east = this.east;
      if (east && east.cue && +id === east.lastActionId && input === "next")
        this.sendEast(stageFinished(stamp(east), east.cue.id));
      return;
    }
    if (action === "gradeBook") {
      this.range.enter("catalog");
      return;
    }
    if (this.timer < this.lock) return;
    const s = this.s,
      [id, val] = action.split(":"),
      i = Number(val),
      b = s.clash;
    if (id === "read") {
      if (this.eastPhase() === "cue" && !this.popup) {
        replayStage(this.stageHost);
        return;
      }
      this.speak(this.readText, false);
      return;
    }
    if (id === "train" && this.popup === "menu") return this.travel();
    if ((id === "active" || id === "waiting") && progress && this.popup === "team")
      return this.sendEast({ ...stamp(this.east!), type: "pair", friend: val, waiting: id === "waiting" });
    if (id === "previewGrow" && progress && val === this.r.starter && (this.popup === "menu" || this.popup === "team")) {
      this.popup = "grow:" + val;
      this.draw();
      return;
    }
    if (id === "chooseGrow" && progress && this.popup === "grow:" + val) {
      const grow = action.endsWith(":yes");
      const small = !progress.grown.includes(val);
      this.sendEast({ ...stamp(this.east!), type: "growth", friend: val, grow });
      if (grow && small && this.s.east?.grown.includes(val)) {
        if (val === this.r.starter) playPackGrowth(this.g, true);
      }
      return;
    }
    if (id === "shell" && this.popup === "menu") {
      if ((val === "wear" || val === "remove") && this.g.j.setShellPin(val === "wear"))
        this.draw();
      return;
    }
    if (id === "grow" && this.popup === "menu") {
      if (progress) this.act("previewGrow:" + this.r.starter);
      else if (playPackGrowth(this.g)) this.draw();
      return;
    }
    if (["left", "right", "brake", "fast", "flip"].includes(id) && s.ride) {
      if (id === "left" || id === "right")
        setDirection(s.ride, id === "left" ? -1 : 1);
      if (id === "flip" && s.ride.id >= 2 && !s.ride.gate) {
        s.ride.gate = true;
        sound.fx("flip");
        this.toast("Gate lifted!");
      }
      return;
    }
    if (
      id === "pause" ||
      id === "menu" ||
      id === "team" ||
      id === "log" ||
      id === "report" ||
      id === "railway" ||
      id === "shop" ||
      id === "settings" ||
      id === "orders" ||
      id === "index" ||
      id === "map"
    ) {
      this.popup = id;
      this.keys.clear();
      this.draw();
      return;
    }
    if (id === "back" && !s.view) {
      this.leave();
      return;
    }
    if (id === "back") {
      if (this.popup === "team" && progress?.offers?.length)
        return this.sendEast({ ...stamp(this.east!), type: "growth", friend: progress.offers[0], grow: false });
      this.popup = "";
      this.keys.clear();
      this.draw();
      return;
    }
    if (id === "home") {
      this.save();
      this.leave("title");
      return;
    }
    if (id === "mill") {
      this.leave(this.r.done ? "lodge" : "square");
      return;
    }
    if (id === "toggle") {
      if (val === "slow" || val === "assist") {
        s[val] = !s[val];
        if (s.ride) s.ride[val] = s[val];
      } else {
        sound.change(val as keyof typeof pref);
        document.body.classList.toggle("still", !pref.motion);
      }
      this.draw();
      return;
    }
    if ((id === "guide" || id === "spot") && s.view === "world") {
      const spot =
        id === "guide" ? this.spots.find((o) => o.goal) : this.spots[i];
      if (spot) this.walk(spot);
      else if (!this.r.done && s.activeJob == null && s.courier == null)
        this.leave("square");
      else this.toast("Look for the gold star on your map.");
      return;
    }
    if (id === "return") {
      this.popup = "";
      this.place(val);
      return;
    }
    if (id === "walk" && s.view === "world" && this.spots[i]) {
      this.popup = "";
      this.draw();
      this.walk(this.spots[i]);
      return;
    }
    if (id === "watch") {
      s.courier = undefined;
      s.activeJob = i < 0 ? undefined : i;
      this.popup = "";
      this.world();
      return;
    }
    if (id === "fetch") {
      this.popup = "";
      if (s.east) {
        if (s.east.waiting === "pup") s.east.waiting = s.east.active;
        s.east.active = "pup";
      }
      this.s.pet = "pup";
      this.toast("Good catch, " + this.r.name + "!");
      sound.fx("woof");
      reward(s, "fetch", 10);
      this.world();
      return;
    }
    if (id === "match") {
      if (i === 4) {
        this.popup = "";
        this.sideDone(10);
      } else {
        this.sub = "Line up both ends. Which board is just as long as the leg?";
        this.draw();
      }
      return;
    }
    if (id === "continue" && s.dialog) {
      const a = s.dialog!.action;
      s.dialog = undefined;
      this.onEvent(a);
      return;
    }
    if (id === "away" && ["bridge", "ready"].includes(s.work?.source || "")) {
      if (s.work?.source === "ready") s.intro = 3;
      s.work = undefined;
      this.leave();
      return;
    }
    if (id === "away") {
      if (s.work?.source === "combat") return;
      if (s.work) {
        (s.drafts ??= []).push(s.work);
        s.work = undefined;
      }
      s.view = "world";
      this.world();
      return;
    }
    if (id === "pending") {
      if (s.drafts?.length) {
        const last = s.drafts.at(-1)!;
        if (
          last.source === "train" ||
          last.source === "post" ||
          last.source.startsWith("job:")
        ) {
          if (last.source.startsWith("job:"))
            s.activeJob = Number(last.source.split(":")[1]);
          if (last.source === "post") {
            s.courier = last.q.lesson;
            s.activeJob = undefined;
          }
          if (last.source === "train") {
            s.courier = undefined;
            s.activeJob = undefined;
          }
          this.popup = "";
          this.world();
          this.act("guide");
          return;
        }
        s.work = s.drafts.pop();
      }
      if (s.work) {
        s.view = "school";
        this.popup = "";
        this.draw();
      }
      return;
    }
    if (id === "route") {
      this.popup = "";
      s.courier = i < 0 ? undefined : i;
      s.activeJob = undefined;
      this.world();
      return;
    }
    if (id === "single" && !s.work) {
      const l = refs.findIndex((list) => list.includes(val));
      if (l < 0) return;
      const attempted = s.book.filter((x) => x.ref === val);
      const options = lessons[l]
        .map((q, j) => ({ q, j }))
        .filter(({ q }) => !q.example && q.ref === val);
      const item = options[attempted.length % options.length];
      const task = nextTask(
        l,
        s.book,
        item.j +
          lessons[l].length * Math.floor(attempted.length / options.length),
      );
      this.popup = "";
      this.study(task, "focus:" + val);
      return;
    }
    if ((id === "lesson" || id === "review" || id === "single") && s.work) {
      s.view = "school";
      this.popup = "";
      this.draw();
      return;
    }
    if (id === "lesson" || id === "review") {
      this.popup = "";
      this.practice(i, id === "review" ? "review" : "delivery");
      return;
    }
    if (id === "buy") {
      if (!stock[i] || (i === 2 && s.earned.includes("treasure")) || (i === 3 && s.earned.includes("chassis"))) return;
      const thing = stock[i],
        price = thing[3] - (s.side.includes(10) ? 2 : 0);
      if (!thing || s.coins < price || (i && s.earned.includes("buy" + i)))
        return;
      if (i === 0) s.rest++;
      else {
        s.earned.push("buy" + i);
        (s.receipts ??= {})["buy" + i] = price;
      }
      s.coins -= price;
      this.toast(thing[1] + " packed!");
      sound.fx("equip");
      this.draw();
      return;
    }
    if (id === "craft" && s.gems >= 8) {
      s.gems -= 8;
      s.rest++;
      this.draw();
      return;
    }
    if (id === "walkWith" && !s.east) {
      s.pet = val as Mate;
      this.popup = "";
      this.draw();
      return;
    }
    if (id === "ride" && progress && s.step < 26 && this.popup === "railway")
      return this.sendEast({ ...stamp(this.east!), type: "replay", route: i });
    if ((id === "ride" || id === "race") && (!progress || s.step >= 26) && s.earned.includes("ride:" + i)) {
      this.beginRide(i, true, id === "race");
      return;
    }
    if (id === "exitRide") {
      s.ride = undefined;
      this.popup = "";
      this.world();
      return;
    }
    if (id === "retry") {
      const prior = s.clash!;
      s.clash = clash(
        prior.enemy,
        prior.mate,
        s.earned.includes("buy3") || s.earned.includes("chassis"),
        val === "shield" ? 4 : 0,
      );
      if (prior.enemy === "foreman") s.bossTrack = nextBossTrack(s.bossTrack);
      if (prior.spent) {
        s.clash.charge = s.clash.spent = true;
        s.clash.shield += 2;
      }
      s.view = s.work ? "school" : "battle";
      this.draw();
      return;
    }
    if (s.view === "school") {
      if (id === "check") this.submit();
      else if (id === "collect") this.collect();
      else if (handleWork(s.work!, id, i)) {
        sound.fx("move");
        this.draw(true);
      }
      return;
    }
    if (s.view === "battle" && b) {
      if (id === "switch") {
        b.mate =
          this.members[
            (this.members.indexOf(b.mate) + 1) % this.members.length
          ];
        b.pet = undefined;
      }
      if (id === "aim") b.target = val as Target;
      if (id === "charge" && !b.spent) {
        this.study(
          b.enemy === "foreman"
            ? question(5, "digits", 76)
            : question(4, "build", 46),
          "combat",
        );
        return;
      }
      if (id === "hero") {
        if (val === "guard") {
          this.battle("guard");
          return;
        }
        b.hero = val as Action;
      }
      if (id === "pet") b.pet = val === "power";
      if (id === "go" && b.hero && b.pet !== undefined) {
        this.battle(b.hero, b.pet);
        return;
      }
      this.draw();
    }
  }

  availableRoutes() {
    return routes
      .map((route, i) =>
        this.s.earned.includes("ride:" + i)
          ? this.s.east && this.s.step < 26
            ? `<div class="xentry"><span>${route.name}</span>${btn("ride:" + i, "Ride again", "primary")}</div>`
            : `<div class="xentry"><span><b>${route.name}</b><small>Best time · ${(this.s.times[i] ?? 0).toFixed(1)} s</small></span>${btn("ride:" + i, "Ride", "primary")}${btn("race:" + i, "Race Pip")}</div>`
          : "",
      )
      .join("");
  }
  openReport() {
    if (this.g.j.title) {
      // Report navigation must never change the saved map or pending task.
      this.reportCopy = structuredClone(this.g.j.reportRun);
      this.s.view = "";
    }
    this.enter();
    this.loadMap();
    this.popup = "report";
    this.draw();
  }
  baseRows(run = this.r): RecordRow[] {
    return [...run.history, ...run.rows].map((e) => ({
      ...question(1, "sum", e.pair[0], e.boardLevel === "M1" ? 10 - e.pair[0] : e.pair[1]),
      demonstratedSkills: e.demonstratedSkills,
      id: e.id,
      session: e.session,
      at: e.at,
      initial: e.initial,
      independent: e.independent,
      strategy: e.strategy,
      errors: e.responses
        .filter((y) => !y.correct)
        .map((y) => y.pattern || "Check the total"),
      inputs: e.responses.map((y) => [y.answer]),
      hints: e.hints.length,
      steps: e.moves,
      duration: e.duration,
      source: "Glove",
      transfer: false,
    }));
  }
  reportOverview(run: Run) {
    const rows = [...this.baseRows(run), ...(run.expedition?.book ?? [])].sort(
      (a, b) => a.at - b.at,
    );
    const checked = rows.filter((r) => !r.example);
    const unique = new Set(
        checked.flatMap((r) => r.demonstratedSkills ?? [r.ref]),
      ),
      pass = checked.filter((r) => r.independent),
      masterCount = run.expedition?.badges.length ?? 0;
    const verifiedRefs = refs.flat().filter((key) => verified(rows, key));
    const html = ` <p>${checked.length} assessed · ${pass.length} independent answers · ${checked.filter((r) => r.strategy).length} independent strategies · ${checked.filter((r) => !r.independent).length} assisted · ${rows.filter((r) => r.example).length} worked examples</p>
 <b>${checked.length ? Math.round((100 * checked.filter((r) => r.initial).length) / checked.length) + "% first try" : "No scores yet"}　·　${verifiedRefs.length}/12 forms verified</b>
 ${bar(verifiedRefs.length, 12, "#49c899")}
 <p>${unique.size} forms observed · ${masterCount} mastery badges. This report covers the first six lessons.</p>`;
    return { rows, checked, verifiedRefs, html };
  }
  report() {
    const { rows, checked, verifiedRefs, html } = this.reportOverview(this.r);
    const next =
      this.s.review[0] ??
      this.s.reviewAt.findIndex((d) => !!d && d <= Date.now());
    const trial = this.g.j.slot === "preview" || this.g.j.slot === "sample";
    return panel(
      this.g.j.reportTitle,
      `<div class="xreport">
 <strong>${trial ? "Sample / preview • Separate from student progress" : "Grade 1 • " + (this.g.j.slot === "demo" ? "Presentation" : "Student adventure")}</strong>
 ${html}${btn("gradeBook", "All 118 lessons", "primary")}
 <div class="therule">Next · ${next >= 0 ? objectives[next] + " — try a fresh delivery." : checked.length ? "Return after a day for a new task in a different setting." : "Visit Nell at the bakery."}</div>
 ${objectives
   .map((o, i) => {
     const h = rows.filter((r) => r.lesson === i);
     const codes = refs[i].map((k) => {
       const r = h.filter(
           (x) =>
             (x.demonstratedSkills?.includes(k) ?? x.ref === k) && !x.example,
         ),
         node = grade.references.find((g) => g.code === k)!;
       return (
         "<div class='xref'><strong>" +
         k +
         " · " +
         node.id.slice(4) +
         (verifiedRefs.includes(k) ? " ✓" : "") +
         "</strong> · " +
         node.name +
         "<small>" +
         r.filter((x) => x.strategy).length +
         " independent, " +
         r.filter((x) => !x.independent).length +
         " assisted · " +
         (node.standards.join(", ") || "Supporting practice") +
         "</small></div>"
       );
     });
     return `<details><summary>${o} · ${summary(h)}</summary><p>${codes.join("")} · Tier ${tierLevel(h)}<br>${i === 0 ? "1.OA.B.4 / 1.OA.D.8" : i === 1 ? "1.OA.B.3 / 1.OA.C.6" : "1.NBT.B.2"} · ${h.filter((r) => r.strategy && r.transfer).length} independent transfer tasks</p>${
       h
         .slice()
         .reverse()
         .map(
           (e) =>
             `<p><strong>${e.ref} · ${e.a}${e.b ? " + " + e.b : ""} · ${e.form}</strong> · ${e.example ? "Worked example" : e.strategy === null ? "Strategy not observed" : e.strategy ? "Independent" : e.independent ? "Total only" : "Assisted"}<br>${e.errors.length ? "Observed pattern · " + e.errors.join(", ") + "<br>" : ""}First to last response · ${e.inputs.map((a) => a.join(", ")).join(" → ")}<br>${e.hints} hints · ${Math.round(e.duration / 1000)}s · ${e.source}<br>${e.steps.slice(-20).join(" · ")}</p>`,
         )
         .join("") || "No observations."
     }</details>`;
   })
   .join("")}
 <p>Verified means two different independent examples of that form. Proficiency needs four of five independent tasks across two forms. Mastery needs six of seven, transfer and a later check after 24 hours.</p>
 ${btn("index", "All 357 references")}</div>`,
    );
  }
  private pinCard() {
    if (!this.r.reeds?.pins) return "";
    const card = shellCard(this.r.reeds);
    const button = this.g.j.canChangePin()
      ? btn(card.action, card.label, card.worn ? "" : "primary")
      : "";
    return `<div class="xentry">${pinArt("shell")}<span><b>Shell pin</b>
      <small>${card.status}</small><small>${lines.pinShell}</small></span>${button}</div>`;
  }
  private friendCard() {
    if (!this.r.done) return "";
    const card = starterCard(this.g);
    const button = card.action ? btn(card.action === "job" ? "lesson:1" : "grow", card.label, "primary") : "";
    return `<div class="xentry">${pic(growthArt(this.r.starter, this.r))}<span><b>${card.name}</b><small>${card.detail}</small></span>${button}</div>`;
  }
  menuHTML() {
    const s = this.s;
    const east = this.east;
    if (east && this.popup.startsWith("grow:")) {
      const id = this.popup.slice(5);
      return panel(crew[id][0] + " → " + crew[id][1],
        `<div class="xparty">${pic(id)}${pic(id === this.r.starter ? "longway/" + id : id)}</div>
        <div class="xrow">${btn("chooseGrow:" + id + ":yes", "Grow", "primary")}${btn("chooseGrow:" + id + ":no", "Stay little")}</div>`);
    }
    switch (this.popup) {
      case "report":
        return this.report();
      case "index":
        return panel(
          "Grade 1 curriculum",
          `<div class="xreport"><p>118 lessons · 20 adventures · 357 playable skills</p>${grade.titles
            .map(
              (title, i) =>
                `<details><summary>${i + 1}. ${title}</summary>${grade.references
                  .filter((n) => n.adventure === i + 1)
                  .map(
                    (n) =>
                      `<p><b>${n.code}　${n.name}</b><br>${n.id} · ${n.lesson} · ${n.stage}<br>${n.standards.join(", ") || "Additional reference"}${n.needsReview ? " · Mapping review" : ""}</p>`,
                  )
                  .join("")}</details>`,
            )
            .join("")}</div>`,
        );
      case "pause":
        return panel(
          "Ride paused",
          `<p>Tap a track or use the arrow keys to turn. Hold the brake to slow down. Use your glove to lift a gate.</p>${this.settings()}${btn("exitRide", "Leave the ride")}`,
          "Resume",
        );
      case "settings":
        return panel("Settings", this.settings());
      case "shop":
        return panel(
          "General Store",
          `<p>${s.coins} coins · ${s.gems} crystals · ${s.rest} extra snacks</p>${stock
            .map(([art, label, info, price], i) => {
              const cost = price - (s.side.includes(10) ? 2 : 0),
                owned = s.earned.includes("buy" + i) || (i === 2 && s.earned.includes("treasure")) || (i === 3 && s.earned.includes("chassis"));
              return `<div class="xentry">${pic(art)}<span><b>${label}</b><small>${info}</small></span>${btn("buy:" + i, owned ? "Packed" : cost + " coins" + (s.coins >= cost ? " → " + (s.coins - cost) + " left" : ""), "primary", owned || s.coins < cost)}</div>`;
            })
            .join(
              "",
            )}${btn("craft", "Trade 8 crystals for a snack", "", s.gems < 8)}`,
        );
      case "team":
        if (east) return panel("Friends", east.roster.map(id => {
          const count = east.marks[id] ?? 0;
          const big = east.grown.includes(id);
          const name = id === "pup" ? east.crumb.name : crew[id][+big];
          const art = growthArt(id, this.r);
          const move = id === "claw" && count >= 3 ? "Pinch · Hold a repair arm" :
            id === "pup" && count >= 3 ? "Pounce · Mark a hidden target" : crew[id][2];
          const grow = !big && count >= 10 && id === this.r.starter;
          return `<div class="xentry">${pic(art)}<span><b>${name}</b><small>${move} · ${count} ★</small></span>
            ${btn("active:" + id, east.active === id ? "With you" : "Choose", "", east.active === id)}
            ${btn("waiting:" + id, "Partner", east.waiting === id ? "primary" : "", east.waiting === id)}
            ${grow ? btn("previewGrow:" + id, "Grow", "primary") : ""}</div>`;
        }).join(""));
        return panel(
          "Choose a friend",
          this.members
            .map(
              (m) =>
                `<div class="xentry">${pic(growthArt(m, this.r))}<span><b>${m === "pup" ? this.r.name : growthName(m, this.r)}</b><small>${mates[m][1]} · Bond ${s.bond[m] || 0}</small></span>${btn("walkWith:" + m, s.pet === m ? "With you" : "Choose", s.pet === m ? "primary" : "")}</div>`,
            )
            .join(""),
        );
      case "log":
        return panel(
          "Side quests",
          `<div class="xentry">${btn("watch:-1", "Follow the main story", "primary")}<span>${s.side.length} / 12 done</span></div>${jobs.map((j, i) => east && s.step < 26 && j[2] === "bird" ? "" : `<div class="xentry">${pic(j[2])}<span>${j[0]}<small>${s.side.includes(i) ? i === 9 ? eastCaption("row63.2") : i === 11 ? eastCaption("row64.3") : j[7] : s.accepted.includes(i) ? (i === 9 ? eastCaption("row63.1") : i === 11 ? eastCaption("row64.2") : j[4]) + " · " + names[j[5]] : j[3] + " · " + names[j[1]]}</small></span>${s.side.includes(i) ? "✓" : s.accepted.includes(i) ? btn("watch:" + i, "Track") : ""}</div>`).join("")}`,
        );
      case "railway":
        return panel(
          "Pick a track",
          (s.map === "river" && !s.earned.includes("vaultKey") ? "<p>" + eastCaption("row61.4") + "</p>" : "") + this.availableRoutes() ||
            "<p>Meet Otto at Eastbank to start the training loop.</p>",
        );
      case "orders":
        return panel(
          "Help with a delivery",
          `<p>Choose a delivery route and follow the star. To do one job here, tap Pack now.</p>${btn("route:-1", "Follow the story")}${objectives
            .map((o, i) => {
              const count = s.cursor[i],
                review =
                  s.review.includes(i) ||
                  (s.reviewAt[i] && s.reviewAt[i] <= Date.now());
              return `<div class="xentry">${pic(["basket", "glove", "crystal", "cart", "claw", "tess"][i])}<span><b>${["Fill a tray", "Nell’s bakery", "Pack the first cart", "Fill the train", "Sort the cargo", "Check the orders"][i]}</b><small>${o} · ${Math.min(count, lessons[i].length)} / ${lessons[i].length}</small>${bar(count, lessons[i].length, "#44bc92")}</span>${review ? btn("review:" + i, "Review") : ""}${btn("lesson:" + i, "Pack now")}${btn("route:" + i, "Route", "primary")}</div>`;
            })
            .join("")}`,
        );
      case "measure":
        return panel(
          "Fix the crooked stall",
          `<p>Find a board that’s as long as this leg.</p><div class="xboard" style="width:60%"></div>${[3, 5, 4].map((n) => btn("match:" + n, "<i class='xboard' style='width:" + n * 15 + "%'></i>", "plank")).join("")}<p>${this.sub}</p>`,
        );
      case "fetch":
        return panel(
          "Play fetch",
          `<div class="xparty">${pic("runpup")}</div>${btn("fetch", "Throw the stick", "primary")}`,
        );
      case "map":
        return panel(
          places[s.map].name,
          `<p>Choose where you’d like to walk.</p><div class="xgrid">${this.spots.map((o, i) => btn("walk:" + i, (o.goal ? "★ " : "") + o.name, o.goal ? "primary" : "")).join("")}</div>`,
        );
      default:
        return panel(
          "Ranger pack",
          `<div class="xentry">${pinPortrait(pic(this.hero + "0"), this.r.reeds?.worn === "shell")}<span>Ranger level ${this.level}<small>${this.xp} XP · ${s.coins} coins · ${s.gems} crystals</small></span>${pic(growthArt(east?.active ?? s.pet, this.r))}</div>${this.friendCard()}${this.pinCard()}<div class="xgear">${[
            this.g.glove ? "glove" : "",
            this.g.jacket ? "jacket" : "",
            this.r.recruit ? "pup" : "",
            s.step >= 10 ? "claw" : "",
            s.step >= 10 ? "wheel" : "",
            this.g.store || this.g.charm ? "shield" : "",
            this.g.berry ? "berry" : "",
            s.earned.includes("chassis") ? "cart" : "",
            s.earned.includes("pass") ? "medal" : "",
          ]
            .filter(Boolean)
            .map((k) => pic(k))
            .join(
              "",
            )}</div><p>${east ? this.getQuest().name + " · " + s.rest + (s.rest === 1 ? " snack" : " snacks") : "Explore Millbrook to find new gear."}</p><div class="xgrid packActions">${east && east.phase === "walk" ? btn("train", s.east?.home ? "Train to Eastbank" : "Train to Millbrook") + btn("railway", "Ride again") : ""}${btn("valley", s.step >= stops.length ? "Valley map" : "Field guide", "primary")}${btn("team", "Friends")}${btn("log", "Side quests")}${btn("orders", "Deliveries")}${btn("map", "Walk nearby")}${btn("report", "Learning report")}${btn("settings", "Settings")}${btn("mill", this.r.done ? "Ranger Lodge" : "Village square")}${btn("home", "Save & quit")}</div>`,
        );
    }
  }
  settings() {
    return `<div class="xgrid">${Object.entries({
      music: "Music",
      voice: "Read new lines",
      effects: "Effects",
      motion: "Motion",
      slow: "Slow rides",
      assist: "Help steering",
    })
      .map(([k, v]) =>
        btn(
          "toggle:" + k,
          v +
            " · " +
            ((
              k === "slow" || k === "assist"
                ? this.s[k]
                : pref[k as keyof typeof pref]
            )
              ? "On"
              : "Off"),
        ),
      )
      .join("")}</div>`;
  }
  draw(quiet = false) {
    const s = this.s,
      prev = this.readText;
    const focus = (document.activeElement as HTMLElement)?.dataset?.x;
    this.readText = "";
    this.lineId = "";
    let html = "";
    const east = this.east;
    if (this.popup) html = this.menuHTML();
    else if (east && east.phase === "cue") {
      const bar = eastCueBar(east);
      this.readText = bar.words;
      this.lineId = bar.id;
      html = bar.html;
    } else if (east && (east.phase === "ride" || east.phase === "load" || east.phase === "fight" || this.loadCelebration)) {
      html = "";
    }
    else
      switch (s.view) {
        case "dialog":
          html = notice(s);
          this.readText = s.dialog!.words;
          break;
        case "ride":
          html = rails(s);
          break;
        case "school":
          html = school(s);
          this.readText = message(s.work!);
          break;
        case "lost":
          html = panel(
            "Let’s try again",
            `<div class="xparty">${pic(s.pet)}</div><p>We’re out of hearts. Let’s try a different move this time.</p>${btn("retry", "Try again", "primary")}${s.failures >= 2 ? btn("retry:shield", "Start with a shield") : ""}`,
            "",
          ).replace(/<button data-x="back"[^>]*>×<\/button>/, "");
          break;
        case "battle":
          html = battleUI(s.clash!, this.members, this.r.name, this.r);
          this.readText =
            s.clash!.mirror && s.clash!.round % 3 === 2
              ? "Watch out! Tap Guard to turn the charge back on him."
              : "You can use the mirror to send a charge back at him. Tap Guard when he charges.";
          break;
        default: {
          const q = this.getQuest(),
            goal = this.spots.find((o) => o.goal);
          const tip = goal && goal.door ? "Walk to " + goal.name : q.name;
          const review =
            s.review[0] ??
            s.reviewAt.findIndex((v) => v > 0 && v <= Date.now());
          this.readText = q.name;
          html = `<div class="xtop"><b>${pic(this.hero + "0")}<span>Lv ${this.level}　 <em>●</em> ${s.coins}</span></b><strong>${names[s.map]}</strong><div>${btn("log", pic("book"), "circle")}${btn("menu", pic("bag"), "circle")}</div></div>
 <div class="xnodes">${this.spots.map((o, i) => btn("spot:" + i, (o.goal ? "★ " : o.door ? "➜ " : "") + o.name, "nodeX " + (o.goal ? "hot" : "") + (o.door ? " doorX" : ""))).join("")}</div>
 <div class="xbottom"><div class="xgo">${btn("guide", pic("compass") + `<span>${q.name}${tip === q.name ? "" : "<small>" + tip + "</small>"}</span>`)}${reader()}</div><div>${s.drafts?.length ? btn("pending", "Finish packing", "primary") : review >= 0 ? btn("review:" + review, "Help out", "primary") : btn("orders", "Deliveries")}${btn("map", pic("map"), "circle")}</div></div>`;
        }
      }
    const region =
      this.hud.querySelector(s.view === "school" ? ".study" : ".xpanel")
        ?.scrollTop || 0;
    this.hud.innerHTML = html + `<div class="xtoast" aria-live="polite"></div>`;
    const labels: Record<string, string> = {
      read: "Read aloud",
      log: "Side quests",
      menu: "Ranger pack",
      map: "Nearby places",
      undo: "Put the last spark back",
      swap: "Switch groups",
      back: "Back",
      clear: "Erase a digit",
      pause: "Pause the ride",
      check: "Check answer",
      move: "Move spark",
      touch: "Count object",
      inspect: "Look inside group",
      unseal: "Open full cart",
      plus: "Add one",
      minus: "Take one away",
    };
    this.hud.querySelectorAll<HTMLButtonElement>("[data-x]").forEach((el) => {
      const [cmd, value] = el.dataset.x!.split(":");
      const text = el.textContent?.trim();
      if (
        !text ||
        [
          "unseal",
          "inspect",
          "swap",
          "read",
          "plus",
          "minus",
          "pause",
          "clear",
        ].includes(cmd) ||
        text === "✓"
      ) {
        const field = el.closest(".wheel")?.querySelector("small")?.textContent;
        el.setAttribute(
          "aria-label",
          (labels[cmd] || cmd) +
            (field ? " · " + field : value ? " " + (Number(value) + 1) : ""),
        );
      }
    });
    if (
      s.view === "school" &&
      s.work?.source === "combat" &&
      s.work.errors.length &&
      this.lock > this.timer
    ) {
      const node = document.createElement("div");
      node.className = "xhit";
      node.innerHTML = pic(s.clash!.enemy) + "<b>−3 ♥</b>";
      this.hud.append(node);
    }
    if (this.readText)
      document.getElementById("live")!.textContent = this.readText;

    if (this.popup || (s.view === "school" && !s.work?.done))
      this.hud.querySelector(".xpanel")?.scrollTo(0, region);
    if (focus && this.quick)
      this.hud
        .querySelector<HTMLButtonElement>('[data-x="' + focus + '"]')
        ?.focus({ preventScroll: true });
    if (!east || east.phase === "walk") {
      if (this.readText !== prev || !quiet) {
        sound.hush();
        if ("speechSynthesis" in window && this.swipe) {
          speechSynthesis.cancel();
          this.swipe = 0;
        }
      }
      if (this.readText && (!s.east || s.view !== "world") && (!quiet || this.readText !== prev))
        this.speak(this.readText);
    }
    if (east) this.syncEastUI(east);
    this.save();
  }

  move(dt: number) {
    const k = this.keys,
      s = this.s,
      p = pos(s.x, s.y);
    const x =
      +(k.has("arrowright") || k.has("d")) -
      +(k.has("arrowleft") || k.has("a"));
    const y =
      +(k.has("arrowdown") || k.has("s")) - +(k.has("arrowup") || k.has("w"));
    if (x || y) {
      this.auto = k.has("shift");
      this.walkTo(pos(s.x + x * 52, s.y + y * 52));
    }
    const stride =
      dt * (this.auto ? 0.66 : 0.434) * (s.side.includes(0) ? 1.18 : 1);
    advance(p, this.path, stride);
    const dx = p.x - s.x,
      dy = p.z - s.y;
    const was = this.walking;
    this.walking = distance(pos(s.x, s.y), p) > 0.04;
    if (this.walking) {
      this.stepTime += dt;
      if (Math.abs(dx) > Math.abs(dy) * 0.65) {
        this.heading = 4;
        this.flip = dx < 0;
      } else {
        this.heading = dy < 0 ? 8 : 0;
        this.flip = false;
      }
      s.x = p.x;
      s.y = p.z;
    } else if (was) this.save();
    const diff = distance(this.friend, p);
    const gap = trailParty(this.r, s, false).grown ? 130 : 110;
    if (diff > gap)
      advance(this.friend, [p], Math.min(diff - gap, stride * 1.14));
    advance(this.mate, [outerPlace(this.mate, this.friend, p)], stride * 1.25);
    if (!this.path.length && this.target) {
      const id = this.target;
      this.target = "";
      this.walking = false;
      this.interact(id);
    }
  }
  sprite(
    key: string,
    x: number,
    y: number,
    height: number,
    rev = false,
    shadow = true,
    gait = 0,
  ) {
    const c = this.ctx,
      im = this.art(key);
    if (!im.naturalWidth) return;
    const width = (height * im.naturalWidth) / im.naturalHeight;
    c.save();
    c.translate(x, y);
    if (shadow) {
      c.fillStyle = "#21152852";
      c.beginPath();
      c.ellipse(0, -2, width * 0.36, height * 0.072, 0, 0, 2 * Math.PI);
      c.fill();
    }
    if (rev) c.scale(-1, 1);
    if (gait) {
      c.translate(0, -Math.abs(gait) * 11);
      c.rotate(gait * 0.055);
    }
    if (key === "longway/fox")
      farTail(c, im, width, height, pref.motion ? this.timer / 1000 : 0);
    c.drawImage(im, -width / 2, -height, width, height);
    c.restore();
  }
  scene(w: number, h: number) {
    const c = this.ctx,
      s = this.s,
      t = pref.motion ? this.timer * 0.001 : 0;
    const combat =
      s.view === "battle" ||
      s.view === "lost" ||
      (s.view === "school" && s.work?.source === "combat");
    const scale = Math.max(w / 1536, h / 1024) * (combat ? 1 : 1.06);
    const x = clamp(
      (combat ? 768 : s.x) - (w * 0.5) / scale,
      0,
      1536 - w / scale,
    );
    const y = clamp(
      (combat ? 665 : s.y) - (h * 0.61) / scale,
      0,
      1024 - h / scale,
    );
    this.camera = { x, y, k: scale };
    c.save();
    c.scale(scale, scale);
    c.translate(-x, -y);
    const bg = this.art(places[s.map].ground);
    if (bg.naturalWidth) c.drawImage(bg, 0, 0, 1536, 1024);
    if (s.map === "east" && s.step < 2) {
      const z = pref.motion ? 0.57 - 0.43 * Math.exp(-(this.timer - this.brakeAt) / 1950) : 0.57;
      const step = z * (railPath.length - 1), i = Math.floor(step);
      const [ax, ay] = railPath[i], [bx, by] = railPath[i + 1];
      this.sprite("cart", ax + (bx - ax) * (step - i), ay + (by - ay) * (step - i), 85 + 68 * z);
    }
    if (s.map === "east" && s.step >= 2) this.sprite("cart", 539, 719, 121);
    if (s.map === "repair" && s.step >= 9) {
      for (let i = 0; i < 3; i++)
        this.sprite("claw", 475 + i * 48, 650 + Math.sin(t * 3 + i) * 9, 48);
    }
    if (s.map === "repair" && s.step === 10) {
      this.sprite("wheel", 735, 650, 74);
    }
    if (s.map === "pier" && s.side.includes(7)) {
      for (const [px, py] of [
        [552, 605],
        [1080, 660],
        [633, 817],
      ]) {
        const g = c.createRadialGradient(px, py, 0, px, py, 88);
        g.addColorStop(0, "#fff98c");
        g.addColorStop(0.2, "#ffbd36b0");
        g.addColorStop(1, "#fff58900");
        c.fillStyle = g;
        c.fillRect(px - 90, py - 90, 180, 180);
      }
    }
    const party = trailParty(this.r, s, this.walking);
    if (s.east?.active === "swimmer") {
      party.art = "swimmer";
      party.grown = false;
      party.size = 92;
      party.crumb = this.walking ? "runpup" : "opening/smile";
    }
    const key =
      this.hero +
      (this.heading +
        (this.walking ? [0, 1, 2, 3][Math.floor(this.stepTime / 103) % 4] : 0));
    if (!combat) {
      const people = [
        ...this.spots.map((o, i) => ({ ...o, i })),
        { id: "me", name: "", x: s.x, y: s.y, art: key, size: 151, i: -1 },
        {
          id: "pet",
          name: "",
          x: this.friend.x,
          y: this.friend.z,
          art: party.art,
          size: party.size,
          i: -1,
        },
        ...(party.crumb
          ? [
              {
                id: "crumb",
                name: "",
                x: s.x + 32,
                y: s.y + 91,
                art: party.crumb,
                size: 82,
                i: -1,
              },
            ]
          : []),
        ...(s.east && s.east.roster.includes("claw") && s.east.active !== "claw"
          ? [
              {
                id: "claw-mate",
                name: "",
                x: this.mate.x,
                y: this.mate.z,
                art: "claw",
                size: 76,
                i: -1,
              },
            ]
          : []),
      ].sort((a, b) => a.y - b.y);
      if (this.path.length) {
        const dest = this.path[this.path.length - 1];
        c.strokeStyle = "#fffac9";
        c.lineWidth = 4;
        c.beginPath();
        c.ellipse(
          dest.x,
          dest.z,
          25 + 5 * Math.sin(t * 7),
          11,
          0,
          0,
          Math.PI * 2,
        );
        c.stroke();
      }
      const buttons = this.hud.querySelectorAll<HTMLButtonElement>(".nodeX");
      const positions: { x: number; y: number; w: number }[] = [];

      // Place the name of whoever you're going to first. Any other name in the way then moves
      // up, not down, so no name lands on somebody's face.
      const first = (o: { i: number }) => (this.spots[o.i]?.goal ? 0 : 1);
      for (const o of [...people].sort((a, b) => first(a) - first(b))) {
        const node = buttons[o.i];
        const spot = this.spots[o.i];
        if (node) {
          let nx = (o.x - x) * scale;
          const size = Number(node.dataset.size) || node.offsetWidth;
          if (!node.dataset.size) node.dataset.size = String(size);
          const edge = nx < 0 || nx > w;
          node.hidden = edge && !spot?.goal;
          nx = clamp(nx, 8 + size / 2, w - 8 - size / 2);
          let ny = clamp((o.y - o.size - y) * scale - 4, 125, h - 100);
          if (!node.hidden) {
            for (
              let count = 0;
              count < 4 &&
              positions.some(
                (p) =>
                  Math.abs(nx - p.x) < (size + p.w) / 2 + 7 &&
                  Math.abs(ny - p.y) < 53,
              );
              count++
            )
              ny += ny - 53 >= 125 ? -53 : ny + 53 > h - 93 ? -107 : 53;
            positions.push({ x: nx, y: ny, w: size });
            node.style.left = nx + "px";
            node.style.top = ny + "px";
          }
        }
      }
      for (const o of people) {
        const spot = this.spots[o.i];
        if (spot?.goal && (!s.east || s.east.phase === "walk")) {
          c.save();
          c.translate(o.x, o.y - 7);
          c.scale(1, 0.45);
          c.fillStyle = "#ffcf4752";
          c.strokeStyle = "#fff4a4";
          c.lineWidth = 6;
          c.beginPath();
          c.arc(0, 0, 58 + 5 * Math.sin(t * 4), 0, Math.PI * 2);
          c.fill();
          c.stroke();
          c.restore();
        }
        if (o.art)
          this.sprite(
            o.art,
            o.x,
            o.y,
            o.size + Math.sin(t * 3 + o.x) * (o.id === "pet" ? 3 : 1.8),
            o.id === "me"
              ? this.flip
              : o.id === "pet" || o.id === "claw-mate"
                ? o.x > s.x
                : o.id === "crumb" && (this.walking ? this.flip : o.x > s.x),
            true,
            o.id === "pet" && party.grown && pref.motion && this.walking
              ? Math.sin(this.stepTime / 65)
              : 0,
          );
        else {
          c.fillStyle = spot?.goal ? "#ffdf56" : "#fff3c5";
          c.strokeStyle = "#4f311f";
          c.lineWidth = 4;
          c.lineJoin = "round";
          c.beginPath();
          const y1 = o.y - 40 + Math.sin(t * 3 + o.x) * 4;
          c.moveTo(o.x - 16, y1);
          c.lineTo(o.x, y1 + 18);
          c.lineTo(o.x + 16, y1);
          c.closePath();
          c.stroke();
          c.fill();
        }
      }
      if (pref.motion) {
        for (let n = 0; n < 34; n++) {
          c.fillStyle =
            "rgba(255,246,185," + (0.35 + 0.3 * Math.sin(n + t * 1.8)) + ")";
          c.beginPath();
          c.arc(
            45 * n + Math.cos(n + t) * 22,
            905 - ((n * 193 + t * 13) % 655),
            1.5 + (n % 3),
            0,
            Math.PI * 2,
          );
          c.fill();
        }
      }
    }
    c.restore();
    if (combat && s.clash) {
      const b = s.clash,
        span = Math.min(w, h * 1.65),
        mid = h * 0.57;
      const a = pref.motion
        ? clamp((this.timer - this.turnStart) / 800, 0, 1)
        : 1;
      const swipe = Math.sin(Math.PI * Math.min(a * 2, 1)),
        retort = Math.sin(Math.PI * clamp((a - 0.5) * 2, 0, 1));
      const block = this.guard && a < 1,
        hit = block ? swipe : retort;
      const foeX = w * 0.5 + span * (0.225 - hit * 0.32);
      const teamX = w * 0.5 - span * (0.265 - (block ? 0 : swipe * 0.265));
      c.fillStyle = "#12223747";
      c.fillRect(0, 0, w, h);
      this.sprite(
        this.hero + (b.lost ? 12 : block ? 14 : swipe > 0.1 ? 13 : 4),
        teamX,
        mid,
        span * 0.187,
      );
      this.sprite(
        growthArt(b.mate, this.r),
        teamX + span * 0.105,
        mid + span * 0.038,
        span * 0.127,
      );
      if (b.mirror)
        this.sprite("mirror", teamX + span * 0.144, mid, span * 0.205);
      this.sprite(
        b.enemy,
        foeX,
        mid,
        span * (b.enemy === "clatter" ? 0.242 : 0.277) + Math.sin(t * 4) * 3,
      );
      if (b.enemy === "foreman")
        for (const dir of [-1, 1])
          if (dir < 0 ? b.left : b.right)
            this.sprite(
              "wheel",
              foeX + dir * span * 0.117,
              mid + 3,
              span * 0.075,
            );
      if (hit > 0.65 || swipe > 0.65) {
        const sx = hit > 0.65 ? teamX + span * 0.1 : foeX - span * 0.08;
        c.save();
        c.translate(sx, mid - span * 0.085);
        c.rotate(t * 6);
        c.strokeStyle = "#fff9a9";
        c.lineWidth = 6;
        for (let i = 0; i < 11; i++) {
          c.rotate((Math.PI * 2) / 11);
          c.beginPath();
          c.moveTo(0, 21);
          c.lineTo(0, span * 0.088);
          c.stroke();
        }
        c.restore();
      }
    }
  }
  tick(delta: number) {
    const dt = clamp(delta, 0, 65),
      c = this.ctx,
      s = this.s;
    const w = this.root.clientWidth,
      h = this.root.clientHeight,
      d = Math.min(devicePixelRatio || 1, 1.5);
    if (document.hidden || !w || !h) return;
    if (
      this.cv.width !== Math.round(w * d) ||
      this.cv.height !== Math.round(h * d)
    ) {
      this.cv.width = Math.round(w * d);
      this.cv.height = Math.round(h * d);
    }
    c.setTransform(d, 0, 0, d, 0, 0);
    if (s.view === "range") {
      this.range.tick(w, h, dt);
      return;
    }
    c.fillStyle = "#183746";
    c.fillRect(0, 0, w, h);
    if (!this.popup) {
      this.timer += dt;
      if (this.lock && this.timer >= this.lock) {
        this.lock = 0;
        if (s.view === "battle" && s.clash) this.afterBattle();
      } else if (
        !this.lock &&
        s.view === "battle" &&
        (s.clash?.won || s.clash?.lost)
      )
        this.afterBattle();
      if (s.view === "school" && s.work && !s.work.done) s.work.time += dt;
      if (s.view === "world" && (!s.east || s.east.phase === "walk") && !this.loadCelebration) {
        this.move(dt);
        if (this.walking && this.timer - this.clock >= 800) {
          this.clock = this.timer;
          this.save();
        }
      }
      if (!this.active) return;
    }
    const eastState = this.east;
    if (!this.popup || this.popup === "measure") {
      if (eastState && s.view !== "range") {
        const track = eastMusic(eastState);
        sound.step(track, track === "depths-2" ? 0.65 : 1, !!this.swipe);
      } else {
        sound.step(trailMusic(s), 1, !!this.swipe);
      }
    } else sound.quietMusic();
    if (eastState && eastState.phase === "ride" && this.activeRide) {
      if (!this.popup) {
        if (this.rideCaptionLeft > 0) {
          this.rideCaptionLeft -= dt;
          if (this.rideCaptionLeft <= 0) {
            this.rideCaption = "";
            this.paintRideCaption();
          }
        }
        this.acc += dt / 1000;
        const ticks = Math.floor(this.acc * 60);
        if (ticks > 0) {
          this.acc -= ticks / 60;
          const prev = this.activeRide;
          const next = advanceRide(prev, ticks);
          this.activeRide = next;
          next.detail.rail.gold = eastState.gear.trim;
          if (this.s.east) this.s.east.ride = next;
          const moving = !next.detail.paused && !next.collision && !next.arrival;
          this.setWheels(moving);
          if (next.detail.rail.gems > prev.detail.rail.gems) sound.eastFx("crystal");
          if (next.collision && !prev.collision) sound.eastFx("stop");
          if (next.arrival) sound.eastFx("stop");
          if (next.detail.cues.length) this.showRideCaption(next.detail.cues);
          this.rideUI?.paint(next);
          if (next.arrival || next.fork !== prev.fork || next.collision !== prev.collision || next.secret !== prev.secret) {
            this.sendEast({ ...stamp(eastState), type: "ride", result: next }, next.arrival ? undefined : { deferRender: true });
            if (next.arrival) {
              // The ride is gone from the page now, so this same frame has to show the place.
              // Without it the screen blinks flat blue, with every name in the middle.
              if (this.east?.phase === "walk") this.scene(w, h);
              return;
            }
          }
        }
      } else {
        this.setWheels(false);
      }
      const rail = this.activeRide.detail.rail;
      const petArt =
        eastState.active === "swimmer"
          ? "swimmer"
          : eastState.grown.includes(eastState.active)
            ? "longway/" + eastState.active
            : eastState.active === "claw"
              ? "claw"
              : "back" + eastState.active;
      const crumbArt = eastState.active === "pup" ? undefined : "backpup";
      const mate = eastState.roster.includes("claw") && eastState.active !== "claw" ? "claw" : undefined;
      drawRide(c, w, h, rail, this.art, this.hero + "8", petArt, pref.motion, crumbArt, mate);
    } else if (s.ride && s.view === "ride") {
      const r = s.ride;
      if (!this.popup) {
        this.acc += dt / 1000;
        const was = r.section,
          crystals = r.gems,
          faults = r.mistakes;
        while (this.acc >= 1 / 60) {
          railStep(
            r,
            1 / 60,
            this.keys.has("brake"),
            this.keys.has("fast"),
            s.step > 10,
          );
          this.acc -= 1 / 60;
        }
        if (r.cleared) {
          this.endRide();
          return;
        }
        if (was !== r.section || faults !== r.mistakes) {
          this.save();
          sound.fx(was === r.section ? "hurt" : "flip");
        }
        if (r.gems > crystals) sound.fx("found");
        updateRail(this.hud, r);
      }
      drawRide(
        c,
        w,
        h,
        r,
        this.art,
        this.hero + "8",
        s.pet === "claw" ? "claw" : "back" + s.pet,
        pref.motion,
      );
    } else if (!eastState || eastState.phase === "walk") this.scene(w, h);
    const el = this.hud.querySelector<HTMLElement>(".xtoast");
    if (el) {
      this.burstLeft -= dt;
      el.hidden =
        this.burstLeft <= 0 ||
        !!this.popup ||
        (s.view !== "world" && s.view !== "ride");
      if (el.textContent !== this.burst) el.textContent = this.burst;
    }
  }
}

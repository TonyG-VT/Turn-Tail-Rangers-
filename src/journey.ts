import {
  arrive,
  atCreek,
  creekLine,
  duration,
  enterReeds,
  followLine,
  healBeat,
  landBeat,
  splashBeat,
  type Reeds,
} from "./reeds";
import { openPool, outsideStones, stonePlay } from "./pool";
import { reachable, rotate, layout, suggestion, fixed } from "./creek";
import { intent, type Duel, spar, startDuel, warning } from "./rival";
import type { Millbrook } from "./main";
import { rescueNext } from "./rescue";
import { nellLines, nextCue, startCues } from "./chapterStart";
import { pos } from "./navigation";
import {
  type Friend,
  start,
  aimBrack,
  bellCue,
  bellMax,
  lossCue,
  switchBrack,
  retry,
  rushing,
  reflecting,
  restoreFight,
} from "./battle";
import * as learn from "./learning";
import { nextBossTrack, type BrackTrack } from "./music";
import * as glove from "./gloveLesson";
import { readiness, signature, sumKey } from "./academy";
import { ProblemSession } from "./problemSession";
import type { Task, Step, Level, Evidence, Move } from "./learning";
import { sound, preferences as pref, type Line } from "./sound";
import * as storage from "./saves";
export type Slot = "home" | "demo" | "sample" | "preview";
type Page =
  | "title"
  | "story"
  | "ranger"
  | "starter"
  | "pre"
  | "lift"
  | "meet"
  | "brack"
  | "victory"
  | "home"
  | "lodge"
  | "creek"
  | "pip"
  | "duel"
  | "crew";
export type Run = {
  longWay?: import("./longway").Way;
  expedition?: import("./expedition").Expedition;
  session: string;
  page: Page;
  skin: number;
  starter: Friend;
  name: string;
  ready: boolean;
  warm: number[];
  seed: number;
  brackTrack?: BrackTrack;
  level: Level;
  rows: Evidence[];
  history: Evidence[];
  task?: Task;
  lastAlone?: boolean;
  mathAttempts?: glove.MathAttempt[];
  keypadShown?: boolean;
  pileShown?: boolean;
  heard: string[];
  region: number;
  lifted: boolean;
  recruit: boolean;
  millHp: number;
  safe: boolean;
  open: boolean;
  done: boolean;
  creek?: { tiles: number[]; roof: boolean; hint?: number; atPool?: boolean };
  reeds?: Reeds;
  ribbon?: boolean;
  met?: boolean;
  walkWith?: Friend;
  duel?: Duel;
  callMate?: boolean;
  crossed?: boolean;
  bunny?: boolean;
};
function fresh(): Run {
  return {
    session:
      Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8),
    page: "title",
    skin: 0,
    starter: "fox",
    name: "Crumb",
    ready: false,
    warm: [],
    level: 1,
    seed: Math.floor(Math.random() * 100000),
    rows: [],
    heard: [],
    history: [],
    region: 1,
    lifted: false,
    recruit: false,
    millHp: 10,
    safe: false,
    open: false,
    done: false,
  };
}
export const slotNames = {
  demo: "Presentation",
  home: "Adaptive play",
  sample: "Sample history",
  preview: "Scene preview",
};
const keys = [
  "area",
  "avatar",
  "pet",
  "mode",
  "line",
  "stage",
  "fight",
  "inFight",
  "glove",
  "store",
  "charm",
  "gateReady",
  "secret",
  "berry",
  "dock",
  "jacket",
  "lastRoute",
  "wins",
  "losses",
  "cleared",
  "hint",
  "assisted",
  "mirrored",
  "hero",
  "buddy",
] as const;
const slots = Object.keys(slotNames) as Slot[];
export class Journey {
  run = fresh();
  slot: Slot = "home";
  available: Partial<Record<Slot, any>> = {};
  initialized = false;
  constructor(public g: Millbrook) {}
  async boot() {
    const g = this.g;
    for (const key of slots) this.available[key] = await storage.load(key);
    // The last writer can be a demo. Only Demo controls select another slot.
    this.initialized = true;
    if (g.mode === "scene" && this.run.page === "title") g.ui.render();
  }
  private sessions: Partial<Record<Slot, ProblemSession>> = {};
  get problems() {
    return (this.sessions[this.slot] ??= new ProblemSession(this.slot));
  }
  get reportRun(): Run {
    return this.title ? (this.available[this.slot]?.run ?? this.run) : this.run;
  }
  get reportTitle() {
    const profile = slotNames[this.slot];
    return (
      "Learning report · " +
      (this.slot === "home" ? profile : "Demo · " + profile)
    );
  }
  get history() {
    return this.run.history.concat(this.run.rows);
  }
  get active() {
    return this.g.inFight
      ? this.g.fight.friend
      : this.run.recruit && !this.run.done
        ? "pup"
        : (this.run.walkWith ?? this.run.starter);
  }
  get title() {
    return this.g.mode === "scene" && this.run.page === "title";
  }
  canChangePin() {
    const { page, reeds } = this.run;
    const trip = this.run.expedition;
    if (trip?.ride || trip?.work || trip?.east?.fight || trip?.east?.job || trip?.east?.ride) return false;
    if (!reeds?.pins || this.g.inFight || page === "duel" || this.run.expedition?.clash) return false;
    if (page === "creek" && reeds.phase === "pins" && this.waitingForQuestion) return false;
    // The reeds encounter runs on the creek page, outside g.inFight.
    return (
      page !== "creek" ||
      !["lunge", "fight", "roll", "reply"].includes(reeds.phase)
    );
  }
  setShellPin(wear: boolean) {
    const r = this.run.reeds;
    const pin = wear ? "shell" : undefined;
    if (!r || !this.canChangePin() || r.worn === pin) return false;
    r.worn = pin;
    if (this.run.page === "creek" && r.phase === "pins") {
      this.queuedCreekLine = undefined;
      this.creekCue = this.g.line = wear ? "pinWear" : "pinShell";
    }
    sound.fx("equip");
    this.save();
    return true;
  }
  save() {
    const g = this.g;
    if (!this.initialized || this.title || g.mode === "busy") return;
    const data = Object.fromEntries(keys.map((k) => [k, g[k]]));
    const snap = structuredClone({
      schema: this.run.expedition?.east ? 4 : 3,
      id: this.slot,
      time: Date.now(),
      run: this.run,
      data,
      seen: [...g.seen],
    });
    if (storage.save(this.slot, snap) === false) return;
    this.available[this.slot] = snap;
    try {
      localStorage.setItem("turntail-beyond-current", this.slot);
    } catch {}
  }
  restore(slot: Slot) {
    const g = this.g,
      s = this.available[slot];
    if (!s) return;
    this.slot = slot;
    try {
      if (
        !["mill", "village", "bridge", "lodge"].includes(s.data.area) ||
        ![
          "scene",
          "roam",
          "talk",
          "plan",
          "choose",
          "math",
          "lost",
          "reward",
          "opening",
        ].includes(s.data.mode) ||
        !Array.isArray(s.run.heard)
      )
        throw Error();
      const { data, run, seen } = structuredClone(s);
      // B9's pins field records how the pair was earned. Keep that source
      // for the shell, and retire the hook even in a saved fight.
      if (run.reeds?.phase === "strap") run.reeds.phase = "pool";
      if (run.reeds?.selected === "hook") run.reeds.selected = "shell";
      if (run.reeds?.worn === "hook") delete run.reeds.worn;
      if (run.reeds?.fight?.pin === "hook") delete run.reeds.fight.pin;
      if (data.fight?.pin === "hook") delete data.fight.pin;
      if (data.line === "pinHook") data.line = "pinShell";
      if (run.reeds?.tilted && !run.reeds.mark && !run.reeds.board)
        run.reeds = openPool(run.reeds, run.lastAlone);
      // B5 could save either on the walk to the fence or in its close-up.
      // Taking the charm now opens the Gate encounter directly. Its spent
      // state is separate, so losing the shield never reopens the chest.
      if (data.line === "latchHint" || data.line === "latchTry") {
        data.mode = "roam";
        data.line = "ready";
        data.glove = data.cleared = data.charm = data.gateReady = true;
      }
      // B5 showed the prize before announcing the first win.
      if (
        data.gateReady === undefined &&
        data.mode === "reward" &&
        data.wins === 1 &&
        !data.jacket &&
        data.line === "jacket"
      )
        data.line = "won";
      data.gateReady ??= !!(
        data.triedLatch ||
        data.charm ||
        data.inFight ||
        data.lastRoute ||
        data.jacket
      );
      delete data.triedLatch;
      if (
        data.mode === "talk" &&
        data.line !== "chest" &&
        !nellLines.includes(data.line)
      ) {
        data.line = "nell";
      }
      if (data.gateReady && (data.jacket || data.fight.round >= 2))
        data.charm = false;
      if (run.task?.makeTen && run.task.prompt === "extra") {
        run.task.prompt = "gateExtra";
        if (data.mode === "math") data.line = "gateExtra";
      }
      if (data.inFight && !data.fight.boss) {
        data.fight = restoreFight(
          data.fight,
          run.rows?.find((row: Evidence) => row.step === 0)?.outside,
        );
        if (data.mode === "opening" && !data.fight.aimed)
          data.line = "aimBeetle";
        if (data.mode === "lost" && !data.fight.route)
          data.line = lossCue(data.fight, true);
        if (data.hero === "snack") data.hero = undefined;
        if (data.buddy === "flame") data.buddy = undefined;
      }
      if (data.inFight && data.fight.boss) {
        data.fight = restoreFight(
          data.fight,
          run.rows?.find((row: Evidence) => row.step === 2)?.outside,
        );
        if (data.mode === "lost")
          data.line = lossCue(data.fight, ["lostCharge", "lostCharge2"].includes(data.line));
        if (data.mode === "plan") {
          if (
            data.buddy === "flame" &&
            data.fight.friend === "pup" &&
            data.fight.bell
          )
            data.fight = aimBrack(data.fight, "bell", true);
          data.line = rushing(data.fight)
            ? reflecting(data.fight)
              ? "heavyB"
              : "heavyA"
            : data.fight.bell || !data.fight.route
              ? bellCue(data.fight)
              : data.fight.route === "mirror"
                ? "mirrorReady"
                : "spring";
        }
      }
      if (run.task?.step === 1 || run.task?.step === 2) {
        if (!run.task.boardLevel) learn.resumeRescueTask(run.task);
        if (data.mode === "math") data.line = run.task.prompt;
        if (run.task.step === 1 && data.mode === "lost") {
          data.mode = "math";
          data.line = run.task.prompt;
        }
      }
      if (run.task) {
        glove.resumeChapter(run.task);
        if (data.mode === "math") data.line = run.task.prompt;
      }
      // A legacy wheel could be powered with Crumb waiting below.
      if (
        data.area === "mill" &&
        run.lifted &&
        !run.recruit &&
        data.mode === "roam"
      ) {
        data.mode = "scene";
        data.line = "lever";
        run.page = "lift";
      }
      if (
        data.area === "bridge" &&
        run.recruit &&
        !run.safe &&
        data.mode === "roam" &&
        !run.expedition?.view
      ) {
        run.page = "brack";
        data.mode = "scene";
        data.line = "brack";
      }
      // Keep old checkpoints playable after removing the bridge repair.
      run.millHp ??= 10;
      // Continue goes to the first choice if a new or legacy save was
      // taken during the non-interactive opening.
      if (data.mode === "scene" && run.page === "story") {
        run.page = "ranger";
        data.line = "ranger";
      }
      if (run.page === "fix") {
        run.page = "brack";
        data.line = "brack";
      }
      if (data.line === "wood") data.line = "follow";
      if (run.page === "meet" && data.line === "follow") data.line = "homeGoal";
      if (data.mode === "plan" && data.hero === "guard") {
        data.hero = data.buddy = undefined;
        // Brack's prompt already accounts for the bell and the next charge.
        if (!data.fight.boss)
          data.line = reflecting(data.fight) ? "reflect" : "again";
      }
      // Before B4 the victory, lever and reunion saves were all at the
      // bridge. Replay the departure for those checkpoints only. Later
      // expeditions can still have the bridge as their underlying area.
      if (
        data.area === "bridge" &&
        !run.expedition?.view &&
        (run.safe || run.open || run.page === "victory" || run.page === "home")
      ) {
        // Old saves have no longWay field. Preserve an explicit departure
        // cue if present, otherwise replay the original victory as before.
        if (!run.longWay) {
          if (data.line === "nellCliff") run.longWay = { beat: "cliff" };
          if (data.line === "nellLongWay") run.longWay = { beat: "call" };
          if (data.line === "trainOut") run.longWay = { beat: "trainOut" };
        }
        run.page = "victory";
        run.safe = true;
        run.done = false;
        data.mode = "scene";
        data.line = "wonBoss";
        data.inFight = false;
        data.avatar = pos(670, 540);
        data.pet = pos(589, 553);
      }
      run.open = false;
      if (data.line === "cross" || data.line === "home") data.line = "region1";
      if (
        run.page === "creek" &&
        (!Array.isArray(run.creek?.tiles) || run.creek.tiles.length !== 12)
      )
        throw Error();
      if (run.page === "duel" && !run.duel) throw Error();
      this.run = run;
      this.hoist = +run.lifted;
      this.rescuing = false;
      this.liftUp = 0;
      g.rescueMotion = undefined;
      g.active = undefined;
      g.cancelWalk();
      g.keys.clear();
      g.ui.fade(0);
      Object.assign(g, data);
      g.lastRoute = data.lastRoute;
      g.hero = data.hero;
      g.buddy = data.buddy;
      g.seen = new Set(seen);
      g.setArea(data.area, data.avatar);
      g.pet = data.pet;
      g.moving = false;
      this.animation = undefined;
      this.queuedCreekLine = undefined;
      if (
        g.mode === "scene" &&
        run.page === "creek" &&
        run.creek?.atPool &&
        run.reeds
      ) {
        // Old saves can have a targeting prompt on a completed turn. Rebuild
        // the caption from the saved beat, never replay the paid action.
        const first = creekLine(run.reeds);
        const second = first && followLine(first);
        this.showCreekLine(second && g.line === second ? second : first);
        return;
      }
      g.ui.render();
      sound.hush();
      if (run.expedition?.view) g.trail.restore();
      else if (
        g.mode === "talk" ||
        rescueNext(g.line) ||
        (g.mode === "plan" && (g.line === "heavyA" || g.line === "heavyB")) ||
        (g.mode === "roam" && (nextCue(g.line) || g.line === "ready")) ||
        (g.mode === "reward" && !g.jacket && g.wins === 1)
      )
        g.show(g.mode, g.line);
    } catch {
      this.reset("home");
      this.page("title");
    }
  }
  reset(slot: Slot, fade = true) {
    const g = this.g;
    this.slot = slot;
    this.run = fresh();
    this.hoist = this.liftUp = 0;
    this.rescuing = false;
    this.run.seed = slot === "home" ? this.run.seed : 8;
    g.rescueMotion = undefined;
    g.active = undefined;
    g.cancelWalk();
    g.keys.clear();
    g.ui.fade(0, fade);
    g.ui.clearToast();
    Object.assign(g, {
      glove: false,
      store: false,
      charm: false,
      gateReady: false,
      secret: false,
      berry: false,
      dock: false,
      jacket: false,
      lastRoute: undefined,
      seen: new Set(),
      wins: 0,
      losses: 0,
      hint: true,
      cleared: false,
      assisted: false,
      mirrored: false,
      stage: 0,
      inFight: false,
      fight: start(),
      hero: undefined,
      buddy: undefined,
    });
    g.setArea("village", pos(512, 641));
    g.pet = pos(582, 662);
    g.dir = 0;
    g.heroArt.body.angle = g.bug.body.angle = 0;
    g.bug.body.clearTint();
  }
  begin() {
    if (!this.initialized) return;
    const slot = this.slot === "preview" ? "demo" : this.slot;
    const { ready, level } = this.run;
    const prior = this.available[slot]?.run;
    // Cut directly to the play bow. A reset flash would hide the first bark.
    this.reset(slot, false);
    this.problems.restart();
    const r = this.run;
    r.ready = ready;
    r.level = level;
    if (slot === "home" && prior) {
      r.history = [...prior.history, ...prior.rows].slice(-48);
      r.heard = prior.heard.filter((id: string) => !startCues.has(id));
      if (prior.expedition) {
        const priorBook = prior.expedition;
        const next = this.g.trail.s;
        next.book = structuredClone(priorBook.book);
        if (priorBook.campaign) {
          next.campaign = structuredClone(priorBook.campaign);
          next.campaign!.view = "";
          next.campaign!.pending = undefined;
        }
        next.cursor = priorBook.cursor.slice();
        next.badges = priorBook.badges.slice();
        next.review = priorBook.review.slice();
        next.reviewAt = priorBook.reviewAt.slice();
      }
    }
    if (slot === "sample") {
      for (let i = 0; i < 4; i++) {
        const t = learn.request(
          (i % 3) as Step,
          "mirror",
          "sample" + i,
          111 + i,
          r.history,
          true,
          2,
        );
        for (let j = 0; j < learn.shape(t).need; j++) learn.transfer(t, j);
        learn.submit(t, learn.shape(t).total);
        r.history.push(
          learn.evidence(t, "sample-prior", Date.now() - 90000000 + i),
        );
      }
    }
    this.page("story");
  }
  page(p: Page, line?: Line) {
    this.run.page = p;
    this.g.show("scene", line ?? (p as Line));
  }
  first(id: Line) {
    const creek =
      this.run.page === "creek" &&
      this.run.creek?.atPool &&
      this.creekCue === id;
    if (
      id === "story" ||
      id === "wonBoss" ||
      !pref.voice ||
      (!creek &&
        this.g.mode !== "math" &&
        this.run.heard.includes(id) &&
        !nextCue(id) &&
        !rescueNext(id) &&
        ![
          "missFight",
          "turnOver",
          "chargeAgain",
          "chargeChance",
          "lostCharge2",
          "shellOne",
          "shellSave",
          "heavyA",
          "heavyB",
          "lostBell",
          "homeGoal",
          "momBark",
          "crumbTeam",
          "brack",
          "chooseBoss",
        ].includes(id) &&
        !["meetNell", "nellGlove", "jacket"].includes(id)) ||
      this.g.paused ||
      !sound.activated ||
      (!creek &&
        [
          "again",
          "after",
          "go",
          "settings",
          "title",
          "basicAny",
          "moveAny",
        ].includes(id))
    )
      return;
    // The quest comes first in DOM order, but the caption has its own
    // speaker and stays visible while that control is reading.
    const b =
      document.querySelector<HTMLButtonElement>("#float .voice") ??
      document.querySelector<HTMLButtonElement>("#ui .voice");
    if (!b) return;
    if (!this.run.heard.includes(id)) this.run.heard.push(id);
    sound.readAloud(id, b);
  }
  ask(step: Step, move: Move) {
    const r = this.run;
    const earned = r.rows.find((row) => row.step === step);
    if (earned) {
      if (move === "lift") {
        r.lifted = true;
        this.page("lift", "lever");
        return;
      }
      this.g.power(move, glove.award(earned, earned.outside));
      return;
    }
    if (r.task?.step === step) {
      // A defeat changes the fight, not the learning history or the help already given.
      r.task.move = move;
      r.task.returning = true;
      this.g.show("math", r.task.prompt as Line);
      return;
    }
    const t = glove.chapterTask(
      step, move, r.session, r.seed, r.lastAlone, r.mathAttempts,
    );
    r.task = t;
    if (!r.keypadShown) {
      t.queued!.push("answerHow");
      r.keypadShown = true;
    }
    this.queuePile(t);
    this.boardElapsed = 0;
    this.g.show("math", t.prompt as Line);
  }
  private queuePile(t: Task) {
    if (t.support !== "S2" || this.run.pileShown) return;
    this.run.pileShown = true;
    (t.queued ??= []).push(t.step === 1 ? "pileTap" : "pileTapGlove");
  }
  private boardElapsed = 0;
  tickBoard(delta: number) {
    const t = this.run.task;
    if (!t?.boardLevel) return;
    this.boardElapsed += delta;
    if (t.modeling) {
      if (this.boardElapsed < 440) return;
      this.boardElapsed = 0;
      glove.modelStep(t);
      sound.fx("move", 0.5);
      if (!t.modeling && t.stage !== "done") {
        (t.queued ??= []).push("helpHowMany");
        this.boardElapsed = 2350;
      }
      this.g.ui.render();
      this.save();
      return;
    }
    if (sound.speaking) return;
    if (t.stage === "done") {
      if (t.makeTen && this.boardElapsed >= 1500) this.moveSpark("releasePower");
      return;
    }
    if (this.boardElapsed < 2600) return;
    const next = t.queued?.shift();
    if (next) {
      this.boardElapsed = 0;
      t.prompt = next;
      this.g.show("math", next as Line);
    }
  }
  moveSpark(action: string) {
    const g = this.g,
      r = this.run,
      t = r.task!;
    if (t.stage === "done") {
      if (action !== "releasePower") return;
      const { move } = t;
      r.task = undefined;
      if (move === "lift") {
        g.rescueBeat(
          "power",
          1550,
          "flip",
          () => {
            r.lifted = true;
            this.page("lift", "lever");
          },
          { bonus: learn.shape(t).left },
        );
      } else g.power(move, glove.award(t, learn.shape(t).left));
      return;
    }
    const [cmd, val] = action.split(":");
    const n = Number(val);
    const fullPile = cmd === "pile" && t.moved.length === learn.shape(t).need;
    const before = t.prompt;
    const submissions = t.responses.length;
    let announce = false;
    if (t.boardLevel) {
      announce = glove.boardAction(t, action);
      if (announce) {
        this.boardElapsed = 0;
        t.queued = [];
        this.queuePile(t);
      }
    } else if (cmd === "spark") {
      if (t.stage === "count") learn.outside(t, n);
      else learn.transfer(t, n);
    } else if (cmd === "back") learn.transfer(t, n, true);
    else if (cmd === "check" && t.makeTen) learn.checkGlove(t);
    else if (cmd === "digit") learn.enterDigit(t, n);
    else if (cmd === "erase") learn.eraseDigit(t);
    else if (cmd === "check") learn.checkTotal(t);
    else if (cmd === "answer") learn.submit(t, n);
    else if (cmd === "swap") learn.reverse(t);
    else if (cmd === "tip") learn.help(t);
    else return;
    if (announce || before !== t.prompt) sound.hush();
    if (
      (cmd === "answer" || cmd === "check") &&
      t.responses.length > submissions &&
      !t.responses.at(-1)!.correct
    ) {
      if (t.step === 1) {
        // Record the next support immediately, even if a child types the
        // next answer before the feedback has finished playing.
        if (t.autoHelp) {
          const feedback = t.prompt;
          glove.boardHelp(t);
          t.queued = [t.prompt];
          t.prompt = feedback;
        }
        g.show("math", t.prompt as Line);
      } else {
        r.lastAlone = false;
        (r.mathAttempts ??= []).push(glove.attempt(t));
        r.task = undefined;
        g.missedAnswer();
      }
      return;
    }
    if ((t as Task).stage === "done") {
      if (!r.rows.some((e) => e.id === t.id)) {
        const e = learn.evidence(t, r.session);
        r.rows.push(e);
        const result = glove.attempt(t);
        (r.mathAttempts ??= []).push(result);
        r.lastAlone = result.alone;
        // Building ten is evidence of grouping, not of answering 7 + 4.
        if (!t.makeTen) this.problems.remember(sumKey(...e.pair));
        const follow = g.trail.s;
        if (e.strategy === false && !follow.review.includes(1)) follow.review.push(1);
        follow.reviewAt[1] = e.at + 86400000;
      }
      sound.fx("win");
      if (t.makeTen && !t.boardLevel) {
        this.save();
        this.moveSpark("releasePower");
        return;
      }
    } else sound.fx(cmd === "answer" ? "guard" : "equip");
    const reannounce = announce || t.prompt !== before;
    g.line = t.prompt as Line;
    g.ui.render();
    if (pref.motion && announce && (cmd === "spark" || cmd === "pile") &&
      (fullPile || t.prompt === "gateExtra2" || t.prompt === "extra")) {
      document.querySelector<HTMLElement>(`[data-act="${action}"]`)?.animate?.(
        [{ transform: "translateY(0)" }, { transform: "translateY(-16px)" }, { transform: "translateY(0)" }],
        { duration: 380, easing: "ease-out" },
      );
    }
    if (reannounce) {
      g.ui.announce(g.line);
      this.first(g.line);
    }
    this.save();
  }
  hoist = 0;
  rescuing = false;
  liftUp = 0;
  driveBack() {
    const g = this.g;
    this.run.safe = true;
    g.inFight = false;
    g.setArea("bridge", pos(665, 540));
    g.pet = pos(586, 567);
    this.page("victory", "wonBoss");
  }
  depart() {
    // The train unlocks Eastbank. Keep the Lodge as
    // the return destination underneath the existing expedition screen.
    const g = this.g;
    this.run.done = true;
    this.run.page = "home";
    g.setArea("lodge", pos(740, 805));
    g.mode = "roam";
    g.line = "region1";
    g.ui.render();
    g.trail.start("east");
  }
  goBridge() {
    const g = this.g;
    g.cancelWalk();
    sound.fx("woof");
    g.setArea("bridge", pos(927, 550));
    this.page("brack", "rampGoal");
  }
  // A retry can start without ever leaving combat. Change the take here,
  // never on a turn, a new question or a restored board.
  get brackTrack(): BrackTrack {
    return this.run.brackTrack ?? "boss";
  }
  boss() {
    const g = this.g;
    g.setArea("bridge", pos(927, 550));
    g.pet = pos(1005, 586);
    if (g.fight.boss && g.fight.outcome === "lost") {
      this.run.brackTrack = nextBossTrack(this.brackTrack);
      g.fight = retry(g.fight, this.run.reeds?.worn ?? null);
    } else {
      this.run.brackTrack = this.run.seed % 2 ? "boss-2" : "boss";
      g.fight = start(true, 0, "pup", true, this.run.reeds?.worn);
    }
    g.fight.shield = Number(!!g.store);
    g.fight.berry = g.berry;
    this.run.millHp = g.fight.max;
    g.inFight = true;
    g.mirrored = false;
    g.hero = undefined;
    g.buddy = undefined;
    g.first = true;
    this.run.heard = this.run.heard.filter(
      (id) => id !== "bell" && id !== "bellPounce",
    );
    sound.fx("alarm");
    g.show("plan", bellCue(g.fight));
  }
  outing?: {
    run: Run;
    time: number;
    duration: number;
    paint: (p: number) => void;
    finish: () => void;
  };
  tickOuting(dt: number) {
    const r = this.run;
    if (
      this.g.mode === "scene" &&
      r.page === "creek" &&
      r.creek?.atPool &&
      r.reeds
    ) {
      const queued = this.queuedCreekLine;
      if (queued && !sound.speaking && (queued.wait -= dt) <= 0)
        this.showCreekLine(queued.id);
      if (this.waitingForQuestion && !this.queuedCreekLine && !sound.speaking) {
        this.waitingForQuestion = false;
        this.g.ui.render();
      }
      if (duration(r.reeds)) this.tickReeds(r.reeds, dt);
      return;
    }
    const o = this.outing;
    if (!o) return;
    if (o.run !== this.run) {
      this.outing = undefined;
      return;
    }
    const p = Math.min(1, (o.time += dt) / o.duration);
    o.paint(p);
    if (p >= 1) {
      this.outing = undefined;
      o.finish();
    }
  }
  hall() {
    const g = this.g,
      r = this.run;
    g.cancelWalk();
    g.keys.clear();
    if (g.area !== "lodge") g.setArea("lodge", pos(740, 805));
    r.page = "home";
    g.show("roam", r.met ? "hallMap" : "hall");
  }
  private animation?: { state: Reeds; elapsed: number };
  creekCue?: Line;
  waitingForQuestion = false;
  private queuedCreekLine?: { id: Line; wait: number };
  private showCreekLine(cue?: Line) {
    this.run.page = "creek";
    this.creekCue = cue;
    // The pin explanation spans two recordings. Keep both the prize and
    // the Pack locked between them. With voices off the panel says it all.
    this.waitingForQuestion = cue === "poolMore2" ||
      (pref.voice && (cue === "reedPins" || cue === "pinShell"));
    this.g.show("scene", cue);
    const next = cue && followLine(cue);
    this.queuedCreekLine = next
      ? { id: next, wait: sound.speaking ? 0 : 3200 }
      : undefined;
  }
  private tickReeds(state: Reeds, dt: number) {
    if (this.animation?.state !== state) this.animation = { state, elapsed: 0 };
    const a = this.animation;
    const returning = state.phase === "pool" && !!state.miss;
    const length =
      pref.motion || state.phase === "call" || state.phase === "fixed" ||
      state.phase === "roll" || state.phase === "stones" || returning ||
      (state.phase === "reply" && state.reply?.shell)
        ? duration(state)
        : state.phase === "lunge"
          ? 1200
          : 450;
    const previous = a.elapsed / length;
    // Finish explaining the winning faces before the die starts to move.
    if (state.phase === "roll" && previous < landBeat && sound.speaking) return;
    // Keep the attempted count visible until its hint has been heard.
    if (returning && previous >= 0.62 && sound.speaking) return;
    a.elapsed += dt;
    const t = Math.min(1, a.elapsed / length);
    const passed = (beat: number) => previous < beat && t >= beat;
    if (state.phase === "roll" && passed(landBeat)) {
      sound.fx("move");
      this.showCreekLine(creekLine(state, t));
    }
    if (state.phase === "reply" && state.reply) {
      const hit = state.reply;
      if (passed(0.21) && hit.bite) sound.fx("bite");
      if (passed(splashBeat) && hit.splash) sound.fx("ripple");
      if (passed(healBeat) && hit.healed) sound.fx("heal");
      const cue = creekLine(state, t);
      if (cue && this.creekCue !== cue) this.showCreekLine(cue);
    }
    // Keep the page clock in charge of the paid actions, even across pauses.
    const stage = document.querySelector<HTMLElement>(".reeds");
    stage?.style.setProperty("--progress", String(t));
    if (state.phase === "stones" || returning) {
      stage?.style.setProperty("--stoneClock", a.elapsed + "ms");
      if (state.phase === "stones") {
        const play = stonePlay(state.board!);
        if (stage && state.board!.level === "M1") {
          const outside = outsideStones(state.board!, a.elapsed);
          const tray = stage.querySelector<HTMLElement>(".stoneTray");
          if (tray && tray.dataset.outside !== String(outside)) {
            tray.dataset.outside = String(outside);
            tray.querySelectorAll("svg").forEach((stone, i) => {
              stone.style.visibility = i < outside ? "visible" : "hidden";
            });
          }
        }
        play.add.forEach((_, i) => {
          if (passed((play.first + i * play.pace + 230) / length))
            sound.fx("move");
        });
        if (play.overflow && passed((play.first + 4 * play.pace) / length))
          sound.fx("ripple", 0.5);
      }
    }
    if (stage && state.phase === "roll") {
      const landed = t >= landBeat;
      const spin = pref.motion ? Math.max(0, (t - 0.2) / (landBeat - 0.2)) : 0;
      stage.dataset.landed = String(landed);
      stage.style.setProperty("--roll", String(landed ? 1 : spin));
    }
    if (stage && (state.phase === "reply" || state.example)) {
      stage.dataset.impact =
        t >= healBeat ? "heal" : t >= splashBeat ? "splash" : "strike";
    }
    if (
      stage &&
      pref.motion &&
      ["approach", "walk", "crossing"].includes(state.phase)
    ) {
      const frame = Math.floor(a.elapsed / 134);
      stage.dataset.stride = String(frame % 4);
    }
    if (state.phase === "lunge" && passed(0.26)) sound.fx("ripple");
    if (t < 1 || state.example || (this.creekCue && sound.speaking)) return;
    this.animation = undefined;
    if (state.phase === "crossing") {
      this.run.reeds = { ...state, phase: "wheel" };
      this.run.crossed = true;
      this.g.travel("mill", this.run.creek!.roof);
    } else {
      const next = arrive(state, this.run.starter);
      // The first words of the award play over these nine notes.
      if (next.phase === "fixed") sound.fx("found");
      if (next.phase === "pins") sound.fx("win", pref.voice ? 0.13 : 1);
      if (next.fight?.outcome === "lost") sound.fx("lose");
      this.presentReeds(next);
    }
  }
  private presentReeds(state: Reeds) {
    const g = this.g;
    const old = this.run.reeds;
    this.run.reeds = state;
    const cue = creekLine(state);
    if (
      old &&
      g.mode === "scene" &&
      this.run.page === "creek" &&
      creekLine(old) === cue &&
      (old.phase === state.phase ||
        (old.phase === "pool" && state.phase === "book"))
    ) {
      // Aiming or selecting a move must not restart the pair of prompts.
      g.ui.render();
      this.save();
    } else
      this.showCreekLine(
        old?.phase === "call" && !state.invited ? undefined : cue,
      );
  }
  private playReeds(action: string) {
    const r = this.run,
      state = r.reeds!;
    if (state.phase === "pins" && this.waitingForQuestion) return;
    if (action === "back" && r.done && !duration(state)) {
      this.creek(r.creek?.roof);
      return;
    }
    // Show both outcomes in a demo (seed 2 rolls 1, then 5). Leave the
    // route and other draws alone. A preview can still request a face.
    const demo = this.slot === "demo" || this.slot === "preview";
    const forcedRoll = this.slot === "preview" && action === "run"
      ? Number(new URLSearchParams(location.search).get("creekRoll"))
      : undefined;
    const next = atCreek(state, action, r.starter, {
      growth: r,
      seed: demo ? 2 : r.seed,
      forcedRoll,
      lastAlone: r.lastAlone,
    });
    if (next === state) {
      if (action === "stone" && state.fitted === 4) sound.fx("tap", 0.35);
      return;
    }
    if (next.board && (action === "check" || action === "help"))
      r.lastAlone = next.board.alone;
    if (action === "help" && next.board?.prompt === "poolHowMany") {
      r.reeds = next;
      this.showCreekLine("poolHowMany");
      return;
    }
    // The four placement ticks must be the only counting sounds.
    if (next.phase === "stones") {
      this.presentReeds(next);
      return;
    }
    if (!state.dived && next.dived) this.g.trail.s.coins += 25;
    const trip = r.expedition;
    if (trip?.east) {
      if (!state.invited && next.invited && !trip.east.roster.includes("swimmer"))
        trip.east.roster.push("swimmer");
      if (!state.mark && next.mark && !trip.earned.includes("longway:bakery")) {
        const marks = trip.east.marks;
        marks[r.starter] = (marks[r.starter] ?? 0) + 1;
      }
    }
    sound.fx(
      action === "go"
        ? "strike"
        : action === "guard"
          ? "guard"
          : next.phase === "call"
            ? "paddle"
            : action === "wear"
              ? "equip"
              : action === "dive" && !state.dived
                ? "found"
                : "move",
    );
    this.presentReeds(next);
  }
  creek(spring = false, fromGate = false) {
    const r = this.run;
    r.creek = { tiles: layout(spring), roof: spring };
    if (!r.done || (r.expedition?.east && !r.reeds)) {
      r.creek.atPool = true;
      this.presentReeds(
        r.reeds
          ? { ...r.reeds, phase: "pool" }
          : { ...enterReeds(r.seed), phase: fromGate ? "approach" : "fork" },
      );
      return;
    }
    this.page("creek", r.bunny ? "creekRepeat" : "creekBack");
  }
  outingAct(cmd: string, value: string) {
    const r = this.run,
      g = this.g,
      c = r.creek,
      d = r.duel;
    if (this.outing && this.outing.run === r) return true;
    if (cmd === "bunHeal" && r.bunny) {
      const f = g.fight;
      if (
        g.mode === "plan" &&
        f.boss &&
        !f.healed &&
        f.hp < f.max &&
        !reflecting(f)
      ) {
        f.hp = Math.min(f.max, f.hp + 3);
        f.healed = true;
        g.sparks(g.avatar, 0x8dffab, 22);
      } else if (
        g.mode === "scene" &&
        r.page === "duel" &&
        d &&
        !d.healed &&
        d.hearts > 0 &&
        d.hearts < 10 &&
        d.hp
      ) {
        d.hearts = Math.min(10, d.hearts + 3);
        d.healed = true;
      } else return true;
      sound.fx("heal");
      g.ui.render();
      this.save();
      return true;
    }
    if (g.mode !== "scene") return false;
    if (r.page === "creek" && c) {
      if (cmd === "brook" && r.reeds) {
        if (c.atPool) this.playReeds(value);
        else if (value === "pool") {
          c.atPool = true;
          this.presentReeds({ ...r.reeds, phase: "pool" });
        }
        return true;
      }
      if (c.atPool) return false;
      if (cmd === "rewind") {
        this.creek(c.roof);
        return true;
      }
      if (
        cmd === "clue" ||
        cmd === "plank" ||
        cmd === "befriend" ||
        cmd === "cross"
      ) {
        const idx = Number(value);
        if (cmd === "plank" && !fixed(idx) && c.tiles[idx]) {
          sound.fx("move");
          c.tiles[idx] = rotate(c.tiles[idx]);
          c.hint = undefined;
        }
        const paths = reachable(c.tiles),
          destination =
            cmd === "befriend" || (cmd === "clue" && r.done && !r.bunny)
              ? 0
              : 3;
        const route = paths.get(destination);
        if (cmd === "clue" || (!route && cmd !== "plank")) {
          if (cmd === "clue" && paths.has(3) && !r.bunny && !paths.has(0))
            c.hint = suggestion(c.tiles, 0);
          else c.hint = suggestion(c.tiles, destination);
        }
        if ((cmd === "cross" || cmd === "befriend") && route) {
          const bun = destination === 0;
          const frames = bun
            ? [...route, ...route.slice(0, -1).reverse()]
            : route;
          const walker = document.querySelector<HTMLElement>(".crossWalker")!;
          sound.hush();
          sound.fx("leap");
          this.outing = {
            run: r,
            time: 0,
            duration: pref.motion ? frames.length * 230 : 85,
            paint: (p) => {
              if (!pref.motion) return;
              const q = p * (frames.length - 1),
                a = frames[Math.floor(q)],
                b = frames[Math.ceil(q)],
                t = q % 1;
              walker.style.left =
                12.5 + 25 * ((a % 4) * (1 - t) + (b % 4) * t) + "%";
              walker.style.top =
                ((0.5 + Math.floor(a / 4) * (1 - t) + Math.floor(b / 4) * t) /
                  3) *
                  100 +
                "%";
              walker.style.marginTop = -Math.sin(t * Math.PI) * 12 + "px";
              if (bun && p > 0.48) {
                walker.classList.add("foundBun");
                document
                  .querySelector(".tile .islandArt")
                  ?.classList.add("collected");
              }
            },
            finish: () => {
              sound.fx("found");
              c.hint = undefined;
              if (bun) {
                r.bunny = true;
                this.page("creek", "creekSaved");
              } else if (r.done) this.hall();
              else {
                // A pre-creek save keeps all its plank turns and Dandelion.
                // Its old crossing now joins the walk at the fork.
                this.creek(c.roof);
              }
            },
          };
          return true;
        }
        const cue =
          c.hint !== undefined && c.hint >= 0
            ? "creekTrail"
            : paths.has(0) && !r.bunny
              ? "creekBun"
              : paths.has(3) && !r.done
                ? "creekGo"
                : r.done && !r.bunny
                  ? "creekBack"
                  : r.done && paths.has(3)
                    ? "creekFinish"
                    : r.done
                      ? "creekRepeat"
                      : "creek";
        const fresh = g.line !== cue;
        if (fresh && cue !== "creek") sound.fx("found");
        if (fresh) this.page("creek", cue);
        else {
          g.ui.render();
          this.save();
        }
        if (pref.motion && cmd === "plank")
          document
            .querySelector('[data-act="plank:' + idx + '"] svg')
            ?.animate(
              [{ transform: "rotate(-90deg)" }, { transform: "rotate(0deg)" }],
              { duration: 215, easing: "ease-out" },
            );
        return true;
      }
    }
    if (!r.done) return false;
    if (cmd === "rival") {
      this.page("pip");
      return true;
    }
    if (
      (cmd === "mate" || cmd === "duel") &&
      (value === r.starter || value === "pup")
    ) {
      r.walkWith = value;
      if (cmd === "mate") {
        sound.fx("found");
        this.hall();
      } else {
        r.duel = startDuel(value);
        r.callMate = false;
        this.page("duel", warning(r.duel));
      }
      return true;
    }
    if (r.page !== "duel" || !d || d.hearts === 0 || d.hp === 0) return false;
    if (cmd === "assistPip" && d.support) {
      r.callMate = !r.callMate;
      sound.fx("tap");
      g.ui.render();
      this.save();
      return true;
    }
    if (
      cmd === "spar" &&
      (value === "pounce" || value === "parry" || value === "rest")
    ) {
      const result = spar(d, value, !!r.callMate, r);
      if (result === d) return true;
      sound.hush();
      sound.fx(
        value === "parry" ? "guard" : value === "rest" ? "equip" : "leap",
      );
      const hero = document.querySelector<HTMLElement>(".rangerTeam")!,
        foe = document.querySelector<HTMLElement>(".pipTeam")!;
      const hit = d.hearts - result.hearts,
        deal = d.hp - result.hp;
      let clash = false;
      const show = (where: HTMLElement, msg: string) => {
        const pop = document.createElement("div");
        pop.className = "damagePop";
        pop.textContent = msg;
        where.appendChild(pop);
      };
      show(
        hero,
        value === "parry" ? "Mirror!" : value === "rest" ? "+2 ◆" : "Jump!",
      );
      this.outing = {
        run: r,
        time: 0,
        duration: pref.motion ? 1180 : 230,
        paint: (p) => {
          if (!clash && p > 0.43) {
            clash = true;
            sound.fx(hit ? "hurt" : deal ? "strike" : "guard");
            if (deal) show(foe, "−" + deal);
            if (hit) show(hero, "−" + hit);
          }
          if (!pref.motion) return;
          const h = Math.sin(p * Math.PI),
            v = Math.sin(Math.min(1, p * 1.8) * Math.PI);
          hero.style.transform =
            value === "pounce"
              ? `translate(${h * 16}vw,${-v * 16}vh)`
              : hit && p > 0.5
                ? `translateX(${-h * 4}vw)`
                : "";
          foe.style.transform = `translate(${(intent(d) === "rush" ? -v * (value === "pounce" ? 7 : 20) : 0) + (p > 0.5 && deal ? h * 5 : 0)}vw,${intent(d) === "stomp" ? -v * 11 : 0}vh)`;
        },
        finish: () => {
          const defending = r.ribbon;
          r.duel = result;
          r.callMate = false;
          if (!result.hp) {
            r.ribbon = true;
            if (r.expedition?.accepted.includes(5)) g.trail.complete(5);
            sound.fx("win");
          } else if (!result.hearts) sound.fx("lose");
          this.page(
            "duel",
            !result.hp
              ? defending
                ? "winAgain"
                : "winPip"
              : !result.hearts
                ? "losePip"
                : warning(result),
          );
        },
      };
      return true;
    }
    return false;
  }
  world(id: string) {
    const g = this.g,
      r = this.run;
    switch (id) {
      case "atlas":
        this.page("lodge", "region1");
        return true;
      case "rival":
        r.met = true;
        this.page("pip");
        return true;
      case "friends":
        this.page("crew");
        return true;
      case "pond":
        this.creek();
        return true;
      case "finish":
        g.seen.add(g.lastRoute!);
        sound.fx("woof");
        this.page("lift", r.lifted ? "lever" : "lift");
        break;
      case "guardian":
        if (r.recruit && !r.safe) this.page("brack", "rampGoal");
        break;
      default:
        return false;
    }
    return true;
  }
  jump(step: string) {
    const g = this.g,
      starter = this.run.starter,
      skin = this.run.skin;
    this.reset("preview");
    this.run.skin = skin;
    this.run.starter = starter;
    const r = this.run;
    if (step === "village") {
      g.show("roam", "start");
      return;
    }
    g.glove = true;
    g.gateReady = g.cleared = true;
    g.nav.clearVines();
    if (step === "gate") {
      g.charm = true;
      g.setArea("village", pos(975, 550));
      g.enterBattle(true);
      return;
    }
    if (step === "split") {
      g.enterBattle(true);
      g.active = undefined;
      g.avatar = pos(927, 550);
      g.pet = pos(1005, 586);
      Object.assign(g.fight, { aimed: true, enemy: 12, round: 2, hp: 7 });
      this.ask(0, "mirror");
      return;
    }
    g.lastRoute = "mirror";
    g.wins = 1;
    g.jacket = true;
    if (step === "creek") {
      this.creek();
      return;
    }
    r.crossed = true;
    if (step === "mill") {
      g.setArea("mill", pos(963, 276));
      g.show("roam", "flowers");
      return;
    }
    r.lifted = r.recruit = true;
    if (step === "bridge") {
      this.goBridge();
      return;
    }
    if (step === "boss") {
      this.boss();
      return;
    }
    r.safe = r.done = true;
    this.hall();
  }
  act(id: string) {
    const g = this.g,
      r = this.run,
      [cmd, value] = id.split(":");
    if (this.outingAct(cmd, value)) return true;
    switch (cmd) {
      case "valley":
      case "allskills":
        this.jump("lodge");
        g.trail.s.step = 26;
        g.trail.start("forest");
        g.trail.range.enter(cmd === "allskills" ? "catalog" : "map");
        return true;
      case "rush":
        this.jump("lodge");
        g.trail.start("east");
        return true;
      case "outpost":
        g.trail.start("east");
        return true;
      case "market":
        g.trail.start("market");
        return true;
      case "beyondReport":
        g.trail.openReport();
        return true;
      case "begin":
        this.begin();
        return true;
      case "resume":
        this.restore("home");
        return true;
      case "resumeProfile":
        this.restore(this.slot);
        return true;
      case "resumePreview":
        this.restore("preview");
        return true;
      case "new":
        this.reset("home");
        this.page("title");
        return true;
      case "profile":
        this.reset(value as Slot);
        this.page("title");
        g.ui.dialog("demo");
        return true;
      case "level":
        r.level = Number(value) as Level;
        g.ui.dialog("demo");
        return true;
      case "checkReady":
        r.ready = !r.ready;
        g.ui.dialog("demo");
        return true;
      case "jump":
        this.jump(value);
        return true;
      case "skin":
        r.skin = Number(value);
        this.page("starter");
        return true;
      case "starter":
        r.starter = value as Friend;
        if (r.expedition) r.expedition.pet = r.starter;
        sound.hush();
        sound.fx("found");
        g.ui.render();
        this.first(r.starter);
        this.save();
        return true;
      case "startTeam":
        if (r.ready) this.page("pre", "pair");
        else g.show("roam", "start");
        return true;
      case "warm": {
        const i = r.warm.length;
        r.warm.push(+value);
        if (readiness[i]) this.problems.remember(signature(readiness[i]));
        if (i === 2) {
          const n = r.warm.filter((x, j) => x === [3, 3, 14][j]).length;
          r.level = n === 3 ? 2 : 1;
          if (n < 2) this.page("pre", "warmEnd");
          else g.show("roam", "start");
        } else this.page("pre", i === 0 ? "split" : "teen");
        return true;
      }
      case "nextScene":
        this.page("ranger");
        return true;
      case "readyDone":
        g.show("roam", "start");
        return true;
      case "powerLift":
        if (
          g.mode === "scene" &&
          r.page === "lift" &&
          !r.lifted &&
          g.line !== "liftIn"
        )
          g.rescueBeat("lower", 1950, "woof", () =>
            this.page("lift", "liftIn"),
          );
        return true;
      case "pullHandle":
        if (g.mode === "scene" && r.page === "lift" && r.lifted && !r.recruit)
          g.rescueBeat("hoist", 2750, "leap", () => {
            r.recruit = true;
            sound.fx("win");
            this.page("meet");
          });
        return true;
      case "nickname":
        if (
          r.page !== "meet" ||
          !["crumbTeam", "homeGoal"].includes(g.line) ||
          !["Crumb", "Biscuit", "Scout"].includes(value)
        )
          return true;
        r.name = value;
        g.ui.render();
        this.save();
        return true;
      case "toBridge":
        if (r.page === "meet" && g.line === "homeGoal") this.goBridge();
        return true;
      case "face":
        this.boss();
        return true;
      case "lodge":
        this.hall();
        return true;
      case "region":
        r.region = +value;
        sound.hush();
        sound.fx("found");
        g.line = ("region" + value) as Line;
        g.ui.render();
        this.first(g.line);
        this.save();
        return true;
      case "target":
      case "petTarget":
      case "switch":
        if (g.mode === "plan" && g.fight.boss) {
          if (cmd === "switch") {
            g.fight = switchBrack(g.fight, r.starter);
            if (g.fight.bell) g.line = bellCue(g.fight);
            g.buddy = undefined;
          } else if (
            value === "boss" ||
            (value === "bell" && g.fight.bell && g.fight.bounces)
          ) {
            g.fight = aimBrack(g.fight, value, cmd === "petTarget");
            if (
              !g.fight.friendBell &&
              g.fight.friend === "pup" &&
              g.buddy === "flame"
            )
              g.buddy = undefined;
          }
          sound.fx(cmd === "switch" ? "found" : "tap");
          g.ui.render();
          this.save();
        }
        return true;
    }
    if (g.mode === "math") {
      this.moveSpark(id);
      return true;
    }
    if (g.mode === "lost" && !g.inFight && r.task?.step === 1) {
      r.millHp = 10;
      if (id === "leave") g.show("roam", "millJournal");
      else this.ask(1, "lift");
      return true;
    }
    if (g.inFight && g.fight.boss && g.mode === "lost") {
      r.millHp = 10;
      if (id === "leave") {
        g.inFight = false;
        this.page("meet", "homeGoal");
      } else if (id === "assist" && g.losses >= 2) {
        const loss = g.line;
        if (g.fight.bell || loss === "lostDrop") {
          g.rescueBeat("pounce", 1590, "leap", () => g.show("lost", loss), {
            title: "Pounce!",
            detail: "Aim at the bell and tap Pounce.",
            active: "pup",
            aimBell: true,
            friendBell: true,
            bell: true,
            before: { ...g.fight, bell: bellMax },
            after: { ...g.fight, bell: bellMax - 5 },
            dropped: false,
          });
        } else
          g.rescueBeat("guard", 2400, "guard", () => g.show("lost", loss), {
            title: "Guard",
            detail: "You're holding the wall",
            blocking: true,
          });
      } else if (id === "retry") this.boss();
      return true;
    }
    return false;
  }
}

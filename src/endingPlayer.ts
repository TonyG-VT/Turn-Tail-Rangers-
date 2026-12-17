import {
  arrival,
  endingFrame,
  endingLines,
  bakeryVisible,
  cliffUntil,
  liftAt,
  stationAt,
  trainAt,
  type EndingFrame,
} from "./ending";
import type { Fight } from "./battle";
import { EndingStage } from "./endingStage";
import { sound, preferences, url } from "./sound";
import lines from "./lines.json";
import { LongWayStage } from "./longwayStage";
import { growthSeconds, type Input, type LongWay } from "./longway";
import dialogue from "./longwayLines.json";

export const endingArt = [
  "bakery",
  "longway/turtle",
  "longway/fox",
  "longway/bat",
  "green",
  "longway-creek/stream",
  "longway-creek/fittings",
  ...[
    "cliff",
    "tracks",
    "boards",
    "landing",
    "bearing",
    "fence",
    "passage",
    "latch",
    "post",
    "train",
  ].map((name) => "ending/" + name),
  ...[
    "rear",
    "watch",
    "lean",
    "call",
    "paw",
    "offer",
    "inhale",
    "woof",
    "smile",
    "contact",
    "pass",
    "coil",
    "extend",
  ].map((name) => "opening/" + name),
];

// Reuse the lever strike, timber clack, and both dogs' own calls from B3.
// The effects stem contains the river too. Fade each excerpt at both edges.
export const effects = [
  { at: 2.73, from: 6.08, length: 0.52 },
  { at: 3.6, from: 6.06, length: 0.87 },
  { at: liftAt + 0.14, from: 6.31, length: 0.35 },
  { at: stationAt + 0.34, from: 8.24, length: 0.84 },
  { at: trainAt + 0.12, from: 0.03, length: 0.65 },
];

// The whistle emerges after Crumb's reply. Keep the wheel rhythm
// under the narrator until the train finishes rolling.
export function trainVolume(seconds: number, voice: boolean) {
  if (seconds < trainAt || seconds >= arrival - 0.24) return 0;
  const fade = Math.min(1, Math.max(0, (seconds - trainAt - 0.9) / 0.3));
  return voice ? 1 - 0.58 * fade : 1;
}

export class EndingPlayer {
  private seconds = 0;
  private last?: number;
  private stage!: EndingStage;
  private canvas!: HTMLCanvasElement;
  private caption!: HTMLOutputElement;
  private button!: HTMLButtonElement;
  private line?: EndingFrame["line"];
  private effect?: (typeof effects)[number];
  private track = new Audio(url("opening/effects.mp3"));
  private train = new Audio(url("snd/trainOut.mp3"));
  private departing = false;

  private insert!: LongWayStage;
  private elapsed = 0;
  private announced = false;
  constructor(
    private art: (name: string) => HTMLImageElement,
    readonly way: LongWay,
    private fight?: Fight,
  ) {
    if (way.beat === "cliff") this.seconds = endingLines[1].at;
    else if (way.beat === "call") this.seconds = bakeryVisible;
    else if (way.beat === "trainOut") this.seconds = trainAt;
    else if (way.beat) this.seconds = cliffUntil;
  }

  private get between() {
    const beat = this.way.beat;
    return beat && beat !== "cliff" && beat !== "call" && beat !== "trainOut";
  }

  private act(input: Input) {
    if (!this.way.act(input)) return;
    sound.hush();
    this.elapsed = 0;
    this.announced = false;
    if (this.way.beat === "call") this.seconds = bakeryVisible;
  }

  private longWayTick(dt: number) {
    const { cue, beat, starter, plank } = this.way;
    if (!this.announced) {
      this.announced = true;
      this.caption.textContent = cue ? dialogue[cue].text : "";
      if (cue && preferences.voice)
        sound.readAloud(`longway/${cue}`, this.button);
      if (beat === "grow") sound.fx(starter + "Call");
      if (beat === "unfold") sound.fx("plates");
      if (beat === "lighting" || beat === "echo") sound.fx(starter + "Call");
      if (beat === "lit" || beat === "found") sound.fx("found");
    }
    this.elapsed += dt;
    this.insert.paint(this.elapsed, dt);
    const duration = cue
      ? dialogue[cue].ms / 1000 + (beat === "earned" ? 0.55 : 0.25)
      : beat === "grow"
        ? growthSeconds
        : beat === "unfold"
          ? 1.15
          : beat === "walk"
            ? plank
              ? 5
              : 7
            : beat === "lighting" || beat === "echo" ? 1.6 : 0;
    if (beat === "trace" || beat === "choice" || beat === "tap" ||
        beat === "ovens" || beat === "beam") return;
    if (this.elapsed >= duration && !sound.speaking) this.act("next");
  }

  mount(root: HTMLElement) {
    this.canvas = root.querySelector("canvas")!;
    this.caption = root.querySelector("output")!;
    this.button = root.querySelector(".voice")!;
    this.stage = new EndingStage(
      this.canvas,
      this.art,
      this.way.run,
      this.fight,
    );
    this.last = performance.now();
    this.paint();
    this.insert = new LongWayStage(
      root,
      this.canvas,
      this.stage,
      this.art,
      this.way,
      (input) => this.act(input),
    );
    if (this.between) {
      this.caption.textContent = this.way.cue
        ? dialogue[this.way.cue].text
        : "";
      this.insert.paint(this.elapsed, 0);
    }
  }

  pause() {
    this.last = undefined;
    if (this.between && sound.speaking) {
      this.announced = false;
      this.elapsed = 0;
    }
    this.track.pause();
    this.train.pause();
    this.departing = false;
    this.effect = undefined;
    // A settings panel or hidden tab can interrupt a word. Continue from
    // the start of that line so a reader never misses part of the route.
    if (this.line && sound.speaking) {
      this.seconds = this.line.at;
      this.line = undefined;
    }
    sound.hush();
  }

  replay() {
    if (this.way.cue) {
      if (!sound.speaking) this.elapsed = 0;
      sound.readAloud(`longway/${this.way.cue}`, this.button);
      return;
    }
    if (!this.line) return;
    if (!sound.speaking) this.seconds = this.line.at;
    sound.readAloud(this.line.id, this.button);
  }

  tick(now: number) {
    const dt = Math.max(0, now - (this.last ?? now)) / 1000;
    this.last = now;
    if (this.between) {
      this.longWayTick(dt);
      return false;
    }
    // Keep the active caption, cut and next sound together if decoding
    // was slow or the player asked to hear this line again.
    if (this.line && sound.speaking && this.seconds + dt >= this.line.until) {
      this.seconds = this.line.until - 0.001;
      return false;
    }
    this.seconds += dt;
    if (!this.way.beat && this.seconds >= endingLines[1].at)
      this.way.checkpoint("cliff");
    if (this.way.beat === "cliff" && this.seconds >= cliffUntil) {
      this.seconds = cliffUntil;
      this.line = undefined;
      this.act("next");
      this.longWayTick(0);
      return false;
    }
    if (this.way.beat === "call" && this.seconds >= trainAt)
      this.way.checkpoint("trainOut");
    const frame = this.paint();
    if (this.line !== frame.line) {
      sound.hush();
      this.line = frame.line;
      if (this.line && preferences.voice)
        sound.readAloud(this.line.id, this.button);
    }
    const effect = preferences.effects
      ? effects.find(
          (e) => this.seconds >= e.at && this.seconds < e.at + e.length,
        )
      : undefined;
    if (effect !== this.effect) {
      this.track.pause();
      this.effect = effect;
      if (effect) {
        this.track.currentTime = effect.from + this.seconds - effect.at;
        this.track.volume = 0;
        this.track.play().catch(() => {});
      }
    }
    if (effect) {
      const dt = this.seconds - effect.at;
      this.track.volume = Math.min(1, dt * 18, (effect.length - dt) * 14);
    }
    // Independent of the bark excerpts. The soft opening of this mix
    // leaves room for Crumb's reply before the whistle sounds.
    const trainElapsed = this.seconds - trainAt;
    const volume = trainVolume(this.seconds, preferences.voice);
    const departing = preferences.effects && volume > 0;
    if (departing) this.train.volume = volume;
    if (departing !== this.departing) {
      this.departing = departing;
      if (departing) {
        this.train.currentTime = trainElapsed;
        this.train.play().catch(() => {});
      } else this.train.pause();
    }
    return frame.eastbank;
  }

  private paint() {
    const frame = endingFrame(this.seconds, preferences.motion);
    this.canvas.dataset.time = this.seconds.toFixed(3);
    this.canvas.dataset.shot = frame.shot;
    const words = frame.line ? lines[frame.line.id] : "";
    if (this.caption.textContent !== words) this.caption.textContent = words;
    this.stage.paint(frame, frame.t + (this.insert?.idleTime ?? 0));
    return frame;
  }
}

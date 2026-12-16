import { endingFrame, trainAt, type EndingFrame } from "./ending";
import { EndingStage } from "./endingStage";
import { sound, preferences, url } from "./sound";
import lines from "./lines.json";

export const endingArt = [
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
  { at: 20.44, from: 6.31, length: 0.35 },
  { at: 22.59, from: 8.24, length: 0.84 },
  { at: 23.69, from: 0.03, length: 0.65 },
];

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

  constructor(private art: (name: string) => HTMLImageElement) {}

  mount(root: HTMLElement) {
    this.canvas = root.querySelector("canvas")!;
    this.caption = root.querySelector("output")!;
    this.button = root.querySelector(".voice")!;
    this.stage = new EndingStage(this.canvas, this.art);
    this.last = performance.now();
    this.paint();
  }

  pause() {
    this.last = undefined;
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
    if (!this.line) return;
    if (!sound.speaking) this.seconds = this.line.at;
    sound.readAloud(this.line.id, this.button);
  }

  tick(now: number) {
    this.seconds += Math.max(0, now - (this.last ?? now)) / 1000;
    this.last = now;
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
    const dt = this.seconds - trainAt;
    const departing = preferences.effects && dt >= 0 && dt < 3.3;
    if (departing !== this.departing) {
      this.departing = departing;
      if (departing) {
        this.train.currentTime = dt;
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
    this.stage.paint(frame);
    return frame;
  }
}

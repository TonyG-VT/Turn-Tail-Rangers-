import type { Run } from "./journey";
import { rescueMarks } from "./rescue";
import { crew } from "./valley";
import type lines from "./longwayLines.json";

export type Cue = keyof typeof lines;
export type CuePath = `longway/${Cue}`;
export type Beat =
  | "cliff"
  | "lever"
  | "blocked"
  | "river"
  | "map"
  | "road"
  | "trace"
  | "train"
  | "bakery"
  | "earned"
  | "choice"
  | "grow"
  | "grew"
  | "stay"
  | "one"
  | "few"
  | "steady"
  | "tap"
  | "unfold"
  | "ready"
  | "bank"
  | "walk"
  | "tracks"
  | "latch"
  | "door"
  | "call"
  | "trainOut";
export type Way = { beat: Beat; choice?: "grow" | "stay" };
export type Input = "next" | "traced" | "grow" | "stay" | "brace" | "walk";
export type Starter = "fox" | "turtle" | "bat";

export function cueFor(beat: Beat, starter: Starter): Cue | undefined {
  switch (beat) {
    case "cliff":
    case "grow":
    case "unfold":
    case "ready":
    case "walk":
    case "call":
    case "trainOut":
      return;
    case "earned":
    case "choice":
    case "grew":
    case "stay":
    case "one":
    case "few":
      return (beat + crew[starter][0]) as Cue;
    default:
      return beat;
  }
}

// The three interactive stops never advance just because a line has ended.
// Each transition produces the next resumable beat, never an elapsed timer.
const next: Partial<Record<Beat, Beat>> = {
  cliff: "lever",
  lever: "blocked",
  blocked: "river",
  river: "map",
  map: "road",
  road: "trace",
  train: "bakery",
  earned: "choice",
  grow: "grew",
  stay: "bank",
  one: "bank",
  few: "bank",
  steady: "tap",
  unfold: "ready",
  walk: "tracks",
  tracks: "latch",
  latch: "door",
  door: "call",
};
export function advanceWay(
  state: Way,
  input: Input,
  starter: Starter,
  marks: number,
): Way {
  const { beat, choice } = state;
  if (
    beat === "choice" &&
    !choice &&
    marks >= 10 &&
    (input === "grow" || input === "stay")
  )
    return { beat: input, choice: input };
  if (beat === "trace" && input === "traced") return { beat: "train" };
  if (
    beat === "tap" &&
    input === "brace" &&
    starter === "turtle" &&
    choice === "grow"
  )
    return { ...state, beat: "unfold" };
  if ((beat === "ready" || beat === "bank") && input === "walk")
    return { ...state, beat: "walk" };
  if (input !== "next") return state;
  if (beat === "bakery")
    return { beat: marks >= 10 ? "earned" : marks === 9 ? "one" : "few" };
  if (beat === "grew")
    return {
      ...state,
      beat: starter === "turtle" && choice === "grow" ? "steady" : "bank",
    };
  const to = next[beat];
  return to ? { ...state, beat: to } : state;
}

export class LongWay {
  // Keep a partial stroke when the interface remounts in this session.
  // Only the completed trace is a save point.
  trace = 0;
  readonly marks: number;
  readonly starter: Starter;
  constructor(
    readonly run: Run,
    jacket: boolean,
    private save: () => void,
  ) {
    this.marks = rescueMarks(run, jacket).starter;
    this.starter = run.starter === "pup" ? "fox" : run.starter;
  }
  get beat() {
    return this.run.longWay?.beat;
  }
  get grown() {
    return this.run.longWay?.choice === "grow";
  }
  get plank() {
    return this.grown && this.starter === "turtle";
  }
  get cue() {
    return this.beat && cueFor(this.beat, this.starter);
  }
  checkpoint(beat: "cliff" | "trainOut") {
    this.run.longWay = { ...this.run.longWay, beat };
    this.save();
  }
  act(input: Input) {
    const previous = this.run.longWay;
    if (!previous) return false;
    const state = advanceWay(previous, input, this.starter, this.marks);
    if (state === previous) return false;
    this.run.longWay = state;
    this.save();
    return true;
  }
}

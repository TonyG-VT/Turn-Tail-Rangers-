import type { Run } from "./journey";
import { rescueMarks } from "./rescue";
import { crew } from "./valley";
import { createExpedition, reward } from "./expedition";
import { growthBonus } from "./growth";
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
  | "later"
  | "one"
  | "job"
  | "few"
  | "steady"
  | "tap"
  | "unfold"
  | "ready"
  | "bank"
  | "walk"
  | "ovens"
  | "lighting"
  | "lit"
  | "beam"
  | "echo"
  | "found"
  | "tracks"
  | "latch"
  | "door"
  | "call"
  | "trainOut";
export type Way = { beat: Beat; choice?: "grow" | "stay" };
export type Input = "next" | "traced" | "grow" | "stay" | "brace" | "help";
export type Starter = "fox" | "turtle" | "bat";
export const growthSeconds = 2.12;

export function cueFor(beat: Beat, starter: Starter): Cue | undefined {
  switch (beat) {
    case "cliff":
    case "grow":
    case "unfold":
    case "ready":
    case "walk":
    case "lighting":
    case "echo":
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

// Interactive stops never advance just because a line has ended.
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
  stay: "later",
  later: "bank",
  one: "job",
  job: "bank",
  few: "bank",
  steady: "tap",
  unfold: "walk",
  ready: "walk", // B8 saved here, after unfolding the plates.
  bank: "walk",
  lighting: "lit",
  lit: "tracks",
  echo: "found",
  found: "tracks",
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
  if (input === "help" && choice === "grow") {
    if (beat === "ovens" && starter === "fox") return { ...state, beat: "lighting" };
    if (beat === "beam" && starter === "bat") return { ...state, beat: "echo" };
  }
  if (input !== "next") return state;
  if (beat === "walk") {
    if (choice === "grow" && starter === "fox") return { ...state, beat: "ovens" };
    if (choice === "grow" && starter === "bat") return { ...state, beat: "beam" };
    return { ...state, beat: "tracks" };
  }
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

// The two Packs share this check. A bag can also open over a battle.
export function packAction(run: Run, jacket: boolean, fighting: boolean) {
  const trip = run.expedition;
  if (!run.done || run.starter === "pup" || growthBonus(run.starter, run) ||
      fighting || run.page === "duel" || trip?.clash ||
      (run.page === "creek" && run.creek?.atPool &&
        ["fight", "roll", "reply", "lunge"].includes(run.reeds?.phase ?? "")) ||
      (trip?.view && trip.view !== "world")) return;
  const count = trip?.east?.marks[run.starter] ?? rescueMarks(run, jacket).starter;
  if (count >= 10) return "grow";
  if (count === 9) return "job";
}

export function growFromPack(run: Run, jacket: boolean, fighting: boolean) {
  if (packAction(run, jacket, fighting) !== "grow") return false;
  // Keep the departure checkpoint intact. The Pack plays only the transformation.
  run.longWay = { beat: "trainOut", ...run.longWay, choice: "grow" };
  const east = run.expedition?.east;
  if (east && !east.grown.includes(run.starter)) east.grown.push(run.starter);
  return true;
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
    if (state.beat === "lit" || state.beat === "found") {
      const trip = (this.run.expedition ??= createExpedition(this.starter));
      reward(trip, "longway:" + state.beat, 0, 5);
    }
    this.save();
    return true;
  }
}

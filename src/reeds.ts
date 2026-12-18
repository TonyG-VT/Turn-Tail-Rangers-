import {
  finishStones,
  openPool,
  poolAction,
  retryPool,
  stonePlay,
  type PoolBoard,
} from "./pool";
import type { Line } from "./sound";
import type { Growth } from "./growth";
import { turn as seededTurn } from "./numberTrails";
import {
  aimCreek,
  intent,
  resolve,
  retry,
  startCreek,
  type Fight,
  type Friend,
  type Pet,
  type Pin,
} from "./battle";

export type Phase =
  | "approach"
  | "fork"
  | "walk"
  | "lunge"
  | "fight"
  | "roll"
  | "reply"
  | "pins"
  | "pool"
  | "stones"
  | "fixed"
  | "call"
  | "book"
  | "strap"
  | "wheel"
  | "crossing";

export type Reeds = {
  phase: Phase;
  spot: 1 | 2;
  revealed?: boolean;
  high?: boolean;
  seen?: boolean;
  fight?: Fight;
  rolls?: number;
  die?: number;
  strike?: boolean;
  move?: Pet;
  split?: boolean;
  example?: number;
  reply?: ReturnType<typeof resolve>;
  pins?: "fight" | "repair";
  tilted?: boolean;
  fitted: number;
  board?: PoolBoard;
  triedStones?: boolean;
  miss?: "short" | "over";
  mark?: Friend;
  invited?: boolean;
  dived?: boolean;
  diveResult?: "coins" | "empty";
  selected: Pin;
  worn?: Pin;
};

// Draw from the run seed once, independently of math performance and route.
// This record stays with the run even after returning to the village.
export function enterReeds(seed: number): Reeds {
  return {
    phase: "fork",
    spot: Math.imul(seed, 2654435761) >>> 31 ? 2 : 1,
    fitted: 0,
    selected: "shell",
  };
}

export const pool = (r: Reeds) => ({
  total: 6 + r.fitted,
  spurting: !r.mark && r.fitted >= 3,
  // B6 already saved the repair mark. Four unconfirmed stones now differ
  // from a completed repair without changing the save format.
  sealed: !!r.mark,
  coins: r.dived ? 25 : 0,
});

const linkedPrompts: Partial<Record<Line, Line>> = {
  reedMill: "reedFork",
  reedLunge: "reedRun",
  reedPins: "pinShell",
  poolTilt: "poolTip",
  poolFit: "poolMore2",
};
export const followLine = (cue: Line) => linkedPrompts[cue];
export const splashBeat = 0.39;
export const healBeat = 0.51;
export const landBeat = 0.5;

export function creekLine(r: Reeds, progress = 0) {
  switch (r.phase) {
    case "fork":
      return "reedMill";
    case "lunge":
      return "reedJump";
    case "fight":
      if (r.example)
        return (["reedShow1", "reedShow2", "reedShow3"] as const)[
          r.example - 1
        ];
      if (r.fight?.outcome === "lost") return "reedLost";
      if (r.reply?.healed) return "reedFirst";
      return r.fight?.round === 1 ? "reedLunge" : "again";
    case "roll":
      if (progress < landBeat) return "reedRoll";
      return r.die! >= 4 ? "reedAway" : "reedCaught";
    case "reply":
      // Keep the pin's line through the leaf's heal. Its hearts still rise on screen.
      if (progress >= splashBeat && r.reply?.shell)
        return r.reply.saved === 1 ? "shellOne" : "shellSave";
      if (progress >= healBeat && r.reply?.healed === 3) return "reedHeal";
      if (progress >= splashBeat && r.fight?.outcome === "won")
        return "reedWon";
      return;
    case "pins":
      return r.worn === "shell" ? "pinWear" : "reedPins";
    case "fixed":
      return "poolFixed";
    case "pool":
    case "book":
      if (r.dived) return;
      if (r.invited) return r.phase === "book" ? "poolDive" : undefined;
      if (pool(r).sealed) return "poolInvite";
      if (r.phase === "book") return;
      if (!r.tilted) return "poolTilt";
      return r.board?.prompt;
    case "stones":
      return r.board?.prompt;
    case "wheel":
      return "reedWheel";
  }
}

// Only the game clock can finish a walk, lunge or paid turn. A save in
// mid-action contains its settled result, so reloading can't spend it twice.
export function duration(r: Reeds) {
  switch (r.phase) {
    case "pool":
      return r.miss ? 1800 : 0;
    case "stones":
      return stonePlay(r.board!).end;
    case "fixed":
      return 3300;
    case "call":
      return 1100;
    case "fight":
      return r.example ? 2600 : 0;
    case "approach":
      return 2700;
    case "walk":
      return r.high ? 2000 : 1300 + 550 * r.spot;
    case "lunge":
      return 1850;
    case "roll":
      return 3400;
    case "reply":
      return r.reply?.healed ? 2650 : r.fight?.outcome === "won" ? 2000 : 1500;
    case "crossing":
      return 1900;
    default:
      return 0;
  }
}

export function arrive(r: Reeds, friend: Friend): Reeds {
  if (r.phase === "stones") return finishStones(r, friend);
  if (r.phase === "pool" && r.miss) return retryPool(r);
  if (r.phase === "call") return { ...r, phase: "book" };
  if (r.phase === "fixed")
    return { ...r, phase: r.pins === "repair" ? "pins" : "pool" };
  if (r.phase === "approach") return { ...r, phase: "fork" };
  if (r.phase === "walk")
    return { ...r, seen: true, phase: r.high ? "pool" : "lunge" };
  if (r.phase === "lunge")
    return { ...r, phase: "fight", fight: startCreek(friend, r.worn) };
  if (r.phase === "roll") {
    if (r.die! >= 4)
      return { ...r, die: undefined, fight: undefined, phase: "pool" };
    const reply = resolve(r.fight!, "run", "bite");
    return { ...r, die: undefined, phase: "reply", reply, fight: reply.next };
  }
  if (r.phase === "reply") {
    if (r.fight?.outcome === "won")
      return {
        ...r,
        phase: r.pins ? "pool" : "pins",
        pins: r.pins ?? "fight",
        reply: undefined,
      };
    return { ...r, phase: "fight" };
  }
  return r;
}

// Show three ordinary turns after repeated losses, without touching the
// attempt, paying rewards or advancing the child past the decision.
export function shownFight(r: Reeds, run?: Growth) {
  if (!r.example) return r.fight!;
  let f = aimCreek(retry(r.fight!, r.worn ?? null), "leaf");
  for (let i = 1; i < r.example; i++)
    f = aimCreek(resolve(f, "strike", "bite", run).next, "swimmer");
  return f;
}

export function escapeDie(place: "creek" | "siding", seed: number, rolls: number) {
  return seededTurn(place + "-run-" + rolls, seed)(1, 6);
}

function turn(r: Reeds, action: string, seed: number, forcedRoll?: number, run?: Growth): Reeds {
  const f = r.fight!;
  const clear = {
    strike: false,
    example: undefined,
    move: undefined,
    split: false,
    reply: undefined,
  };
  if (action === "run" && !f.outcome) {
    // Store the face on the tap. Reloading the animation never rolls again.
    const rolls = (r.rolls ?? 0) + 1;
    const die = forcedRoll && Number.isInteger(forcedRoll) && forcedRoll >= 1 && forcedRoll <= 6
      ? forcedRoll
      : escapeDie("creek", seed, rolls);
    return { ...r, ...clear, phase: "roll", rolls, die };
  }
  if (
    f.outcome === "lost" &&
    (f.losses ?? 0) >= 2 &&
    action === "example" &&
    (r.example ?? 0) < 3
  )
    return { ...r, ...clear, example: (r.example ?? 0) + 1 };
  if (f.outcome)
    return f.outcome === "lost" && action === "retry"
      ? { ...r, ...clear, fight: retry(f, r.worn ?? null) }
      : r;
  if ((action === "swimmer" && f.enemy) || (action === "leaf" && f.leaf))
    return {
      ...r,
      fight: aimCreek(f, action, r.split),
      split: false,
    };
  if (action === "split" && f.target && f.leaf && f.enemy)
    return { ...r, split: !r.split };
  if (action === "strike" && f.aimed)
    return { ...r, strike: !r.strike, split: false };
  if (
    f.aimed &&
    (action === "bite" ||
      (f.leap &&
        (action === "flame" ||
          (action === "shove" && f.friend === "turtle" && f.enemy && f.leaf))))
  )
    return { ...r, split: false, move: r.move === action ? undefined : action };
  if (
    (action === "guard" && intent(f) > 0) ||
    (action === "go" && r.strike && r.move && f.aimed && !r.split)
  ) {
    const reply =
      action === "guard"
        ? resolve(f, "guard", "bite")
        : resolve(f, "strike", r.move!, run);
    return { ...r, ...clear, phase: "reply", reply, fight: reply.next };
  }
  return r;
}

export function atCreek(
  r: Reeds,
  action: string,
  friend: Friend,
  options: { growth?: Growth; seed?: number; forcedRoll?: number; lastAlone?: boolean } = {},
): Reeds {
  switch (r.phase) {
    case "fork":
      if (action === "reveal") return { ...r, revealed: !r.revealed };
      if (action === "planks" || action === "high")
        return { ...r, phase: "walk", high: action === "high" };
      break;
    case "fight":
      return turn(r, action, options.seed ?? 0, options.forcedRoll, options.growth);
    case "pins":
      if (r.pins && action === "wear" && r.worn !== "shell")
        return { ...r, worn: "shell" };
      if (action === "pool") return { ...r, phase: "pool" };
      break;
    case "pool":
      if (action === "tilt" && !r.tilted) return openPool(r, options.lastAlone);
      if (r.board && !r.mark) {
        const next = poolAction(r, action);
        if (next !== r) return next;
      }
      if (action === "rematch" && !r.mark && r.fight?.outcome !== "won")
        return {
          ...r,
          phase: "fight",
          fight: startCreek(friend, r.worn),
          reply: undefined,
        };
      if (action === "book")
        return { ...r, phase: "book", diveResult: undefined };
      break;
    case "book":
      if (action === "invite" && pool(r).sealed && !r.invited)
        return { ...r, invited: true, phase: "call" };
      if (action === "call") return { ...r, phase: "call" };
      if (action === "dive" && r.invited && !r.diveResult)
        return { ...r, dived: true, diveResult: r.dived ? "empty" : "coins" };
      if (action === "pool") return { ...r, phase: "pool" };
      break;
    case "wheel":
      if (action === "pool") return { ...r, phase: "pool" };
      if (action === "follow") return { ...r, phase: "crossing" };
      break;
  }
  if (["pool", "book", "pins"].includes(r.phase)) {
    if (action === "wheel") return { ...r, phase: "wheel" };
  }
  return r;
}

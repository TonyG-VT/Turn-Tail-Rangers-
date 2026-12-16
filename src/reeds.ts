import {
  aimCreek,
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
  | "reply"
  | "pins"
  | "pool"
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
  strike?: boolean;
  move?: Pet;
  split?: boolean;
  example?: number;
  reply?: ReturnType<typeof resolve>;
  pins?: "fight" | "repair";
  tilted?: boolean;
  fitted: number;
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
  spurting: r.fitted === 3,
  sealed: r.fitted === 4,
  coins: r.dived ? 25 : 0,
});

export function creekLine(r: Reeds) {
  switch (r.phase) {
    case "approach":
    case "fork":
    case "walk":
      return "reedFork";
    case "lunge":
    case "fight":
    case "reply":
      return r.reply?.healed === 3 ? "reedHeal" : "reedLunge";
    case "pins":
      return "reedPins";
    case "pool":
    case "book":
      return r.invited
        ? "poolDive"
        : pool(r).sealed
          ? "poolInvite"
          : pool(r).spurting
            ? "poolSpurt"
            : r.tilted
              ? "poolFit"
              : "poolTilt";
    case "strap":
      return r.selected === "shell" ? "pinShell" : "pinHook";
    case "wheel":
    case "crossing":
      return "reedWheel";
  }
}

// Only the game clock can finish a walk, lunge or paid turn. A save in
// mid-action contains its settled result, so reloading can't spend it twice.
export function duration(r: Reeds) {
  switch (r.phase) {
    case "approach":
      return 2700;
    case "walk":
      return r.high ? 2000 : 1300 + 550 * r.spot;
    case "lunge":
      return 1850;
    case "reply":
      return r.reply?.healed ? 2650 : r.fight?.outcome === "won" ? 2000 : 1500;
    case "crossing":
      return 1900;
    default:
      return 0;
  }
}

export function arrive(r: Reeds, friend: Friend): Reeds {
  if (r.phase === "approach") return { ...r, phase: "fork" };
  if (r.phase === "walk")
    return { ...r, seen: true, phase: r.high ? "pool" : "lunge" };
  if (r.phase === "lunge")
    return { ...r, phase: "fight", fight: startCreek(friend) };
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
export function shownFight(r: Reeds) {
  if (!r.example) return r.fight!;
  let f = aimCreek(retry(r.fight!), "leaf");
  for (let i = 1; i < r.example; i++)
    f = aimCreek(resolve(f, "strike", "bite").next, "swimmer");
  return f;
}

function turn(r: Reeds, action: string): Reeds {
  const f = r.fight!;
  const clear = {
    strike: false,
    example: undefined,
    move: undefined,
    split: false,
    reply: undefined,
  };
  if (action === "run")
    return { ...r, ...clear, fight: undefined, phase: "pool" };
  if (
    f.outcome === "lost" &&
    (f.losses ?? 0) >= 2 &&
    action === "example" &&
    (r.example ?? 0) < 3
  )
    return { ...r, ...clear, example: (r.example ?? 0) + 1 };
  if (f.outcome)
    return f.outcome === "lost" && action === "retry"
      ? { ...r, ...clear, fight: retry(f) }
      : r;
  if ((action === "swimmer" && f.enemy) || (action === "leaf" && f.leaf))
    return {
      ...r,
      fight: aimCreek(f, action, r.split),
      split: false,
      reply: undefined,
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
    action === "guard" ||
    (action === "go" && r.strike && r.move && f.aimed && !r.split)
  ) {
    const reply =
      action === "guard"
        ? resolve(f, "guard", "bite")
        : resolve(f, "strike", r.move!);
    return { ...r, ...clear, phase: "reply", reply, fight: reply.next };
  }
  return r;
}

export function atCreek(r: Reeds, action: string, friend: Friend): Reeds {
  switch (r.phase) {
    case "fork":
      if (action === "reveal") return { ...r, revealed: !r.revealed };
      if (action === "planks" || action === "high")
        return { ...r, phase: "walk", high: action === "high" };
      break;
    case "fight":
      return turn(r, action);
    case "pins":
      if (action === "pool") return { ...r, phase: "pool" };
      break;
    case "pool":
      if (action === "tilt" && !r.tilted) return { ...r, tilted: true };
      if (action === "stone" && r.tilted && !pool(r).sealed) {
        if (!pool(r).spurting) return { ...r, fitted: r.fitted + 1 };
        return {
          ...r,
          fitted: 4,
          mark: friend,
          pins: r.pins ?? "repair",
          phase: r.pins ? "pool" : "pins",
        };
      }
      if (action === "rematch")
        return {
          ...r,
          phase: "fight",
          fight: startCreek(friend),
          reply: undefined,
        };
      if (action === "book")
        return { ...r, phase: "book", diveResult: undefined };
      break;
    case "book":
      if (action === "invite" && pool(r).sealed && !r.invited)
        return { ...r, invited: true };
      if (action === "dive" && r.invited && !r.diveResult)
        return { ...r, dived: true, diveResult: r.dived ? "empty" : "coins" };
      if (action === "pool") return { ...r, phase: "pool" };
      break;
    case "strap":
      if (action === "hook" || action === "shell")
        return { ...r, selected: action };
      if (action === "wear") return { ...r, worn: r.selected };
      if (action === "pool") return { ...r, phase: "pool" };
      break;
    case "wheel":
      if (action === "pool") return { ...r, phase: "pool" };
      if (action === "follow") return { ...r, phase: "crossing" };
      break;
  }
  if (["pool", "book", "strap", "pins"].includes(r.phase)) {
    if (action === "wheel") return { ...r, phase: "wheel" };
    if (r.pins && action === "strap")
      return { ...r, phase: "strap", selected: r.worn ?? "shell" };
  }
  return r;
}

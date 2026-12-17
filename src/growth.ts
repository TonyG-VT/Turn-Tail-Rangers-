import type { Run } from "./journey";
import { crew } from "./valley.ts";

// The long way and the later Friends page can both grow the starter.
// Read the choice each turn so switching friends or loading an old fight
// can't transfer the bonus, lose it, or count it twice.
export type Growth = Pick<Run, "starter" | "longWay" | "expedition">;

export function growthBonus(friend: string, run?: Growth) {
  return run &&
    friend === run.starter &&
    friend !== "pup" &&
    (run.longWay?.choice === "grow" ||
      run.expedition?.campaign?.evolved.includes(friend))
    ? 1
    : 0;
}

export function growthArt(friend: string, run?: Growth) {
  return growthBonus(friend, run) ? "longway/" + friend : friend;
}

export function growthName(friend: string, run?: Growth) {
  return crew[friend][growthBonus(friend, run)];
}

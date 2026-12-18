import type { Run } from "./journey";
import { crew } from "./valley.ts";

// The long way and the later Friends page can both grow the starter.
// Read the choice each turn so switching friends or loading an old fight
// can't transfer the bonus, lose it, or count it twice.
export type Growth = Pick<Run, "starter" | "longWay" | "expedition"> &
  Partial<Pick<Run, "done">>;

export function growthBonus(friend: string, run?: Growth) {
  if (!run || friend !== run.starter || friend === "pup") return 0;
  if (run.longWay?.choice === "grow") return 1;
  if (run.longWay?.choice === "stay") return 0;
  // A new game keeps the later campaign. Its roster must not override
  // a fresh start or a new Stay little choice on the way to Eastbank.
  const later = run.expedition?.view === "range" || (run.done && !run.longWay);
  return later && run.expedition?.campaign?.evolved.includes(friend) ? 1 : 0;
}

export function growthArt(friend: string, run?: Growth) {
  return growthBonus(friend, run) ? "longway/" + friend : friend;
}

export function growthName(friend: string, run?: Growth) {
  return crew[friend][growthBonus(friend, run)];
}

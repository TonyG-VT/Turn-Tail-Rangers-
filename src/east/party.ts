import type { Run } from "../journey";
import type { Expedition } from "../expedition";
import type { EastState, Pair } from "./contract";
import { rescueMarks } from "../rescue";
import { growthBonus } from "../growth";

export const pairOf = (state: EastState): Pair => [state.active, state.waiting];

export function trainParty(run: Run, trip: Expedition, jacket: boolean) {
  const { starter } = run;
  const roster = [...new Set([
    starter, "pup", ...(run.bunny ? ["bun"] : []),
    ...(trip.step > 9 || trip.earned.includes("copper") ? ["claw"] : []),
    ...(run.reeds?.invited ? ["swimmer"] : []),
    ...(trip.earned.includes("invited:crawler") ? ["crawler"] : []),
  ])];
  const active = roster.includes(trip.pet) ? trip.pet : starter;
  const waiting = active === "pup" ? starter : "pup";
  const base = rescueMarks(run, jacket);
  const marks: Record<string, number> = { [starter]: base.starter, pup: base.pup };
  const grown = growthBonus(starter, run) ? [starter] : [];
  return { roster, active, waiting, marks, grown };
}

// Always credit the pair from the opening action, even after a switch.
export function markPair(state: EastState, pair: Pair, key: string, count = 1) {
  const id = "marks:" + key;
  if (state.rewards.includes(id)) return;
  state.rewards.push(id);
  for (const friend of new Set(pair)) {
    const old = state.marks[friend] ?? 0;
    state.marks[friend] = old + count;
    if (old < 10 && state.marks[friend] >= 10 && !state.grown.includes(friend))
      (state.offers ??= []).push(friend);
  }
}

export function chooseFriend(state: EastState, id: string, waiting: boolean) {
  if (!state.roster.includes(id) || state.job || state.fight || state.ride) return false;
  if (id === (waiting ? state.waiting : state.active)) return false;
  if (id === (waiting ? state.active : state.waiting))
    [state.active, state.waiting] = [state.waiting, state.active];
  else if (waiting) state.waiting = id;
  else state.active = id;
  return true;
}

export function scraps(rewards: string[]) {
  return ["scrap:swimmer", "scrap:crawler", "scrap:pier"].filter(k => rewards.includes(k)).length
    - (rewards.includes("forked") ? 2 : 0);
}

export function snack(hp: number, max: number, stock: number, improved: boolean) {
  const healed = Math.min(Math.max(0, max - hp), improved || stock > 0 ? 4 : 3);
  return { hp: hp + healed, healed, stock: stock - Number(stock > 0 && healed > 0) };
}

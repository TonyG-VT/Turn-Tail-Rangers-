import { places, type Expedition } from "../expedition";
import type { Run } from "../journey";
import type { Mate } from "../mining";
import { growthBonus } from "../growth";
import type { EastState } from "./contract";
import { trainParty } from "./party";
import { cargo, rides } from "./route";

// Everything else already has a home in B10. Never save a second purse,
// copy of the book, nickname, map, coordinates or shell selection.
export type EastProgress = Omit<EastState,
  "profile" | "stop" | "map" | "purse" | "rewards" | "gear" | "crumb" | "receipts">;

export function arriveEast(run: Run, jacket: boolean) {
  const s = run.expedition!;
  if (!run.done) return;
  if (s.east) {
    // The player may have returned to Willow Creek between visits.
    for (const id of trainParty(run, s, jacket).roster)
      if (!s.east.roster.includes(id)) s.east.roster.push(id);
    return;
  }
  const party = trainParty(run, s, jacket);
  restoreGates(s);
  if (s.view === "dialog" && s.dialog &&
      /^(stop|next|load\d|ride\d|fight\d|recruit|magnet|rescue|ending|pass|finish)$/.test(s.dialog.action)) {
    s.view = "world";
    delete s.dialog;
  }
  s.east = { version: 1, phase: s.step === 26 ? "post" : "walk",
    lastActionId: 0, seed: run.seed, ...party };
}

// The same import runs when a B10 load or ride in progress lands.
export function restoreGates(s: Expedition) {
  const add = (id: string) => { if (!s.earned.includes(id)) s.earned.push(id); };
  // Crossing a B10 boundary proves the mechanism, not a specific lesson
  // or an independent solve. Never pay it again during migration.
  for (const [i, key] of [
    [1, "brake"], [9, "copper"], [9, "wheel"], [10, "magnet"], [11, "track"],
    [15, "chassis"], [19, "rescued"], [20, "shipment"], [21, "delivered"],
    [22, "guardian"], [22, "belt"], [23, "restored"], [24, "pass"], [25, "postEntry"],
  ] as const) if (s.step > i) add(key);
  for (const i of Object.keys(cargo)) if (s.step > +i) add("load:" + i);
  rides.forEach((step, route) => { if (s.step > step) add("ride:" + route); });
}

export function eastSnapshot(run: Run, profile: string, jacket: boolean, charm: boolean,
  supplies?: { store: boolean; berry: boolean; fight: { hp: number } }): EastState {
  const s = run.expedition!;
  const e = s.east!;
  const has = (key: string) => s.earned.includes(key);
  const grown = new Set(e.grown);
  if (growthBonus(run.starter, run)) grown.add(run.starter);
  if (run.longWay?.choice === "stay") grown.delete(run.starter);
  return structuredClone({
    ...e, profile, stop: s.step, map: s.map, grown: [...grown],
    bossTrack: e.bossTrack ?? s.bossTrack,
    crumb: { id: "pup" as const, name: run.name },
    purse: { coins: s.coins, xp: s.xp, crystals: s.gems },
    gear: { jacket, magnet: has("magnet"), lining: has("chassis"), padding: has("buy3"),
      shell: !run.reeds?.pins ? "missing" : run.reeds.worn === "shell" ? "worn" : "off",
      trim: has("buy2") || has("treasure"), pass: has("pass"),
      snacks: s.rest, charms: Number(charm), forked: false,
      storedShield: !!supplies?.store, berry: !!supplies?.berry, hearts: supplies?.fight.hp },
    rewards: s.earned, receipts: s.receipts,
  } satisfies EastState);
}

export function commitEast(run: Run, state: EastState) {
  const s = run.expedition!;
  const { profile, stop, map, purse, rewards, gear, crumb, receipts, ...progress } = state;
  s.east = progress;
  if (state.bossTrack) s.bossTrack = state.bossTrack;
  s.step = stop;
  s.map = map;
  s.coins = purse.coins;
  s.gems = purse.crystals;
  s.xp = purse.xp;
  s.earned = rewards;
  s.rest = gear.snacks;
  // A wild friend's art is supplied by E. Keep a valid legacy mate for
  // old battle views while its canonical identity travels in east.active.
  if (state.active !== "swimmer") s.pet = state.active as Mate;
  if (gear.shell === "off" && run.reeds) delete run.reeds.worn;
  if (state.grown.includes(run.starter))
    run.longWay = { beat: "trainOut", ...run.longWay, choice: "grow" };
  for (const job of [9, 11]) {
    if (rewards.includes("job:" + job) && !s.side.includes(job)) {
      s.side.push(job);
      if (s.activeJob === job) delete s.activeJob;
    }
  }
}

export function validEast(e: EastProgress) {
  return !!e && e.version === 1 && Number.isSafeInteger(e.lastActionId) && e.lastActionId >= 0 &&
    Array.isArray(e.roster) && e.roster.includes(e.active) && e.roster.includes(e.waiting) &&
    e.active !== e.waiting && e.roster.includes("pup") &&
    e.roster.every(id => ["fox", "turtle", "bat", "pup", "claw", "bun", "swimmer"].includes(id)) &&
    Array.isArray(e.grown) && !!e.marks &&
    (!e.home || (Object.hasOwn(places, e.home.map) && [e.home.x, e.home.y].every(Number.isFinite))) &&
    Object.values(e.marks).every(n => Number.isSafeInteger(n) && n >= 0) &&
    ["walk", "ride", "load", "fight", "cue", "post"].includes(e.phase) &&
    (e.phase !== "cue" || !!e.cue?.id) &&
    (e.phase !== "ride" || (!!e.ride && rides[e.ride.route] !== undefined)) &&
    (e.phase !== "load" || (!!e.job?.parked && Array.isArray(e.job.pair) && !e.ride)) &&
    (e.phase !== "fight" || (!!e.fight && Array.isArray(e.fight.pair)));
}

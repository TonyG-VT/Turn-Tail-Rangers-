import { describe, expect, it } from "vitest";
import type { EastState, FightResult, LoadResult, RideResult } from "../src/east/contract";
import { dispatch, snapshot, stamp } from "../src/east/route";

const train: EastState = {
  version: 1, profile: "home", stop: 0, phase: "walk", map: "east",
  active: "fox", waiting: "pup", roster: ["fox", "pup"], grown: [],
  crumb: { id: "pup", name: "Dot" }, marks: { fox: 9, pup: 4 },
  gear: { jacket: true, shell: "worn", magnet: false, lining: false, padding: false,
    trim: false, pass: false, snacks: 0, charms: 0, forked: false },
  purse: { coins: 10, xp: 0, crystals: 0 }, rewards: [], lastActionId: 0,
};
describe("Eastbank lane boundary", () => {
  it("isolates snapshots and rejects stale or duplicate completions", () => {
    const state = snapshot(train);
    state.crumb.name = "Pip";
    expect(train.crumb.name).toBe("Dot");
    state.phase = "cue";
    state.cue = { id: "brake", scene: "east", actors: ["otto"], contacts: {}, audio: "east" };
    const cmd = { ...stamp(state), type: "finished", cueId: "brake" } as const;
    expect(dispatch(state, { ...cmd, cueId: "pass" })).toBe(state);
    expect(dispatch(state, { ...cmd, phase: "walk" })).toBe(state);
    const next = dispatch(state, cmd);
    expect(next.phase).toBe("walk");
    expect(dispatch(next, cmd)).toBe(next);
  });

  it("accepts only the active child's ride, load or fight progress", () => {
    const ride: RideResult = { route: 0, replay: false, help: true, slow: false, magnet: false,
      position: 0, fork: 0, bank: 0, gate: false, collision: false, secret: false, arrival: false };
    const job: LoadResult = { stop: 3, item: "A03", source: "story", parked: true,
      pair: ["fox", "pup"], attempt: 1, warnedCost: 0, draft: {}, help: [], outcome: "editing" };
    const fight: FightResult = { encounter: "clatter", pair: ["fox", "pup"], seed: 1,
      gear: train.gear, grown: [], marks: train.marks, hp: 10, max: 10, parts: { main: 24 },
      cost: 2, charge: false, exposed: [], cues: [], outcome: "playing" };
    const road: EastState = { ...train, stop: 4, phase: "ride", ride };
    const dock: EastState = { ...train, stop: 3, phase: "load", job };
    const yard: EastState = { ...train, stop: 15, phase: "fight", fight };
    const tick = { ...stamp(road), type: "ride", result: { ...ride, position: 5 } } as const;
    const next = dispatch(road, tick);
    expect(next.ride?.position).toBe(5);
    expect(dispatch(next, tick)).toBe(next);
    expect(dispatch(dock, tick)).toBe(dock);
    expect(dispatch(dock, { ...stamp(dock), type: "load", result: { ...job, draft: [1] } }).job?.draft).toEqual([1]);
    expect(dispatch(yard, { ...stamp(yard), type: "fight", result: { ...fight, hp: 8 } }).fight?.hp).toBe(8);
  });
});

import { rides, sample, type RouteAction } from "../src/east/route";
import { markPair, snack } from "../src/east/party";
import { arriveEast, commitEast, eastSnapshot, validEast } from "../src/east/restore";
import type { EastCommand } from "../src/east/contract";
import { createExpedition, stops, trailParty } from "../src/expedition";
import { packAction } from "../src/longway";
import type { Run } from "../src/journey";
import saves from "./fixtures/ch1DemoSaves.json";

function apply(s: EastState, action?: RouteAction | EastCommand) {
  expect(action).toBeDefined();
  const next = dispatch(s, action!);
  expect(next.lastActionId).toBe(s.lastActionId + 1);
  expect(dispatch(next, action!)).toBe(next);
  return JSON.parse(JSON.stringify(next)) as EastState;
}
function step(s: EastState, action: string) {
  return apply(s, sample(s, action));
}
function visit(s: EastState) {
  const [map, target] = stops[s.stop];
  return apply({ ...s, map }, { ...stamp(s), type: "visit", target });
}
function settle(s: EastState) {
  while (s.phase === "cue") s = step(s, "next");
  return s;
}
function drive(s: EastState) {
  if (s.phase === "walk") return visit(s);
  if (s.phase === "cue") return step(s, "next");
  if (s.ride) return apply(s, { ...stamp(s), type: "ride", result: { ...s.ride, arrival: true } });
  if (s.job) return step(step(s, "fill"), "check");
  const f = s.fight!;
  return step(s, f.signal === "clear" ? "strike" : f.signal ?? (f.charge ? "launch" : "loadCart"));
}
function to(stop: number, initial = train) {
  let s = snapshot(initial);
  while (s.stop < stop) s = drive(s);
  return settle(s);
}

it("walks every gate in order, with eight distinct uses and no repeat payment on reopen", () => {
  let s = snapshot(train);
  const seen = new Set<number>(), loads: string[] = [], tracks: number[] = [];
  while (s.stop < 26) {
    seen.add(s.stop);
    if (s.phase === "walk") {
      expect(dispatch(s, { ...stamp(s), type: "visit", target: "skip" })).toBe(s);
      if (s.stop === 9) expect(s.roster).not.toContain("claw");
      if (s.stop === 10) expect(s.rewards).toEqual(expect.arrayContaining(["copper", "wheel"]));
      if (s.stop === 15) expect(s.marks.pup).toBe(7);
      if (s.stop === 16) expect(s.marks.pup).toBe(11);
      if (s.stop === 20) expect(s.rewards).not.toContain("restored");
      if (s.stop === 23) expect(s.gear.pass).toBe(false);
      if (s.stop === 25) expect(s.gear.pass).toBe(true);
    }
    if (s.job) loads.push(s.job.item);
    if (s.ride) tracks.push(s.ride.route);
    s = drive(s);
    expect(s.roster.filter(id => id === "pup")).toHaveLength(1);
    expect(s.roster).not.toContain("bird");
    expect(new Set(s.rewards).size).toBe(s.rewards.length);
  }
  expect([...seen]).toEqual(stops.map((_, i) => i));
  expect(loads).toEqual(["A03", "A04", "B01", "C03", "C04", "C06", "D04", "D08"]);
  expect(tracks).toEqual(rides.map((_, i) => i));
  expect(s.phase).toBe("post");
  expect(s.purse).toEqual({ coins: 332, xp: 856, crystals: 0 });
  expect(s.rewards).toContain("postEntry");
  expect(s.marks).toMatchObject({ fox: 23, pup: 18 });
});

it("saves a stopped draft, holds the working pair through the fight and credits helped work once", () => {
  const yard = to(15);
  const pair = apply(yard, { ...stamp(yard), type: "pair", friend: "claw", waiting: true });
  const open = step(settle(visit(pair)), "loadCart");
  const draft = apply(open, { ...stamp(open), type: "load", result: {
    ...open.job!, draft: { digits: [3, null] }, help: ["ones"] } });
  expect(draft.job?.draft).toEqual({ digits: [3, null] });
  expect(dispatch(draft, { ...stamp(draft), type: "pair", friend: "pup", waiting: true })).toBe(draft);
  expect(dispatch(draft, { ...stamp(draft), type: "load", result: {
    ...draft.job!, pair: ["fox", "pup"], outcome: "accepted" } })).toBe(draft);
  const miss = apply(draft, { ...stamp(draft), type: "load",
    result: { ...draft.job!, outcome: "missed", submission: [3, 6] } });
  expect(miss.job).toBeUndefined();
  expect(miss.fight!.hp).toBe(10);
  expect(miss.fight!.charge).toBe(false);
  expect(dispatch(miss, sample(miss, "loadCart")!)).toBe(miss);
  const next = step(step(miss, "strike"), "loadCart");
  expect(next.job).toMatchObject({ item: "C05", attempt: 2, warnedCost: 2 });
  const won = to(16, next);
  expect(won.marks).toMatchObject({ claw: 4, pup: 7 });
  markPair(won, ["fox", "pup"], "chassis", 3);
  expect(won.marks.pup).toBe(7);
});

it("returns a replay to the landing, awards the key and treasure once and honors actual receipts", () => {
  const enter = snapshot(train);
  enter.rewards.push("buy2", "buy3");
  enter.receipts = { buy2: 23, buy3: 38 };
  enter.gear.padding = enter.gear.trim = true;
  const landing = to(18, enter);
  expect(landing.rewards).toContain("refund:buy3");
  const replay = (s: EastState) => settle(step(apply(s, { ...stamp(s), type: "replay", route: 4 }), "right"));
  const found = replay(landing);
  expect(found.stop).toBe(18);
  expect(found.map).toBe("river");
  expect(found.purse.coins - landing.purse.coins).toBe(13);
  const again = replay(found);
  expect(again.purse.coins - found.purse.coins).toBe(1);
  expect(again.purse.crystals).toBe(10);
  const vault = settle(apply({ ...again, map: "vault" }, { ...stamp(again), type: "vault" }));
  expect(vault.purse.coins - again.purse.coins).toBe(38);
  expect(dispatch(vault, { ...stamp(vault), type: "vault" })).toBe(vault);
  const boss = settle(visit(to(22, vault)));
  expect(boss.fight?.max).toBe(14);
  expect(dispatch(boss, { ...stamp(boss), type: "fight", result: { ...boss.fight!, outcome: "won" } })).toBe(boss);
});

it("keeps the wild roll through reload, with no new roster member or repeated berry", () => {
  const yard = to(16);
  const wild = apply(yard, { ...stamp(yard), type: "siding" });
  const roll = step(wild, "run");
  expect(roll.fight!.die).toBeGreaterThan(0);
  expect(sample(roll, "run")).toBeUndefined();
  for (let die = 1; die <= 6; die++) {
    const saved = snapshot(roll);
    saved.fight!.die = die;
    const result = step(saved, "roll");
    if (die < 4) {
      expect(result.fight?.signal).toBe("caught");
      expect(result.fight?.hp).toBe(saved.fight!.hp - saved.fight!.cost);
      expect(step(result, "next").fight?.signal).toBeUndefined();
    } else {
      expect(result.cue?.id).toBe("eastEscaped");
      expect(settle(result).roster).toEqual(yard.roster);
    }
  }
  const won = step(wild, "strike");
  expect(won.gear.snacks).toBe(1);
  expect(won.marks).toEqual(yard.marks);
  const again = step(apply(won, { ...stamp(won), type: "siding" }), "strike");
  expect(again.gear.snacks).toBe(1);
  expect(again.roster).toEqual(yard.roster);
  expect(snack(8, 10, 1, false)).toEqual({ healed: 2, hp: 10, stock: 0 });
  expect(snack(1, 10, 0, false).hp).toBe(4);
  expect(snack(1, 10, 0, true).hp).toBe(5);
});

it.each(["C02", "B02"] as const)("keeps %s separate from the main route", item => {
  const hall = { ...train, map: "station" };
  const end = settle(drive(apply(hall, { ...stamp(hall), type: "side", item })));
  expect(end.stop).toBe(0);
  expect(end.gear.snacks).toBe(item === "C02" ? 1 : 0);
  expect(end.purse.coins).toBe(item === "C02" ? 30 : 35);
  expect(dispatch(end, { ...stamp(end), type: "side", item })).toBe(end);
});

it.each(["fox", "turtle", "bat"] as const)("imports %s and the named pup at nine and ten without XP bond", starter => {
  for (const marks of [9, 10]) for (const shell of ["missing", "off", "worn"]) {
    const run = structuredClone(saves.B4c.run) as Run;
    run.name = "Scout";
    run.done = true;
    run.starter = starter;
    run.longWay = { beat: "trainOut", choice: "stay" };
    const s = run.expedition = createExpedition(starter);
    s.bond[starter] = 812;
    s.coins = 40;
    s.rest = 3;
    run.reeds!.pins = shell === "missing" ? undefined : "fight";
    run.reeds!.worn = shell === "worn" ? "shell" : undefined;
    run.reeds!.mark = marks === 10 ? starter : undefined;
    arriveEast(run, true);
    const first = eastSnapshot(run, "home", true, true);
    expect(first.marks[starter]).toBe(marks);
    expect(first.marks.pup).toBe(4);
    expect(first.crumb.name).toBe("Scout");
    expect(first.gear).toMatchObject({ jacket: true, shell, charms: 1, snacks: 3 });
    expect(packAction(run, true, false)).toBe(marks === 9 ? "job" : "grow");
    const result = to(4, first);
    commitEast(run, result);
    arriveEast(run, true);
    expect(validEast(s.east!)).toBe(true);
    expect(packAction(run, true, false)).toBe("grow");
    expect(result.offers ?? []).toEqual(marks === 9 ? [starter] : []);
    expect(s.coins).toBe(64);
    expect(s.east?.grown).toEqual([]);
    expect(trailParty(run, { pet: "pup", map: "river" }, false).crumb).toBeUndefined();
    expect(trailParty(run, { pet: starter, map: "river" }, false).crumb).toBeTruthy();
  }
});

it("imports legacy gates once without retroactive learning or new money", () => {
  for (let stop = 0; stop <= 26; stop++) {
    const run = structuredClone(saves.B4c.run) as Run;
    run.done = true;
    const s = run.expedition = createExpedition("turtle");
    s.step = stop;
    s.map = stops[Math.min(stop, 25)][0];
    s.coins = 93;
    arriveEast(run, true);
    const first = eastSnapshot(run, "home", true, false);
    arriveEast(run, true);
    expect(eastSnapshot(run, "home", true, false)).toEqual(first);
    expect(first.purse.coins).toBe(93);
    expect(s.book).toEqual([]);
    expect(first.gear.pass).toBe(stop >= 25);
    if (stop < 26) expect(visit(first).lastActionId).toBe(1);
    else expect(s.east?.phase).toBe("post");
  }
});

it("finishes a legacy gate load or final delivery without locking the next action", async () => {
  const { restoreGates } = await import("../src/east/restore");
  for (const stop of [8, 18, 20, 21]) {
    const run = structuredClone(saves.B4c.run) as Run;
    run.done = true;
    const s = run.expedition = createExpedition("turtle");
    s.step = stop;
    arriveEast(run, true);
    s.step++;
    s.map = stops[s.step][0];
    restoreGates(s);
    const east = eastSnapshot(run, "home", true, false);
    expect(visit(east).lastActionId).toBe(1);
    expect(east.purse).toEqual({ coins: 10, xp: 0, crystals: 0 });
  }
});

it("keeps chapter-one inventory and a switched pair without moving the pup or the starter bonus", () => {
  const run = structuredClone(saves.B4c.run) as Run;
  run.done = true;
  run.reeds!.invited = true;
  const trip = run.expedition = createExpedition("turtle");
  trip.step = 15;
  trip.map = "yard";
  arriveEast(run, true);
  const state = eastSnapshot(run, "home", true, true, { store: true, berry: true, fight: { hp: 7 } });
  const swapped = apply(state, { ...stamp(state), type: "pair", friend: "claw", waiting: false });
  const pair = apply(swapped, { ...stamp(swapped), type: "pair", friend: "swimmer", waiting: true });
  const fight = settle(visit(pair));
  expect(fight.fight).toMatchObject({
    pair: ["claw", "swimmer"], grown: ["turtle"], max: 10,
    gear: { charms: 1, storedShield: true, hearts: 7, berry: true, jacket: true },
  });
  expect(fight.crumb.id).toBe("pup");
  expect(fight.roster.filter(id => id === "pup")).toHaveLength(1);
  expect(dispatch(pair, { ...stamp(pair), type: "pair", friend: "bird", waiting: true })).toBe(pair);
});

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

import { rides, type RouteAction } from "../src/east/route";
import { markPair, snack } from "../src/east/party";
import { arriveEast, commitEast, eastSnapshot, validEast } from "../src/east/restore";
import { checkLoad, editLoad, loadItem } from "../src/east/loads";
import { finished } from "../src/east/stage";
import { resolveTurn, rollRun, type MineFight } from "../src/mining";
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
function finishCue(s: EastState) {
  return apply(s, finished(stamp(s), s.cue!.id));
}
function solveJob(s: EastState) {
  let job = s.job!;
  const item = loadItem(job.item);
  if (item.form === "open") {
    job = editLoad(job, "open:0");
    job = editLoad(job, "pour");
  }
  item.answer.forEach((v, idx) => {
    job = editLoad(job, "field:" + idx);
    for (const ch of String(v)) job = editLoad(job, "digit:" + ch);
  });
  const checked = checkLoad(job, 2500);
  expect(checked.outcome).toBe("accepted");
  return apply(s, { ...stamp(s), type: "load", result: checked });
}
function fightTurn(s: EastState) {
  const f = s.fight! as MineFight;
  if (f.outcome === "lost") return apply(s, { ...stamp(s), type: "retry" });
  if (f.signal === "reverse") return apply(s, { ...stamp(s), type: "fight", result: resolveTurn(f, { move: "reverse" }) });
  if (f.signal === "guard" || f.signal === "rush")
    return apply(s, { ...stamp(s), type: "fight", result: resolveTurn(f, { move: "guard" }) });
  if (!f.charge && !f.detail.launched && !f.detail.recovering && f.encounter !== "wild")
    return apply(s, { ...stamp(s), type: "loadCart" });
  const ally = f.detail.active;
  if (f.encounter === "clatter") {
    if (f.parts.plate) {
      if (f.pair.includes("claw") && ally !== "claw")
        return apply(s, { ...stamp(s), type: "fight", result: resolveTurn(f, { move: "switch" }) });
      if (ally === "claw") {
        return apply(s, { ...stamp(s), type: "fight", result: resolveTurn(f, {
          move: f.charge ? "cart" : "strike", target: "main",
          friend: "claw", friendMove: "pinch", friendTarget: "plate",
        }) });
      }
      return apply(s, { ...stamp(s), type: "fight", result: resolveTurn(f, {
        move: "lift", target: "plate", friend: ally, friendMove: "basic", friendTarget: "main",
      }) });
    }
    return apply(s, { ...stamp(s), type: "fight", result: resolveTurn(f, {
      move: f.charge ? "cart" : "strike", target: "main",
      friend: ally, friendMove: "basic", friendTarget: "main",
    }) });
  }
  if (f.encounter === "foreman") {
    const target = f.parts.left ? "left" : f.parts.right ? "right" : "main";
    return apply(s, { ...stamp(s), type: "fight", result: resolveTurn(f, {
      move: f.charge ? "cart" : "strike", target: f.charge ? target : (f.exposed.includes("main") ? "main" : target),
      friend: ally, friendMove: "basic", friendTarget: "main",
    }) });
  }
  return apply(s, { ...stamp(s), type: "fight", result: resolveTurn(f, {
    move: "strike", target: "main", friend: ally, friendMove: "basic", friendTarget: "main",
  }) });
}
function visit(s: EastState) {
  const [map, target] = stops[s.stop];
  return apply({ ...s, map }, { ...stamp(s), type: "visit", target });
}
function settle(s: EastState) {
  while (s.phase === "cue") s = finishCue(s);
  return s;
}
function drive(s: EastState) {
  if (s.phase === "walk") return visit(s);
  if (s.phase === "cue") return finishCue(s);
  if (s.ride) return apply(s, { ...stamp(s), type: "ride", result: { ...s.ride, arrival: true } });
  if (s.job) return solveJob(s);
  return fightTurn(s);
}
function to(stop: number, initial = train) {
  let s = snapshot(initial);
  let steps = 0;
  while (s.stop < stop && ++steps < 600) s = drive(s);
  expect(s.stop).toBe(stop);
  return settle(s);
}

it("walks every gate in order, with eight distinct uses and no repeat payment on reopen", () => {
  let s = snapshot(train);
  const seen = new Set<number>(), loads: string[] = [], tracks: number[] = [], cues: string[] = [];
  let steps = 0;
  while (s.stop < 26 && ++steps < 800) {
    seen.add(s.stop);
    if (s.phase === "cue" && s.cue) cues.push(s.cue.id);
    if (s.phase === "walk") {
      expect(dispatch(s, { ...stamp(s), type: "visit", target: "skip" })).toBe(s);
      if (s.stop === 9) expect(s.roster).not.toContain("claw");
      if (s.stop === 10) expect(s.rewards).toEqual(expect.arrayContaining(["copper", "wheel"]));
      if (s.stop === 15) {
        expect(s.marks.pup).toBe(7);
        s = apply(s, { ...stamp(s), type: "pair", friend: "claw", waiting: true });
      }
      if (s.stop === 16) {
        expect(s.marks.claw).toBe(4);
        s = apply(s, { ...stamp(s), type: "pair", friend: "pup", waiting: true });
      }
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
  expect(loads).toEqual(["A03", "A04", "B01", "C03", "C06", "C04", "D04", "D08"]);
  expect(tracks).toEqual(rides.map((_, i) => i));
  expect(cues).toContain("row39.0");
  expect(cues).toContain("row49.5b");
  expect(s.phase).toBe("post");
  expect(s.purse).toEqual({ coins: 332, xp: 856, crystals: 0 });
  expect(s.rewards).toContain("postEntry");
  expect(s.marks).toMatchObject({ fox: 23, pup: 14, claw: 4 });
});

it("saves a stopped draft, holds the working pair through the fight and credits helped work once", () => {
  const yard = to(15);
  const pair = apply(yard, { ...stamp(yard), type: "pair", friend: "claw", waiting: true });
  const open = apply(settle(visit(pair)), { ...stamp(settle(visit(pair))), type: "loadCart" });
  const edited = editLoad(open.job!, "digit:3");
  const draft = apply(open, { ...stamp(open), type: "load", result: edited });
  expect(dispatch(draft, { ...stamp(draft), type: "pair", friend: "pup", waiting: true })).toBe(draft);
  expect(dispatch(draft, { ...stamp(draft), type: "load", result: {
    ...draft.job!, pair: ["fox", "pup"], outcome: "accepted" } })).toBe(draft);
  // Submit wrong combat load (36 instead of 34) -> closes board, Clatter hits (absorbed by Shell).
  let wrong = editLoad(draft.job!, "field:1");
  wrong = editLoad(wrong, "digit:6");
  const missedLoad = checkLoad(wrong, 3000);
  expect(missedLoad.outcome).toBe("missed");
  const miss = apply(draft, { ...stamp(draft), type: "load", result: missedLoad });
  expect(miss.job).toBeUndefined();
  expect(miss.fight!.hp).toBe(10); // Shell saved the 2-heart hit!
  expect(miss.fight!.charge).toBe(false);
  expect((miss.fight as MineFight).detail.recovering).toBe(true);
  // Load is blocked for one ordinary turn after a miss.
  expect(dispatch(miss, { ...stamp(miss), type: "loadCart" })).toBe(miss);
  // Play one ordinary turn (no load), then reopen Load with next fresh item C05!
  const afterOrdinary = apply(miss, { ...stamp(miss), type: "fight", result: resolveTurn(miss.fight!, {
    move: "strike", target: "main", friend: "fox", friendMove: "basic", friendTarget: "main",
  }) });
  const next = apply(afterOrdinary, { ...stamp(afterOrdinary), type: "loadCart" });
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
  const replay = (s: EastState) => {
    const started = apply(s, { ...stamp(s), type: "replay", route: 4 });
    return settle(apply(started, { ...stamp(started), type: "ride", result: {
      ...started.ride!, arrival: true, secret: true, bank: 5,
    } }));
  };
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

it("keeps the wild roll through reload, supports peaceful care, and pays no repeated berry", () => {
  const yard = to(16);
  const wild = apply(yard, { ...stamp(yard), type: "siding" });
  const rolledFight = rollRun(wild.fight!);
  expect(rolledFight.die).toBeGreaterThanOrEqual(1);
  expect(rolledFight.die).toBeLessThanOrEqual(6);
  if (rolledFight.outcome === "escaped") {
    const esc = apply(wild, { ...stamp(wild), type: "fight", result: rolledFight });
    expect(esc.cue?.id).toBe("row62.4");
    expect(settle(esc).roster).toEqual(yard.roster);
  } else {
    const caught = apply(wild, { ...stamp(wild), type: "fight", result: rolledFight });
    expect(caught.fight!.die).toBe(rolledFight.die);
    const cont = apply(caught, { ...stamp(caught), type: "fight", result: resolveTurn(caught.fight!, { move: "continue" }) });
    expect(cont.fight!.die).toBeUndefined();
  }
  // Peaceful care ("Help it") opens A01 and repairs the rail with one-time snack, no invite.
  const careOpen = apply(wild, { ...stamp(wild), type: "care" });
  expect(careOpen.job?.item).toBe("A01");
  expect(careOpen.job?.source).toBe("wild");
  const repaired = solveJob(careOpen);
  expect(repaired.phase).toBe("walk");
  expect(repaired.gear.snacks).toBe(1);
  expect(repaired.marks).toEqual(yard.marks);
  expect(repaired.roster).toEqual(yard.roster);
  // Crawler appears once: cannot re-enter after repair!
  expect(dispatch(repaired, { ...stamp(repaired), type: "siding" })).toBe(repaired);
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

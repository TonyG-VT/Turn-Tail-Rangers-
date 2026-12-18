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

import { describe, expect, it } from "vitest";
import { goodSide, railStep, routes, secretSide } from "../src/rail";
import type { RideControl } from "../src/east/contract";
import {
  advanceRide,
  restoreRide,
  rideInput,
  startRide,
  type Ride,
} from "../src/east/ride";

const paths = ["LRL", "RLLR", "LRRLL", "RLRRL", "LRLRRL", "RLLRLR"];
const start = (route: number, help = true, slow = false, replay = false) =>
  startRide({ route, help, slow, replay, magnet: route >= 2 });
const press = (
  ride: Ride,
  control: RideControl["control"],
  pointer?: number,
  down = true,
) => rideInput(ride, { control, down, pointer });
const save = (ride: Ride): Ride => JSON.parse(JSON.stringify(ride));
function to(ride: Ride, position: number) {
  const speed = routes[ride.route].speed * (ride.slow ? 0.65 : 1);
  return advanceRide(
    ride,
    Math.ceil(((position - ride.position) * 60) / speed),
  );
}

describe("Eastbank at 60 Hz", () => {
  it.each(paths.map((path, id) => [id, path] as const))(
    "ride %i follows %s with help or by hand, at both speeds",
    (id, path) => {
      expect(routes[id].sections).toBe(path);
      expect(routes[id].speed).toBe([160, 205, 223, 248, 260, 280][id]);
      for (const help of [true, false])
        for (const slow of [true, false]) {
          let ride = start(id, help, slow);
          for (const [index, side] of [...path].entries()) {
            if (!help) ride = press(ride, side === "L" ? "left" : "right");
            const locked = to(ride, 800);
            const saved = save(locked);
            const direct = saved.detail.rail;
            expect(direct.dir).toBe(goodSide(direct));
            expect(direct.locked).toBe(true);
            // Drive a saved section through the shared stepper independently.
            let ticks = 0;
            while (
              direct.section === index &&
              !direct.mistakes &&
              ticks < 600
            ) {
              railStep(direct, 1 / 60, false, false, ride.magnet);
              ticks++;
            }
            ride = advanceRide(restoreRide(save(locked)), ticks);
            expect(ride.detail.rail).toEqual(direct);
            expect(ride.bank).toBe(
              (index + 1) * 4 + (id === 1 && index >= 1 ? 5 : 0),
            );
            expect(ride.fork).toBe(index + 1);
          }
          expect(ride.arrival).toBe(true);
          expect(ride.secret).toBe(id === 1);
          expect(advanceRide(ride, 120)).toEqual(ride);
          expect(press(ride, "left")).toEqual(ride);
        }
    },
  );

  it("keeps the last choice before lock, buffers strictly past 1060 and honors manual turns over help", () => {
    const initial = start(0);
    const before = press(press(to(initial, 744), "left"), "right");
    expect(initial.position).toBe(0);
    expect(before.detail.rail.locked).toBe(false);
    const locked = press(to(before, 751), "left");
    expect(locked.detail.rail.dir).toBe(1);
    locked.detail.rail.pos = 1060;
    expect(press(locked, "left").detail.rail.turn).toBe(0);
    const pending = press(advanceRide(locked, 1), "left");
    expect(pending.detail.rail.turn).toBe(-1);
    const next = to(restoreRide(save(pending)), 1400);
    expect(next.bank).toBe(0);
    expect(next.detail.rail.dir).toBe(-1);
    expect(next.detail.rail.turn).toBe(0);
    expect(to(start(0, false), 800).detail.rail.dir).toBe(1);
  });

  it("holds at the gate for 84 ticks, then retries only that fork with the bank intact", () => {
    const first = to(start(2), 1400);
    const wrong = press(first, "left");
    const warned = to(wrong, 450);
    expect(warned.detail.cues).toEqual(["row60.1"]);
    const pending = to(warned, 1180);
    expect(pending.detail.rail.gems).toBe(5);
    const hit = to(pending, 1220);
    expect(hit).toMatchObject({
      position: 1220,
      bank: 4,
      fork: 1,
      collision: true,
      gate: false,
      detail: {
        cues: ["row60.2"],
        rail: { gems: 4, retryTicks: 84, mistakes: 1 },
      },
    });
    expect(press(hit, "glove").gate).toBe(false);
    const held = advanceRide(restoreRide(save(hit)), 83);
    expect(held.position).toBe(1220);
    expect(held.detail.cues).toEqual([]);
    const retry = advanceRide(held, 1);
    expect(retry).toMatchObject({
      position: 0,
      bank: 4,
      fork: 1,
      collision: false,
    });
    expect(to(retry, 1400).bank).toBe(8);
    expect(advanceRide(hit, 84)).toEqual(retry);
  });

  it("lifts only real gates, counts the Magnet's fourth pickup and closes at the next switch", () => {
    expect(press(start(0), "glove").gate).toBe(false);
    for (const magnet of [true, false]) {
      const turn = press({ ...start(5), magnet }, "left");
      const gate = press(to(turn, 990), "glove");
      expect(gate.gate).toBe(true);
      expect(to(gate, 1400)).toMatchObject({
        fork: 1,
        gate: false,
        bank: magnet ? 1 : 0,
      });
    }
  });

  it("separates the left shortcut from the right vault key and can replay after missing either", () => {
    const cavern = to(start(1), 1400);
    expect(secretSide(cavern.detail.rail)).toBe(-1);
    const shortcut = to(cavern, 1101);
    expect(shortcut.detail.cues).toEqual(["row61.1"]);
    expect(to(shortcut, 1400)).toMatchObject({
      route: 1,
      bank: 13,
      secret: true,
    });
    expect(advanceRide(press(cavern, "right"), 1800)).toMatchObject({
      arrival: true,
      bank: 12,
      secret: false,
    });

    const missed = advanceRide(start(4), 2200);
    expect(missed).toMatchObject({ arrival: true, secret: false, bank: 24 });
    const third = to(to(start(4, true, false, true), 1400), 1400);
    expect(secretSide(third.detail.rail)).toBe(1);
    expect(press(third, "glove").gate).toBe(false);
    const right = press(third, "right");
    const key = to(right, 1100);
    expect(key.detail.rail.bonus).toBe(true);
    expect(key.bank).toBe(8);
    const rejoined = to(restoreRide(save(key)), 1400);
    expect(rejoined).toMatchObject({ fork: 3, secret: true, bank: 14 });
    const replay = advanceRide(rejoined, 1000);
    expect(replay).toMatchObject({
      route: 4,
      replay: true,
      arrival: true,
      secret: true,
      bank: 26,
    });
    expect(missed.secret).toBe(false);
  });

  it("keeps one thumb per hold and lets Brake win, including with Slow on", () => {
    const brake = press(start(4, true, true), "brake", 0);
    const tap = press(press(brake, "left", 2), "left", 2, false);
    const both = press(press(tap, "brake", 7), "boost", 3);
    const held = press(both, "brake", 7, false);
    expect(held.detail.holds).toEqual({ brake: 0, boost: 3 });
    expect(advanceRide(held, 60).position).toBeCloseTo(260 * 0.42 * 0.65);
    const fast = press(held, "brake", 0, false);
    expect(advanceRide(fast, 60).position).toBeCloseTo(260 * 1.33 * 0.65);
    expect(press(fast, "boost", 3, false).detail.holds).toEqual({});
  });

  it("clears on rotation, blur, pause and restore without losing the chosen branch", () => {
    const rolling = advanceRide(press(press(start(2), "boost"), "right"), 80);
    const paused = press(rolling, "pause");
    for (const cleared of [
      press(rolling, "clear"),
      paused,
      restoreRide(save(rolling)),
    ]) {
      expect(cleared.detail.holds).toEqual({});
      expect(cleared.detail.rail.dir).toBe(1);
      expect(cleared.position).toBe(rolling.position);
    }
    expect(advanceRide(press(press(paused, "left"), "boost"), 300)).toEqual(
      paused,
    );
    const manual = press(paused, "help");
    expect(manual.detail.cues).toEqual(["row59.1", "row59.3"]);
    const assisted = press(manual, "help");
    expect(assisted.detail.cues).toEqual(["row59.1", "row59.2"]);
    const slow = press(assisted, "slow");
    expect(slow.detail.cues).toEqual(["row59.4"]);
    expect(advanceRide(press(slow, "resume"), 60).position).toBeCloseTo(
      rolling.position + 223 * 0.65,
    );
    expect(rolling.detail.holds).toEqual({ boost: -1 });
  });
});

describe("Eastbank boundaries", () => {
  it("takes the last choice before 750, even across a boosted frame", () => {
    const ride = start(0);
    ride.detail.rail.pos = 749;
    const locked = advanceRide(press(press(ride, "right"), "boost"), 1);
    expect(locked.detail.rail).toMatchObject({ locked: true, dir: 1 });
    expect(press(locked, "left").detail.rail.dir).toBe(1);
    expect(ride.detail.rail).toMatchObject({ locked: false, dir: 0, pos: 749 });
  });

  it("does not repeat a cue or a pickup on resume, even midway through the lantern branch", () => {
    const cavern = to(start(1), 1400);
    const lit = to(cavern, 1100);
    expect(lit.detail.rail).toMatchObject({ gems: 12, bank: 4, bonus: true });
    const resume = press(restoreRide(save(press(lit, "pause"))), "resume");
    expect(resume.detail.cues).toEqual([]);
    expect(advanceRide(resume, 100)).toEqual(advanceRide(lit, 100));
    expect(advanceRide(resume, 100).bank).toBe(13);
  });

  it("keeps a key and previous bank through a later collision and a paused retry", () => {
    const express = to(to(start(4), 1400), 1400);
    const key = to(press(express, "right"), 1400);
    const hit = to(press(key, "left"), 1220);
    const paused = press(advanceRide(hit, 25), "pause");
    const frozen = advanceRide(restoreRide(save(paused)), 1000);
    expect(frozen).toEqual(paused);
    const retry = advanceRide(press(frozen, "resume"), 59);
    expect(retry).toMatchObject({
      fork: 3,
      position: 0,
      bank: 14,
      secret: true,
      collision: false,
    });
    expect(advanceRide(retry, 1000)).toMatchObject({
      arrival: true,
      bank: 26,
      secret: true,
    });
  });

  it("only gates the bare branches of rides 2–5, and accepts a last-moment lift", () => {
    for (const id of [2, 3, 4, 5]) {
      const ride = start(id);
      const wrong = press(
        ride,
        goodSide(ride.detail.rail) === 1 ? "left" : "right",
      );
      const near = to(wrong, 1215);
      expect(advanceRide(near, 3).collision).toBe(true);
      const lifted = press(near, "glove");
      expect(advanceRide(restoreRide(save(lifted)), 3)).toMatchObject({
        collision: false,
        gate: true,
      });
      expect(advanceRide(lifted, 60)).toMatchObject({
        bank: 1,
        gate: false,
        fork: 1,
      });
    }
  });

  it("clears held inputs on arrival and rejects invalid clock and route inputs", () => {
    expect(advanceRide(press(start(5), "boost"), 1600)).toMatchObject({
      arrival: true,
      bank: 24,
      detail: { holds: {} },
    });
    expect(() => start(6)).toThrow(RangeError);
    expect(() => advanceRide(start(0), 1.5)).toThrow(RangeError);
    expect(() => advanceRide(start(0), -1)).toThrow(RangeError);
  });
});

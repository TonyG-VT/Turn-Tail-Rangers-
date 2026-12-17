import { expect, it, vi } from "vitest";
import { aimBrack, aimCreek, moveDamage, resolve, start, startCreek, switchBrack } from "../src/battle";
import { createExpedition } from "../src/expedition";
import { growthBonus, type Growth } from "../src/growth";
import * as guardian from "../src/guardian";
import type { Run } from "../src/journey";
import type { Starter } from "../src/longway";
import { clash, turn } from "../src/mining";
import { Range } from "../src/range";
import { atCreek, enterReeds, type Reeds } from "../src/reeds";
import { reedsScene } from "../src/reedsScene";
import { spar, startDuel } from "../src/rival";
import type { Trail } from "../src/trail";
import { battleUI } from "../src/trailUI";

vi.mock("../src/sound", () => ({
  image: (key: string) => key,
  preferences: { motion: true },
  sound: { fx() {} },
}));

const grown = (starter: Starter): Growth => ({
  starter,
  longWay: { beat: "trainOut", choice: "grow" },
});

it.each(["fox", "bat", "turtle"] as const)(
  "adds one damage to %s's basic and special moves in each post-train fight",
  (pet) => {
    const run = grown(pet);
    // Split the pair so the swimmer has room to take a grown Flame Leap.
    const creek = aimCreek(aimCreek(startCreek(pet), "leaf"), "swimmer", true);
    for (const move of ["bite", "flame"] as const) {
      const little = resolve(creek, "strike", move);
      const big = resolve(creek, "strike", move, run);
      expect(big.bite).toBe(little.bite + 1);
      expect(big.hit).toBe(little.hit);
      expect(big.hurt).toBe(little.hurt);
    }

    const pip = startDuel(pet);
    expect(spar(pip, "rest", true, run).hp).toBe(
      spar(pip, "rest", true).hp - 1,
    );
    expect(spar(pip, "rest", false, run)).toEqual(spar(pip, "rest", false));

    for (const enemy of ["clatter", "foreman"] as const) {
      const b = clash(enemy, pet, false);
      for (const special of [false, true]) {
        const little = turn(b, "hit", special);
        const big = turn(b, "hit", special, run);
        expect(big.main).toBe(little.main - 1);
        expect(big.shield).toBe(little.shield);
        expect(big.hp).toBe(little.hp);
      }
      const cards = battleUI(b, [pet, "pup"], "Crumb", run);
      expect(cards.match(/\+1 damage/g)).toHaveLength(2);
      expect(cards).toContain("longway/" + pet);
    }

    for (const move of ["assist", "special"]) {
      const little = guardian.start(0, pet, 1, 0);
      const big = structuredClone(little);
      guardian.act(little, "hit");
      guardian.act(big, "hit", run);
      const cards = guardian.display(big, "a", [pet], run);
      expect(cards).toContain("4 damage");
      expect(cards).toContain("+1 damage");
      guardian.act(little, move);
      guardian.act(big, move, run);
      expect(big.dealt).toBe(little.dealt + 1);
      expect(big.hurt).toBe(little.hurt);
    }
  },
);

it("keeps a return trip to the creek consistent from card to preview to paid hit", () => {
  const run = { ...grown("turtle"), skin: 0, done: true } as Run;
  let r: Reeds = { ...enterReeds(1), phase: "pool" };
  for (const id of ["rematch", "swimmer", "strike", "shove"])
    r = atCreek(r, id, "turtle", { growth: run });
  const cards = reedsScene(run, r, "");
  expect(cards).toContain("Tips the leaf, and they lose 2 ♥");
  expect(cards).toContain("They lose 4 ♥");
  const paid = atCreek(r, "go", "turtle", { growth: run });
  expect(paid.reply?.bite).toBe(2);
  expect(paid.fight?.enemy).toBe(1);
  expect(reedsScene(run, paid, "")).toContain("Stoneback tipped the leaf!");
});

it("keeps old saves and little friends unchanged, and never buffs the wrong partner", () => {
  expect(growthBonus("bat", { starter: "bat" })).toBe(0);
  expect(
    growthBonus("bat", {
      starter: "bat",
      longWay: { beat: "bank", choice: "stay" },
    }),
  ).toBe(0);
  expect(growthBonus("bat", grown("fox"))).toBe(0);
  const b = clash("clatter", "pup", false);
  expect(turn(b, "hit", true, grown("fox"))).toEqual(turn(b, "hit", true));
  expect(battleUI(b, ["pup", "fox"], "Crumb", grown("fox"))).not.toContain(
    "+1 damage",
  );
});

it("carries growth to the later Friends page once and honors an older evolution there", () => {
  const s = createExpedition("fox");
  const r = { ...grown("fox"), expedition: s };
  const field = new Range({
    r,
    s,
    members: ["fox", "pup"],
    keys: new Set(),
    enter() {},
  } as unknown as Trail);
  field.draw = vi.fn();
  field.enter();
  field.enter("restore");
  expect(s.campaign?.evolved).toEqual(["fox"]);
  expect(growthBonus("fox", r)).toBe(1);
  expect(growthBonus("fox", { starter: "fox", expedition: s })).toBe(1);
  s.view = "";
  const replay = { starter: "fox", expedition: s, done: false } as const;
  expect(growthBonus("fox", replay)).toBe(0);
  expect(
    growthBonus("fox", {
      ...replay,
      done: true,
      longWay: { beat: "trainOut", choice: "stay" },
    }),
  ).toBe(0);
  expect(growthBonus("fox", { ...replay, done: true })).toBe(1);
});

it.each(["fox", "bat", "turtle"] as const)(
  "keeps Brack protected and previews the grown %s hit after switching",
  (starter) => {
    const run = grown(starter);
    const fight = switchBrack(start(true, 0, "pup", true), starter);
    const body = aimBrack(fight, "boss");
    const bounce = resolve(body, "strike", "bite", run);
    expect(bounce.next.enemy).toBe(fight.enemy);
    expect(bounce.next.bell).toBe(fight.bell);
    const bell = aimBrack(bounce.next, "bell");
    const preview = moveDamage(bell, "strike", "bite", run);
    const pair = resolve(bell, "strike", "bite", run);
    expect(preview.bite).toBe(pair.bite);
    expect(preview.strike).toBe(pair.hit);
    expect(pair.next.enemy).toBe(fight.enemy);
    expect(preview.bite).toBe(2);
    const second = resolve(pair.next, "strike", "bite", run);
    const third = resolve(second.next, "strike", "bite", run);
    expect([fight.bell, pair.next.bell, second.next.bell, third.next.bell])
      .toEqual([9, 5, 1, 0]);
    expect(third.next.enemy).toBe(fight.enemy);
    expect(third.next.outcome).toBeUndefined();
    // No excess damage passes through even on a partial bell from an older save.
    const last = resolve({ ...bell, bell: 1 }, "strike", "bite", run);
    expect(last.next.bell).toBe(0);
    expect(last.next.enemy).toBe(fight.enemy);
  },
);

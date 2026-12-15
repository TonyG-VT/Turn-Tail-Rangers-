import { vi, it } from "vitest";
import assert from "node:assert/strict";
vi.mock("../src/sound", () => ({
  image: (id: string) => id + ".webp",
  preferences: { motion: true },
  sound: { fx() {} },
}));
import { start, act, display, type Fight } from "../src/guardian";
import { crew, valley } from "../src/valley";

const allies = Object.keys(crew);
const ids = valley.map((_, i) => i);
const danger = (f: Fight) =>
  display(f, "a", allies).includes('data-danger="yes"');
function ready(f: Fight, terrain: string) {
  assert.equal(act(f, terrain), "power");
  const turn = f.round;
  act(f, "charged");
  assert.ok(f.charge);
  assert.equal(f.terrain, terrain);
  assert.equal(f.round, turn);
}
function play(f: Fight, special = false) {
  for (let i = 0; i < 14 && !f.lost && !f.won; i++) {
    if (danger(f)) act(f, "guard");
    else {
      act(f, "hit");
      act(f, special && !f.used.includes(f.pet) ? "special" : "assist");
    }
  }
}
it("wins each chapter using either transformation and guarding the telegraphed charge with any companion", () => {
  assert.equal(ids.length, 18);
  for (const i of ids)
    for (const pet of allies)
      for (const terrain of ["spring", "mirror"])
        for (const special of [true, false]) {
          const f = start(i, pet, 1, 0);
          ready(f, terrain);
          play(f, special);
          assert.ok(f.won, JSON.stringify(f));
          assert.ok(f.hp > 0);
          assert.equal(f.enemy, 0);
          assert.equal(act(f, "win"), "win");
          assert.ok(display(f, "a", allies).includes('data-x="g:win"'));
        }
});
it("handles a miss and a successful recovery, consumes no additional round on recharge or duplicate events", () => {
  for (const i of ids) {
    const f = start(i, "fox", 2, 2);
    assert.equal(act(f, "mirror"), "power");
    act(f, "miss");
    assert.equal(f.round, 1);
    assert.ok(f.hp < f.max);
    assert.equal(f.stage, "power");
    assert.equal(f.pending, "mirror");
    const copy = JSON.parse(JSON.stringify(f)) as Fight;
    act(copy, "charged");
    assert.equal(copy.terrain, "mirror");
    assert.equal(copy.round, 1);
    const state = JSON.stringify(copy);
    act(copy, "charged");
    act(copy, "miss");
    assert.equal(JSON.stringify(copy), state);
  }
});
it("makes defeat possible, preserves earlier charges, and allows a different path after a loss", () => {
  for (const i of ids) {
    const f = start(i, "fox", 1, 0);
    act(f, "spring");
    while (!f.lost && f.round < 15) act(f, "miss");
    assert.ok(f.lost);
    assert.equal(f.hp, 0);
    assert.ok(!f.charge);
    assert.equal(act(f, "retry"), "retry");
    const tryAgain = start(i, "fox", 1, 2);
    ready(tryAgain, "mirror");
    play(tryAgain);
    assert.ok(tryAgain.won);
  }
  const f = start(17, "pup", 1, 0);
  ready(f, "mirror");
  for (let i = 0; i < 14 && !f.won && !f.lost; i++) {
    act(f, "hit");
    act(f, "assist");
  }
  assert.ok(f.lost && f.charge);
  const retry = start(f.index, "fox", 1, 2, f.charge);
  assert.equal(act(retry, "spring"), "play");
  assert.equal(retry.terrain, "spring");
  play(retry);
  assert.ok(retry.won);
});
it("reflects exactly once on a charge and resolves a guard before any pet action", () => {
  const f = start(9, "fox", 1, 0);
  ready(f, "mirror");
  assert.ok(danger(f));
  const before = f.enemy;
  act(f, "guard");
  assert.equal(f.round, 1);
  assert.equal(f.enemy, before - 7);
  assert.equal(f.hp, f.max);
  assert.equal(f.ready, false);
  assert.equal(f.stage, "choose");
  assert.deepEqual(f.used, []);
  act(f, "guard");
  act(f, "guard");
  act(f, "guard");
  assert.ok(danger(f));
  const second = f.enemy;
  act(f, "guard");
  assert.equal(f.enemy, second);
  assert.equal(f.hp, f.max);
});
it("keeps special moves and food single use and requires terrain to finish", () => {
  const f = start(0, "fox", 1, 0);
  act(f, "hit");
  act(f, "special");
  assert.equal(f.dealt, 6);
  assert.equal(f.round, 1);
  assert.equal(f.hurt, 2);
  act(f, "guard");
  act(f, "snack");
  assert.equal(f.healed, 2);
  assert.equal(f.snack, false);
  act(f, "hit");
  act(f, "special");
  assert.equal(f.stage, "partner");
  act(f, "back");
  act(f, "swap");
  act(f, "pick-turtle");
  assert.equal(f.pet, "turtle");
  act(f, "hit");
  act(f, "special");
  assert.ok(f.shield > 0);
  play(f);
  assert.ok(!f.won);
  assert.equal(f.enemy, 1);
});

it("allows a separate bell target only in later chapters, with a cancel and an immediate interruption on break", () => {
  for (const i of ids) {
    const f = start(i, "fox", 1, 0);
    const target = display(f, "a", allies).includes('data-x="g:bell"');
    assert.equal(target, i >= 5);
    if (!target) continue;
    ready(f, "spring");
    const before = f.enemy;
    act(f, "bell");
    assert.ok(f.aiming);
    assert.equal(f.stage, "partner");
    act(f, "back");
    assert.equal(f.round, 0);
    assert.ok(!f.aiming);
    act(f, "bell");
    act(f, "assist");
    assert.equal(f.round, 1);
    assert.equal(f.bell, 0);
    assert.equal(f.armor, 0);
    assert.equal(f.hp, f.max);
    assert.equal(f.enemy, before);
    assert.ok(!display(f, "a", allies).includes('data-x="g:bell"'));
    act(f, "bell");
    assert.equal(f.stage, "choose");
    play(f);
    assert.ok(f.won);
  }
});
it("only cancels the enemy hit on the final blow to the bell and changes later attacks", () => {
  const f = start(17, "f18", 1, 0);
  act(f, "bell");
  act(f, "assist");
  assert.equal(f.bell, 3);
  assert.equal(f.hurt, 1);
  assert.ok(danger(f));
  act(f, "bell");
  act(f, "assist");
  assert.equal(f.bell, 0);
  assert.equal(f.hurt, 0);
  assert.equal(f.armor, 0);
  assert.ok(display(f, "a", allies).includes("Light tap"));
  for (let k = 0; !danger(f) && k < 8; k++) act(f, "guard");
  assert.ok(danger(f));
  assert.ok(display(f, "a", allies).includes("2 damage"));
  act(f, "hit");
  act(f, "assist");
  assert.equal(f.hurt, 2);
});
it("shows useful companion choices and grants elemental damage once on the matching special", () => {
  const f = start(8, "pup", 1, 0);
  assert.ok(display(f, "a", allies).includes("Weak to Fire"));
  act(f, "swap");
  assert.ok(display(f, "a", allies).includes("Fire +2"));
  act(f, "pick-fox");
  act(f, "hit");
  assert.ok(display(f, "a", allies).includes("Flame leap +2"));
  act(f, "special");
  assert.equal(f.dealt, 8);
  assert.ok(f.boosted);
  act(f, "hit");
  assert.ok(!display(f, "a", allies).includes("Flame leap +2"));
  act(f, "special");
  assert.equal(f.round, 1);
  act(f, "assist");
  assert.ok(!f.boosted);
  assert.equal(f.dealt, 1);
});

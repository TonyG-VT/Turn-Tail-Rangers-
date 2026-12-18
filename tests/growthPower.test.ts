import { expect, it, vi } from "vitest";
import { aimBrack, aimCreek, moveDamage, resolve, start, startCreek, switchBrack } from "../src/battle";
import { layout } from "../src/creek";
import { creek } from "../src/outing";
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
import { Trail } from "../src/trail";
import { answer, submitWork } from "../src/academy";
import { rescueMarks } from "../src/rescue";
import lines from "../src/lines.json";
import { battleUI } from "../src/trailUI";

vi.mock("../src/sound", () => ({
  image: (key: string) => key,
  preferences: { motion: true },
  sound: { fx() {} },
}));
vi.mock("phaser", () => ({
  default: {
    Game: class {}, Scene: class {}, Scale: {},
    Math: { Clamp: (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n)) },
  },
}));
vi.mock("../src/openingStage", () => ({ cels: [] }));

const grown = (starter: Starter): Growth => ({
  starter,
  longWay: { beat: "trainOut", choice: "grow" },
});

it("switches Millbrook's field sprite and HUD together when Pebble grows", async () => {
  vi.stubGlobal("location", { search: "" });
  vi.stubGlobal("innerWidth", 1280);
  vi.stubGlobal("innerHeight", 800);
  vi.stubGlobal("document", {
    createElementNS: () => ({ setAttribute() {}, appendChild() {}, outerHTML: "<svg/>" }),
  });
  try {
    const { Millbrook } = await import("../src/main");
    const { Interface } = await import("../src/interface");
    const sprite = {
      texture: { key: "turtle" }, height: 66, getData: () => 66,
      setTexture(key: string) { this.texture.key = key; },
      setVisible: vi.fn().mockReturnThis(), setPosition: vi.fn().mockReturnThis(),
      setFlipX: vi.fn().mockReturnThis(), setScale: vi.fn().mockReturnThis(),
      setDepth: vi.fn().mockReturnThis(),
    };
    const fox = { body: sprite, shade: { ...sprite } };
    const j = { active: "turtle", run: { starter: "turtle", done: true, skin: 0 } };
    const g = Object.assign(Object.create(Millbrook.prototype), {
      j, fox, area: "lodge", mode: "roam", fight: start(),
    });
    const ui = Object.assign(Object.create(Interface.prototype), { g });
    g.place(fox, { x: 60, z: 100 }, "runfox");
    expect(sprite.texture.key).toBe("runturtle");
    expect(ui.hud()).toContain("Ranger and Pebble");
    Object.assign(j.run, grown("turtle"));
    for (const pose of ["fox", "runfox", "backfox"]) {
      g.place(fox, { x: 60, z: 100 }, pose);
      expect(sprite.texture.key).toBe("longway/turtle");
      expect(sprite.setScale).toHaveBeenLastCalledWith(127 / 92);
    }
    expect(ui.hud()).toContain("Ranger and Stoneback");
    expect(ui.hud()).toContain('src="longway/turtle"');
    g.fight = { ...start(true, 0, "turtle"), round: 1, aimed: true };
    expect(ui.gatePlans()).toContain('src="longway/turtle"');
    Object.assign(j.run, { creek: { tiles: layout(false) } });
    expect(creek(g, "")).toContain('class="walkPet" draggable="false" src="longway/turtle"');
    Object.assign(j.run, { walkWith: "pup" });
    expect(creek(g, "")).toContain('class="walkPet" draggable="false" src="pup"');
    g.place = vi.fn();
    g.objects = { pup: {} };
    g.graph = { fillStyle: vi.fn().mockReturnThis(), fillCircle: vi.fn() };
    g.landmarks(0);
    expect(g.place).toHaveBeenCalledWith(g.objects.pup, expect.anything(), "longway/turtle", false, 0, 1.2);
  } finally {
    vi.unstubAllGlobals();
  }
});

it.each(["delivery", "job:6"])("opens Nell's rolls and pays the last mark on collection via %s", source => {
  const s = createExpedition("turtle");
  const run = { starter: "turtle", recruit: true, safe: true, done: true, rows: [], expedition: s } as unknown as Run;
  const trail: Trail = Object.assign(Object.create(Trail.prototype), {
    g: { j: { run, problems: { answered: ["sum-5+6"] } }, jacket: true },
    draw: vi.fn(), say: vi.fn(), toast: vi.fn(), world: vi.fn(),
  });
  trail.practice(1, source);
  const w = s.work!;
  expect(w.q.form).toBe("story");
  expect(w.q.label).toContain("Nell baked");
  expect(w.q.label).toContain("rolls");
  expect(Object.values(lines)).toContain(w.q.label);
  expect(w.q.a + w.q.b).not.toBe(11);
  w.counts = answer(w.q);
  expect(submitWork(w)).toBe("ok");
  expect(rescueMarks(run, true).starter).toBe(9);
  trail.collect();
  expect(rescueMarks(run, true).starter).toBe(10);
  if (source === "job:6") expect(s.side).toContain(6);
  else expect(trail.popup).toBe("menu");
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

it("keeps Stay little ahead of an older evolution at the Post and limits growth to the starter", async () => {
  const { arriveEast, eastSnapshot } = await import("../src/east/restore");
  const { dispatch, stamp } = await import("../src/east/route");
  const { growFromPack } = await import("../src/longway");
  const s = createExpedition("fox");
  const r = { starter: "fox", name: "Pip", page: "home", safe: true, recruit: true,
    done: true, longWay: { beat: "trainOut", choice: "stay" }, rows: [], expedition: s } as Run;
  arriveEast(r, true);
  const field = new Range({
    r, s, members: ["fox", "pup"], keys: new Set(), enter() {},
  } as unknown as Trail);
  field.draw = vi.fn();
  field.a.evolved.push("fox");
  field.enter("restore");
  expect(growthBonus("fox", r)).toBe(0);
  expect(field.a.evolved).not.toContain("fox");
  s.view = "world";
  Object.assign(s.east!.marks, { fox: 10, pup: 18, claw: 11 });
  s.east!.roster.push("claw");
  const state = eastSnapshot(r, "home", true, false);
  for (const friend of ["pup", "claw"]) {
    expect(dispatch(state, { ...stamp(state), type: "growth", friend, grow: true })).toBe(state);
    expect(growthBonus(friend, r)).toBe(0);
  }
  expect(growFromPack(r, true, false)).toBe(true);
  expect(growFromPack(r, true, false)).toBe(false);
  expect(growthBonus("fox", r)).toBe(1);
  expect(s.east!.grown).toEqual(["fox"]);
});

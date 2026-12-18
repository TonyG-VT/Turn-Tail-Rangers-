import { expect, it } from "vitest";
import {
  aim,
  aimBrack,
  start,
  opening,
  flip,
  resolve,
  moveDamage,
  missedTurn,
  type Fight,
} from "../src/battle";
import { navigation, advance, outerPlace, pos, distance } from "../src/navigation";
it("shows Pebble’s exact hit separately from Strike and the incoming headbutt", () => {
  const f = opening(aim(start(false, 0, "turtle")));
  const shown = moveDamage(f, "strike");
  expect(shown).toEqual({ strike: 2, bite: 1, flame: 0 });
  const attack = resolve(f, "strike", "bite");
  expect(attack).toMatchObject({ hit: 2, bite: 1, hurt: 2 });
  expect(f.enemy - attack.next.enemy).toBe(shown.strike + shown.bite);
  expect(resolve(f, "guard", "bite")).toMatchObject({
    block: 2,
    hurt: 0,
    bite: 0,
  });
});
it("caps move labels at the health left after the preceding hit", () => {
  const first = resolve(opening(aim(start())), "strike", "bite").next;
  const spring = flip(first, "spring");
  expect(moveDamage(spring, "strike")).toEqual({
    strike: 4,
    bite: 1,
    flame: 0,
  });
  const rush = resolve(spring, "strike", "bite").next;
  expect(rush.enemy).toBe(6);
  const ignored = resolve(rush, "strike", "bite").next;
  expect(ignored.enemy).toBe(1);
  expect(moveDamage(ignored)).toEqual({ strike: 0, bite: 0, flame: 0 });
  expect(resolve(ignored, "guard", "bite").next.outcome).toBe("won");
});
it("updates previews when Strike finishes the bell without redirecting a second bell hit", () => {
  const f = aimBrack(start(true, 0, "fox", true), "bell");
  expect(moveDamage(f, "strike").flame).toBe(3);
  const bell = { ...f, bell: 1 };
  expect(moveDamage(bell, "strike")).toEqual({ strike: 1, bite: 0, flame: 0 });
  expect(resolve(bell, "strike", "flame")).toMatchObject({
    hit: 1,
    bite: 0,
    bitesBell: true,
    next: { enemy: 24 },
  });
  const split = aimBrack(bell, "boss", true);
  expect(resolve(split, "strike", "flame")).toMatchObject({
    hit: 1,
    hitsBell: true,
    bite: 3,
    bitesBell: false,
  });
});
it("enumerates the reachable Gate fight for all initial armor and shield combinations", () => {
  for (const jacket of [false, true])
    for (const extra of [0, 1, 3, 4]) {
      const seen = new Set(),
        outcomes = new Set();
      function run(f: Fight) {
        if (f.outcome) {
          outcomes.add(f.outcome);
          expect(f.outcome === "lost" || f.unlocked).toBe(true);
          return;
        }
        const id = JSON.stringify(f);
        if (seen.has(id)) return;
        seen.add(id);
        if (f.round === 2 && !f.route) {
          run(flip(f, "spring"));
          run(flip(f, "mirror"));
          return;
        }
        for (const h of ["strike", "guard"] as const) {
          const { next } = resolve(f, h, "bite");
          if (
            next.shield < 0 ||
            next.hp < 0 ||
            next.hp > f.max ||
            next.enemy < 0 ||
            (next.enemy >= f.enemy && next.hp >= f.hp && h !== "guard") ||
            next.round > 16
          )
            throw Error("invalid encounter");
          run(next);
        }
      }
      run(opening(aim(start(jacket, extra))));
      expect([...outcomes]).toContain("reflected");
      expect([...outcomes]).toContain("won");
      expect([...outcomes]).toContain("lost");
    }
});
it("charges two for a bell miss and reserves Mirror for the actual rush", () => {
  const boss = resolve(
    aimBrack({ ...start(true, 0, "pup", true), bell: 3 }, "bell", true),
    "strike",
    "flame",
  ).next;
  expect(missedTurn(boss).hp).toBe(boss.hp - 2);
  expect(
    resolve(flip(resolve(missedTurn(boss), "guard", "bite").next, "mirror", 2), "guard", "bite"),
  ).toMatchObject({
    bite: 0,
    reflect: false,
    block: 1,
    next: { hp: 7, enemy: 22, shield: 2 },
  });
});
it("protects Brack's last heart even at an old checkpoint", () => {
  const boss = {
    ...aimBrack(start(true, 0, "pup", true), "boss"),
    round: 2,
    route: "spring" as const,
    hp: 2,
    enemy: 1,
    bell: 0,
  };
  expect(resolve(boss, "strike", "bite")).toMatchObject({
    bite: 0,
    hurt: 2,
    next: { outcome: "lost", enemy: 1 },
  });
  expect(resolve(boss, "guard", "bite")).toMatchObject({
    bite: 0,
    hurt: 0,
    next: { outcome: "won", hp: 2, enemy: 1 },
  });
});
it("reaches all interactable locations on foot", () => {
  const world = navigation("village"),
    m = navigation("mill");
  const reach = (
    grid: typeof world.grid,
    x: number,
    y: number,
    a: number,
    b: number,
  ) => {
    const person = pos(x, y),
      goal = pos(a, b),
      path = grid.findPath(person, goal)!;
    expect(path).toBeTruthy();
    for (let i = 0; i < 2500 && path.length; i++) {
      advance(person, path, 2);
      if (!grid.freeAt(person.x, person.z))
        throw Error(
          "clipping at " +
            JSON.stringify(person) +
            " to " +
            JSON.stringify(goal),
        );
    }
    expect(
      distance(person, goal),
      "from " + x + "," + y + " to " + a + "," + b,
    ).toBeLessThan(12);
  };
  expect(world.grid.freeAt(95, 389)).toBe(false);
  reach(world.grid, 512, 641, 149, 460);
  world.clearVines();
  const targets = [
    [425, 515],
    [238, 497],
    [95, 389],
    [396, 685],
    [806, 507],
    [1295, 817],
    [988, 540],
    [938, 544],
  ];
  for (const [a, b] of targets) reach(world.grid, 512, 641, a, b);
  expect(world.grid.freeAt(1203, 340)).toBe(false);
  world.open(true);
  reach(world.grid, 1027, 574, 1203, 340);
  for (const x of [265, 1236]) reach(m.grid, x, 902, 758, 276);
});

it("the third companion never ends up under the ranger or behind the friend", () => {
  const ranger = pos(700, 700), friend = pos(592, 739);
  const mate = outerPlace(friend, friend, ranger);
  // The walk over to Mara, back to the switch, past it, and two short turns on the spot.
  for (const [x, z] of [[1020, 609], [865, 732], [600, 640], [760, 700], [690, 700], [700, 520], [705, 820]]) {
    for (let frame = 0; frame < 420; frame++) {
      const stride = 16 * 0.434, gap = distance(friend, ranger);
      advance(ranger, [pos(x, z)], stride);
      if (gap > 110) advance(friend, [pos(ranger.x, ranger.z)], Math.min(gap - 110, stride * 1.14));
      advance(mate, [outerPlace(mate, friend, ranger)], stride * 1.25);
    }
    expect(distance(mate, friend)).toBeGreaterThan(80);
    expect(distance(mate, ranger)).toBeGreaterThan(60);
  }
});

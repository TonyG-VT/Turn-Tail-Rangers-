import { expect, it } from "vitest";
import {
  start,
  opening,
  flip,
  resolve,
  moveDamage,
  missedTurn,
  intent,
  type Fight,
} from "../src/battle";
import { navigation, advance, pos, distance } from "../src/navigation";
it("shows Pebble’s exact hit separately from Strike and the incoming headbutt", () => {
  const f = opening(start(false, 0, "turtle"));
  const shown = moveDamage(f, "strike");
  expect(shown).toEqual({ strike: 2, bite: 1, flame: 1 });
  const attack = resolve(f, "strike", "bite");
  expect(attack).toMatchObject({ hit: 2, bite: 1, hurt: 2 });
  expect(f.enemy - attack.next.enemy).toBe(shown.strike + shown.bite);
  expect(resolve(f, "guard", "bite")).toMatchObject({
    block: 2,
    hurt: 0,
    bite: shown.bite,
  });
  expect(resolve(f, "strike", "flame")).toMatchObject({
    absorb: 2,
    hurt: 0,
    bite: shown.flame,
  });
});
it("caps move labels at the health left after the preceding hit", () => {
  const first = resolve(opening(start()), "strike", "bite").next;
  const spring = flip(first, "spring");
  expect(moveDamage(spring, "strike")).toEqual({ strike: 4, bite: 1, flame: 3 });
  const last = resolve(spring, "strike", "bite").next;
  expect(last.enemy).toBe(4);
  expect(moveDamage(last, "strike")).toEqual({ strike: 4, bite: 0, flame: 0 });
  expect(moveDamage(last, "snack")).toEqual({ strike: 4, bite: 1, flame: 3 });
  const low = resolve(last, "snack", "flame").next;
  expect(moveDamage(low)).toEqual({ strike: 1, bite: 0, flame: 0 });
  expect(resolve(low, "strike", "bite").next.outcome).toBe("won");
});
it("updates previews when a hit finishes the bell and the next hit reaches Brack", () => {
  const f = start(true, 0, "fox", true);
  expect(moveDamage({ ...f, aimBell: true }, "strike").flame).toBe(1);
  const spring = flip(resolve(f, "strike", "bite").next, "spring");
  expect(moveDamage(spring, "strike").strike).toBe(4);
  const bell = { ...spring, aimBell: true };
  expect(moveDamage(bell, "strike")).toEqual({ strike: 3, bite: 1, flame: 3 });
  expect(resolve(bell, "strike", "flame")).toMatchObject({
    hit: 3,
    hitsBell: true,
    bite: 3,
    bitesBell: false,
  });
});
it("reproduces offensive, reflection, and defeat sequences without retaking a turn", () => {
  const f = opening(start());
  const first = resolve(f, "strike", "bite").next;
  expect([first.hp, first.enemy]).toEqual([6, 12]);
  const a = flip(first, "spring"),
    b = flip(first, "mirror");
  const spring = resolve(a, "strike", "bite").next;
  expect([spring.hp, spring.enemy]).toEqual([4, 4]);
  expect(resolve(spring, "strike", "bite").next.outcome).toBe("won");
  expect(intent(b)).toBe(5);
  expect(resolve(b, "strike", "bite").reflect).toBe(false);
  expect(resolve(b, "strike", "bite").hurt).toBeGreaterThan(0);
  const win = resolve(b, "guard", "bite");
  expect(win).toMatchObject({
    hit: 0,
    bite: 0,
    hurt: 0,
    reflect: true,
    next: { outcome: "reflected", hp: 6, shield: 3, enemy: 12 },
  });
  const loss = resolve(
    resolve(resolve(a, "strike", "bite").next, "snack", "bite").next,
    "guard",
    "bite",
  ).next;
  expect(loss.hp).toBe(2);
  expect(resolve(loss, "strike", "bite").next.outcome).toBe("won");
  expect(() => flip(a, "mirror")).toThrow();
});
it("enumerates the entire reachable fight for all initial armor and charm combinations", () => {
  for (const jacket of [false, true])
    for (const extra of [0, 1, 3, 4]) {
      const seen = new Set(),
        outcomes = new Set();
      function run(f: Fight) {
        if (f.outcome) {
          outcomes.add(f.outcome);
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
        for (const h of ["strike", "guard", "snack"] as const)
          for (const p of ["bite", "flame"] as const) {
            if (
              (f.route === "mirror" && !f.reflected && h !== "guard") ||
              (h === "guard" && p !== "bite") ||
              (p === "flame" && !f.leap) ||
              (h === "snack" && (!f.snack || f.hp === f.max))
            )
              continue;
            const r = resolve(f, h, p);
            if (
              r.next.shield < 0 ||
              r.next.hp < 0 ||
              r.next.hp > f.max ||
              r.next.enemy < 0 ||
              (r.next.enemy >= f.enemy && !r.next.outcome) ||
              r.next.round > 16
            )
              throw Error("invalid encounter");
            run(r.next);
          }
      }
      run(opening(start(jacket, extra)));
      expect([...outcomes]).toContain("reflected");
      expect([...outcomes]).toContain("won");
      if (extra === 0 && !jacket) expect([...outcomes]).toContain("lost");
      console.log({
        jacket,
        extra,
        states: seen.size,
        outcomes: [...outcomes],
      });
    }
});
it("ends a turn on an incorrect total, leaves the requested power pending, and can lose", () => {
  const f = resolve(opening(start()), "strike", "bite").next;
  const a = missedTurn(f);
  expect(a).toMatchObject({ hp: 4, round: 3, enemy: 12 });
  expect(() => resolve(a, "strike", "bite")).toThrow();
  expect(flip(a, "mirror").shield).toBe(3);
  const lost = missedTurn(missedTurn(a));
  expect(lost).toMatchObject({ outcome: "lost", hp: 0 });
  expect(() => flip(lost, "spring")).toThrow();
  expect(() => missedTurn(lost)).toThrow();
  const boss = resolve(start(true, 0, "pup", true), "strike", "flame").next;
  expect(missedTurn(boss).hp).toBe(boss.hp - 3);
  expect(
    resolve(flip(missedTurn(boss), "mirror", 2), "guard", "bite"),
  ).toMatchObject({ bite: 0, reflect: true, next: { hp: 5, enemy: 10 } });
});
it("resolves Guard before the friend's counter and never counters a fatal blow", () => {
  const f = {
    ...opening(start()),
    round: 3,
    route: "spring" as const,
    hp: 2,
    enemy: 1,
  };
  expect(resolve(f, "guard", "bite")).toMatchObject({
    bite: 0,
    hurt: 2,
    next: { outcome: "lost", enemy: 1 },
  });
  expect(resolve({ ...f, hp: 3 }, "guard", "bite")).toMatchObject({
    bite: 1,
    hurt: 2,
    next: { outcome: "won", hp: 1 },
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

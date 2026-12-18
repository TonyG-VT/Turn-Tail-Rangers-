import { expect, it } from "vitest";
import {
  aim,
  flip,
  intent,
  missCost,
  needsRefill,
  missRisk,
  missedTurn,
  opening,
  pairHits,
  resolve,
  restoreFight,
  retry,
  rushing,
  start,
  takeJacket,
  type Fight,
} from "../src/battle";

const strike = (f: Fight) => resolve(f, "strike", "bite");
const guard = (f: Fight) => resolve(f, "guard", "bite");
const ready = () => opening(aim(start(false, 1, "turtle")));
const refill = () => strike(ready()).next;

it("requires aim, keeps it through one free Flip, and previews exactly what Go commits", () => {
  const f = start(false, 1, "bat");
  expect(() => opening(f)).toThrow();
  const aimed = aim(f);
  expect(() => strike(aimed)).toThrow();
  const plan = opening(aimed);
  expect(plan).toMatchObject({
    hp: 8,
    shield: 1,
    enemy: 15,
    round: 1,
    aimed: true,
  });
  expect(() => opening(plan)).toThrow();
  const before = { ...plan };
  const preview = strike(plan);
  expect(preview.arrows).toEqual([
    { source: "ranger", target: "body", damage: 2 },
    { source: "friend", target: "body", damage: 1 },
  ]);
  expect(preview.hurt).toBe(1);
  expect(plan).toEqual(before);
  expect(strike(plan)).toEqual(preview);
  expect(preview.next.aimed).toBe(true);
});

it("pays either part hit before the body, losing overflow and never redirecting an arrow", () => {
  const body = { target: "body", damage: 2 } as const;
  const part = { target: "part", damage: 3 } as const;
  expect(pairHits(18, 1, body, part)).toEqual([
    { source: "friend", target: "part", damage: 1 },
    { source: "ranger", target: "body", damage: 2 },
  ]);
  expect(pairHits(18, 3, part, body).map((a) => a.damage)).toEqual([3, 2]);
  expect(pairHits(18, 4, body, part).map((a) => a.damage)).toEqual([3, 0]);
  expect(pairHits(18, 1, part, part)).toEqual([
    { source: "ranger", target: "part", damage: 1 },
    { source: "friend", target: "part", damage: 0 },
  ]);
});

it("Guard blocks at once, never commands the friend or clears a quiet lock", () => {
  const f = ready();
  expect(guard(f)).toMatchObject({
    hit: 0,
    bite: 0,
    arrows: [],
    cracked: false,
    block: 2,
    absorb: 0,
    hurt: 0,
    next: { enemy: 15, hp: 8, charm: true, shield: 1 },
  });
  const s = flip(refill(), "spring");
  expect(guard(guard(s).next).next).toEqual(s);
  const m = flip(refill(), "mirror");
  expect(guard(m)).toMatchObject({
    block: 3,
    absorb: 0,
    hurt: 0,
    reflect: true,
    bite: 0,
    arrows: [],
    next: { outcome: "reflected", enemy: 12, shield: 0 },
  });
});

it("ends a miss once, survives two without a charm, and offers only after a normal turn", () => {
  let f = strike(opening(aim(start()))).next;
  expect(f.hp).toBe(6);
  expect(missCost(0)).toBe(1);
  for (const hp of [5, 3]) {
    const first = missedTurn(f);
    expect(first).toMatchObject({ hp, round: f.round + 1, refillPaused: true });
    const resume = restoreFight(JSON.parse(JSON.stringify(first)));
    expect(needsRefill(resume)).toBe(false);
    expect(() => missedTurn(resume)).toThrow();
    expect(() => flip(resume, "mirror")).toThrow();
    f = strike(resume).next;
    expect(needsRefill(f)).toBe(true);
  }
  expect(flip(f, "mirror")).toMatchObject({ round: 6, hp: 2, shield: 1 });
  expect(guard(missedTurn(f)).next).toMatchObject({ hp: 1, refillPaused: false });
  expect(missedTurn({ ...f, hp: 1 })).toMatchObject({ hp: 0, outcome: "lost" });
});

it("spends only the first damaging hit on the pin, after free Guard and shields", () => {
  const f = opening(aim(start(false, 2, "fox", false, "shell")));
  const blocked = strike(guard(f).next);
  expect(blocked.next).toMatchObject({ hp: 8, shield: 0, shellReady: true });
  expect(missRisk(blocked.next)).toMatchObject({ saved: 1, hurt: 0 });
  const missed = missedTurn(blocked.next);
  expect(missed).toMatchObject({ hp: 8, shellReady: false });
  expect(strike(missed).hurt).toBe(1);
  const hit = strike({ ...f, shield: 0 });
  expect(hit).toMatchObject({ shell: true, saved: 2, hurt: 0 });
  expect(flip(hit.next, "mirror").shield).toBe(1);
  expect(missedTurn(hit.next).hp).toBe(7);
  expect(retry({ ...missed, outcome: "lost" }).shellReady).toBe(true);
});

for (const pet of ["bat", "turtle", "fox"] as const)
  for (const route of ["mirror", "spring"] as const)
    it(`beats the 18-heart Gate with ${pet} on ${route} and takes one jacket`, () => {
      const f = start(false, 1, pet);
      expect(f).toMatchObject({
        hp: 8,
        max: 8,
        enemy: 18,
        charm: true,
        shield: 1,
      });
      const first = strike(opening(aim(f)));
      expect(first).toMatchObject({
        hit: 2,
        bite: 1,
        cracked: true,
        absorb: 1,
        hurt: 1,
        next: { enemy: 12, round: 2, hp: 7, charm: false, shield: 0 },
      });
      const charged = flip(first.next, route);
      expect(charged).toMatchObject({
        earned: route,
        route,
        enemy: route === "mirror" ? 12 : 11,
        shield: route === "mirror" ? 1 : 0,
        hp: 7,
        round: 2,
      });
      expect(() => flip(charged, "mirror")).toThrow();
      expect(() => flip(charged, "spring")).toThrow();
      expect(() => missedTurn(charged)).toThrow();
      expect(() => takeJacket(charged)).toThrow();
      if (route === "spring") expect(intent(charged)).toBe(2);
      const rush = route === "mirror" ? charged : strike(charged).next;
      expect(rushing(rush)).toBe(true);
      expect(intent(rush)).toBe(3);
      if (route === "spring") expect(rush).toMatchObject({ enemy: 6, hp: 5 });
      const block = guard(rush);
      expect(block).toMatchObject({
        block: 3,
        hurt: 0,
        absorb: 0,
        cracked: false,
        next: { unlocked: true },
      });
      if (route === "spring")
        expect(block).toMatchObject({ bite: 1, next: { enemy: 5 } });
      const won = route === "mirror" ? block.next : strike(block.next).next;
      expect(won).toMatchObject(
        route === "mirror"
          ? { outcome: "reflected", round: 2, hp: 7, enemy: 12 }
          : { outcome: "won", round: 4, hp: 5, enemy: 0 },
      );
      expect(() => strike(won)).toThrow();
      const jacket = takeJacket(won);
      expect(jacket).toMatchObject({ hp: 10, max: 10 });
      expect(takeJacket({ ...jacket, hp: 6 })).toMatchObject({
        hp: 6,
        max: 10,
      });
    });

for (const route of ["mirror", "spring"] as const)
  it(`locks the last heart on a missed rush and restores the earned ${route} once on retry`, () => {
    let f = flip(refill(), route);
    if (route === "spring") f = strike(f).next;
    const againstShield = strike({ ...f, shield: 2 });
    expect(againstShield).toMatchObject({
      hurt: 1,
      absorb: 2,
      next: { shield: 0 },
    });
    for (let i = 0; i < 4 && !f.outcome; i++) {
      expect(intent(f)).toBe(3);
      f = strike(f).next;
      expect(f.enemy).toBeGreaterThan(0);
    }
    expect(f).toMatchObject({ outcome: "lost", hp: 0 });
    const again = retry({ ...f, snack: false });
    expect(again).toMatchObject({
      snack: true,
      hp: 8,
      enemy: 18,
      earned: route,
      charm: false,
      shield: 0,
      aimed: false,
    });
    expect(again.route).toBeUndefined();
    const charged = strike(opening(aim(again))).next;
    expect(charged).toMatchObject({
      hp: 6,
      route,
      round: 2,
      enemy: route === "mirror" ? 12 : 11,
      shield: route === "mirror" ? 1 : 0,
    });
    expect(() => flip(charged, route)).toThrow();
    expect(restoreFight(JSON.parse(JSON.stringify(charged)))).toEqual(charged);
  });

it("accepts old Gate plans before and after charging and preserves exact hearts and defenses", () => {
  const old: Fight = {
    hp: 4,
    max: 8,
    enemy: 12,
    shield: 3,
    round: 3,
    snack: false,
    leap: true,
    boss: false,
    bell: 0,
    aimBell: false,
    friend: "fox",
    switched: false,
    reflected: false,
  };
  const saved = restoreFight(old);
  expect(saved).toMatchObject({ hp: 4, shield: 3, round: 3, aimed: true });
  expect(guard(flip(saved, "mirror", 3)).next.outcome).toBe("reflected");
  const charged = restoreFight({ ...old, route: "spring", enemy: 4 });
  expect(guard(charged).next).toMatchObject({ hp: 4, shield: 3, enemy: 3 });
  expect(strike(guard(charged).next).next.outcome).toBe("won");
  for (const route of ["mirror", "spring"] as const) {
    const lost = restoreFight({ ...old, route, hp: 0, outcome: "lost" }, 3);
    const attempt = retry(lost);
    expect(attempt).toMatchObject({
      hp: 8,
      shield: 0,
      earned: route,
      earnedBonus: 3,
    });
    const earned = strike(opening(aim(attempt))).next;
    expect(earned).toMatchObject({
      route,
      enemy: route === "spring" ? 9 : 12,
      shield: route === "mirror" ? 3 : 0,
    });
    expect(() => flip(earned, route, 3)).toThrow();
  }
});

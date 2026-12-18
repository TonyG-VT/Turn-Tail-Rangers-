import { expect, it } from "vitest";
import {
  aimBrack,
  aimCreek,
  flip,
  intent,
  missedTurn,
  resolve,
  restoreFight,
  retry,
  start,
  startCreek,
  switchBrack,
  type Fight,
  type Pet,
  type Pin,
} from "../src/battle";
import { creekRewards } from "../src/pins";
import { enterReeds } from "../src/reeds";

const strike = (f: Fight, pet: Pet = "bite") => resolve(f, "strike", pet);
const reload = (f: Fight) => restoreFight(JSON.parse(JSON.stringify(f)));

for (const friend of ["fox", "turtle", "bat"] as const) {
  it(`${friend} sees the leaf pour back three after the swimmer splashes`, () => {
    const f = startCreek(friend);
    expect(f).toMatchObject({ hp: 10, enemy: 5, leaf: 3, shield: 0 });
    expect(intent(f)).toBe(2);
    expect(() => strike(f)).toThrow();
    const aimed = aimCreek(f, "swimmer");
    const preview = strike(aimed);
    expect(preview).toMatchObject({
      arrows: [
        { source: "ranger", foe: "swimmer", damage: 2 },
        { source: "friend", foe: "swimmer", damage: 1 },
      ],
      splash: 2,
      hurt: 2,
      healed: 3,
      next: {
        hp: 8,
        enemy: 5,
        leaf: 3,
        round: 2,
        target: "swimmer",
        friendTarget: "swimmer",
      },
    });
    expect(aimed).toEqual(aimCreek(f, "swimmer"));
    expect(strike(reload(aimed))).toEqual(preview);
    expect(() => flip(preview.next, "mirror")).toThrow();
    expect(() => missedTurn(preview.next)).toThrow();
  });

  for (const swimmerFirst of [false, true]) {
    it(`${friend} wins in ${swimmerFirst ? 4 : 3} turns by clearing the leaf then hitting the swimmer twice`, () => {
      let f = startCreek(friend);
      if (swimmerFirst) f = strike(aimCreek(f, "swimmer")).next;
      const leaf = strike(aimCreek(f, "leaf"));
      expect(leaf).toMatchObject({
        hit: 2,
        bite: 1,
        hurt: 2,
        healed: 0,
        next: { leaf: 0, enemy: 5, aimed: false },
      });
      expect(() => aimCreek(leaf.next, "leaf")).toThrow();
      expect(() => strike(leaf.next)).toThrow();
      const second = strike(aimCreek(leaf.next, "swimmer"));
      expect(second).toMatchObject({
        hurt: 2,
        healed: 0,
        next: { enemy: 2, aimed: true },
      });
      const last = strike(reload(second.next));
      expect(last).toMatchObject({
        hit: 2,
        bite: 0,
        splash: 0,
        hurt: 0,
        healed: 0,
        next: {
          enemy: 0,
          leaf: 0,
          hp: swimmerFirst ? 4 : 6,
          round: swimmerFirst ? 4 : 3,
          outcome: "won",
        },
      });
      expect(() => strike(last.next)).toThrow();
    });
  }

  it(`${friend} loses all ten hearts after five healed pairs and retries fresh`, () => {
    let f = startCreek(friend);
    for (let losses = 1; losses <= 2; losses++) {
      f = aimCreek(f, "swimmer");
      for (let i = 1; i <= 5; i++) {
        f = strike(f).next;
        expect(f).toMatchObject({ hp: 10 - i * 2, enemy: 5, leaf: 3 });
      }
      expect(reload(f)).toMatchObject({ outcome: "lost", hp: 0, losses });
      f = retry(reload(f));
      expect(f).toEqual({ ...startCreek(friend), losses });
    }
  });

  it(`${friend} uses its own one-time talent without spending a separate turn`, () => {
    const leaf = strike(aimCreek(startCreek(friend), "leaf"), "flame");
    expect(leaf.next).toMatchObject({
      leaf: 0,
      enemy: 5,
      leap: false,
      hp: friend === "fox" ? 8 : 10,
      shield: friend === "turtle" ? 1 : 0,
    });
    const f = aimCreek(reload(leaf.next), "swimmer");
    expect(() => strike(f, "flame")).toThrow();
    expect(() => strike(f, "shove")).toThrow();
    expect(strike(strike(f).next).next).toMatchObject({
      outcome: "won",
      hp: { turtle: 9, bat: 8, fox: 6 }[friend],
    });
  });
}

it("Pebble shoves once instead of Shell, canceling both splash and heal", () => {
  const shove = strike(aimCreek(startCreek("turtle"), "swimmer"), "shove");
  expect(shove).toMatchObject({
    shoved: true,
    splash: 0,
    healed: 0,
    next: { enemy: 2, leaf: 3, hp: 10, shield: 0, leap: false },
  });
  const f = reload(shove.next);
  expect(() => strike(f, "shove")).toThrow();
  expect(() => strike(f, "flame")).toThrow();
  const solo = strike(f).next;
  expect(intent(solo)).toBe(0);
  expect(solo.outcome).toBeUndefined();
  expect(strike(aimCreek(solo, "leaf")).next).toMatchObject({
    outcome: "won",
    round: 3,
    hp: 10,
  });
});

it("Flame Leap and Strike deal five before the swimmer can splash or be revived", () => {
  const f = aimCreek(startCreek("fox"), "swimmer");
  const leap = strike(f, "flame");
  expect(leap).toMatchObject({
    hit: 2,
    bite: 3,
    splash: 0,
    healed: 0,
    next: { enemy: 0, leaf: 3, hp: 10, aimed: false },
  });
  expect(() => aimCreek(leap.next, "swimmer")).toThrow();
  expect(strike(aimCreek(leap.next, "leaf")).next).toMatchObject({
    outcome: "won",
    round: 2,
    hp: 10,
  });
});

it("keeps separate aims until a foe falls and caps support at five", () => {
  const f = aimCreek(aimCreek(startCreek("bat"), "leaf"), "swimmer", true);
  const first = strike(f);
  expect(first).toMatchObject({
    arrows: [
      { foe: "leaf", damage: 2 },
      { foe: "swimmer", damage: 1 },
    ],
    healed: 1,
    next: { enemy: 5, leaf: 1, target: "leaf", friendTarget: "swimmer" },
  });
  const second = strike(reload(first.next));
  expect(second).toMatchObject({
    hit: 1,
    bite: 1,
    healed: 0,
    next: { enemy: 4, leaf: 0, aimed: false, friendTarget: "swimmer" },
  });
  expect(second.next.target).toBeUndefined();
  expect(() => strike(second.next)).toThrow();
});

it("Guard blocks the splash immediately, preserving shields and the friend's move", () => {
  const f = { ...startCreek("turtle"), shield: 1 };
  expect(resolve(f, "guard", "bite")).toMatchObject({
    block: 2,
    absorb: 0,
    hurt: 0,
    arrows: [],
    next: { hp: 10, shield: 1, enemy: 5, leaf: 3, leap: true },
  });
  expect(() => resolve(f, "guard", "shove")).toThrow();
  for (const friend of ["bat", "fox"] as const)
    expect(() =>
      strike(aimCreek(startCreek(friend), "swimmer"), "shove"),
    ).toThrow();
});

const atRefill = (pin: Pin) => {
  const bounced = strike(
    aimBrack(start(true, 0, "pup", true, pin), "boss"),
  ).next;
  const first = strike(aimBrack(bounced, "bell")).next;
  const last = strike(first).next;
  return strike(aimBrack(aimBrack(last, "boss"), "bell", true), "flame").next;
};

it("shares four shield slots across saved shields, Mirror and Shell Guard, independently of the pin", () => {
  for (const shield of [1, 3]) {
    const ready = reload({ ...atRefill("shell"), shield });
    const charged = flip(ready, "mirror", 2);
    expect(charged).toMatchObject({
      shield: Math.min(4, shield + 2),
      shellReady: false,
    });
    const pebble = switchBrack(reload(charged), "turtle");
    expect(strike(pebble, "flame")).toMatchObject({
      shell: false,
      absorb: 1,
      next: { shield: 3, shellReady: false },
    });
  }
});

it("shows earned creek rewards without awarding them on old or bypass saves", () => {
  const start = enterReeds(1);
  const pic = (key: string) => `[${key}]`;
  for (const view of ["pack", "hud"] as const) {
    expect(creekRewards(undefined, pic, view)).toBe("");
    expect(creekRewards(start, pic, view)).toBe("");
    const fixed = { ...start, mark: "turtle" as const };
    const before = creekRewards(fixed, pic, view);
    expect(before).toContain("Pebble earned a mark for helping");
    expect(before).toContain("[turtle]");
    expect(before).not.toContain("The swimmer");
    const invited = creekRewards({ ...fixed, invited: true }, pic, view);
    expect(invited).toContain('alt="The swimmer"');
    expect(invited).not.toContain("wearing");
  }
  for (const worn of ["shell", "hook"] as const) {
    const pack = creekRewards({ ...start, pins: "fight", worn }, pic, "pack", true);
    expect(pack).toContain("Shell pin");
    expect(pack).not.toContain("Hook pin");
    expect(pack).toContain(worn === "shell" ? "Take it off" : "Put it on");
    expect(pack).toContain('class="brookPin"');
    expect(pack).not.toContain("mark for helping");
  }
});

for (const route of ["mirror", "spring"] as const) {
  it(`Shell never adds shields on a solved ${route} refill after a miss`, () => {
    const ready = atRefill("shell");
    expect(ready.shield).toBe(0);
    const missed = missedTurn(ready);
    expect(missed.shield).toBe(0);
    const charged = flip(resolve(missed, "guard", "bite").next, route, 2);
    expect(charged.shield).toBe(route === "mirror" ? 2 : 0);
    expect(reload(charged)).toEqual(charged);
    expect(() => flip(charged, route)).toThrow();
    const play =
      route === "mirror" ? resolve(charged, "guard", "bite").next : charged;
    expect(play.shield).toBe(charged.shield);
    const response = strike({ ...play, friend: "bat", switched: true });
    expect(response.absorb).toBe(route === "mirror" ? 1 : 0);
    expect(response.next.shield).toBe(charged.shield - response.absorb);
  });

  it(`an old hook has no effect on an in-progress bell or a ${route} refill`, () => {
    const ready = atRefill("hook");
    expect(ready.bell).toBe(0);
    expect(ready.pin).toBeUndefined();
    for (const bell of [3, 2, 1, 0]) {
      const saved = reload({
        ...ready,
        pin: "hook",
        bounces: undefined,
        aimed: undefined,
        bell,
        aimBell: !!bell,
      });
      expect(saved.pin).toBeUndefined();
      expect(saved.bell).toBe(bell);
      const charged = flip(saved, route, 2);
      expect(charged).toMatchObject({
        bell,
        aimBell: !!bell,
        enemy: ready.enemy - (route === "spring" && !bell ? 2 : 0),
      });
      expect(() => flip(reload(charged), route)).toThrow();
    }
  });
}

it("keeps the creek pin until a splash gets through shields, even after reload", () => {
  const f = { ...startCreek("fox", "shell"), shield: 3 };
  const first = strike(aimCreek(f, "swimmer")).next;
  expect(first).toMatchObject({ hp: 10, shield: 1, shellReady: true });
  const second = strike(reload(first)).next;
  expect(second).toMatchObject({ hp: 10, shield: 0, shellReady: false });
  expect(strike(reload(second)).next.hp).toBe(8);
});

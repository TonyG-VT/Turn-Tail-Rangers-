import { expect, it, vi } from "vitest";
import {
  aimBrack,
  brackMissCost,
  flip,
  intent,
  missedTurn,
  needsRefill,
  reflecting,
  resolve,
  restoreFight,
  retry,
  rushing,
  start,
  switchBrack,
  type Fight,
  type Pin,
} from "../src/battle";
import {
  checkTotal,
  enterDigit,
  evidence,
  rescueTask,
  transfer,
} from "../src/learning";
import { drawRamp, rampUI } from "../src/rescueUI";
import type { Millbrook } from "../src/main";

vi.mock("../src/sound", () => ({
  image: (key: string) => key,
  preferences: { motion: true },
}));

const fresh = (pin?: Pin) => start(true, 0, "pup", true, pin);
const reload = (f: Fight) => restoreFight(JSON.parse(JSON.stringify(f)));
const pair = (f: Fight) => resolve(f, "strike", "bite");
const guard = (f: Fight) => resolve(f, "guard", "bite");
const pounce = (f: Fight) =>
  resolve(aimBrack(aimBrack(f, "boss"), "bell", true), "strike", "flame");

function scene(fight: Fight, state: Partial<Millbrook> = {}) {
  return {
    j: { run: { rows: [], starter: "bat", skin: 0, name: "Crumb" } },
    fight,
    inFight: true,
    mode: "plan",
    line: "again",
    ...state,
  } as Millbrook;
}
const plan = (f: Fight, state?: Partial<Millbrook>) =>
  rampUI(scene(f, state), "", "", "");

it("labels the bell, blocked moves and Pounce in the order the child will see", () => {
  expect(plan(fresh())).toContain("Tap Brack or the bell to aim");
  const body = aimBrack(fresh(), "boss");
  expect(plan(body)).toContain("Strike<small>Bounces off Brack");
  expect(plan(body)).toContain("Your hearts are full");
  expect(plan(body)).toContain("Knocks the bell down");
  expect(plan(aimBrack(fresh(), "bell"))).toContain(
    "Strike<small>The bell loses 2 ♥",
  );
  const split = aimBrack(body, "bell", true);
  expect(plan(split, { hero: "strike" })).toContain(
    "Now pick your friend's move",
  );
  const ready = plan(split, { hero: "strike", buddy: "flame" });
  expect(ready).toContain("Strike<small>Brack loses 2 ♥");
  expect(ready).toContain("1: The bell loses 3 ♥   2: Brack loses 2 ♥");
  expect(ready).toContain("Brack's next hit: 2 ♥");
  const refill = plan(pounce(fresh()).next, { mode: "choose" });
  expect(refill).toContain(
    "Your extra sparks hit Brack. Strike hits him for 4 ♥.",
  );
  expect(refill).toContain(
    "Your extra sparks turn into shields. Strike hits him for 3 ♥.",
  );
});

it("keeps the current threat at 15 hearts until a full plan, and only warns after the scrape", () => {
  const full = flip(pounce(fresh("shell")).next, "spring");
  expect(plan(full)).toContain("Your shields block his hit");
  expect(plan(full)).toContain("The bell's already down");
  expect(plan({ ...full, shield: 1 })).toContain("Brack's next hit: 1 ♥");
  const at15 = pair(full).next;
  expect(at15.enemy).toBe(15);
  for (const state of [{}, { hero: "strike" }, { buddy: "bite" }] as const) {
    const card = plan(at15, state);
    expect(card).toContain("Brack's next hit: 2 ♥");
    expect(card).not.toContain("about to charge");
  }
  const ready = plan(at15, { hero: "strike", buddy: "bite" });
  expect(ready).toContain("He'll get ready to charge");
  expect(ready).not.toContain("about to charge");
  const at10 = pair(at15).next;
  const card = plan(at10);
  expect(card).toContain("He's about to charge!");
  expect(card).toContain("His charge takes 5 ♥");
  expect(card).toContain("Hold the wall");
  expect(card).toContain("Tap Guard instead");
  expect(card).not.toContain("Brack loses 0");
  expect(plan(at10, { hero: "strike", buddy: "bite" })).toContain(
    "Tap Guard to stop his charge",
  );
  expect(plan({ ...at10, shield: 2 })).toContain("His charge takes 3 ♥");
  expect(plan({ ...at10, hp: 2 })).toContain("His charge takes 2 ♥");
});

it("shows the defenses and the hit of a starter special before Go", () => {
  const f = flip(pounce(fresh()).next, "spring");
  for (const [key, effect] of [
    ["bat", "Helps you dodge"],
    ["turtle", "You get 3 shields"],
  ] as const) {
    const friend = switchBrack(f, key);
    const card = plan(friend, { hero: "strike", buddy: "flame" });
    expect(card).toContain(effect + "<br>Brack loses 1 ♥");
    expect(card).toContain(
      key === "bat" ? "You'll dodge his hit" : "Your shields block his hit",
    );
    expect(card).toContain("1: Brack loses 4 ♥   2: Brack loses 1 ♥");
    expect(plan(resolve(friend, "strike", "flame").next)).toContain(
      "Already used",
    );
  }
});

it("separates the actual Snack heal from the single friend arrow, even at the bell", () => {
  const f = flip(pounce(fresh()).next, "spring");
  for (const [hp, berry, heal] of [
    [8, false, 2],
    [5, false, 3],
    [5, true, 4],
  ] as const) {
    const hungry = { ...f, hp, berry };
    const hit = resolve(hungry, "snack", "bite");
    expect(hit.heal).toBe(heal);
    expect(hit.arrows).toEqual([
      { source: "friend", target: "body", damage: 1 },
    ]);
    const card = plan(hungry, { hero: "snack", buddy: "bite" });
    expect(card).toContain(`Snack: You get ${heal} ♥   1: Brack loses 1 ♥`);
    expect(card).toContain(">1</i>");
    expect(card).not.toContain(">2</i>");
  }
  const bell = aimBrack({ ...fresh(), hp: 7 }, "bell");
  const hit = resolve(bell, "snack", "flame");
  expect(hit.arrows).toEqual([{ source: "friend", target: "part", damage: 3 }]);
  expect(hit.next).toMatchObject({ enemy: 24, hp: 8, bell: 0 });
  expect(plan(bell, { hero: "snack", buddy: "flame" })).toContain(
    "Snack: You get 3 ♥   1: The bell loses 3 ♥",
  );
});

it("keeps the basket visible for liftIn and opens the full frame for Guard only on a real win", () => {
  const style = { setProperty: vi.fn() };
  const canvas = {
    clientWidth: 0,
    dataset: {},
    parentElement: { style },
  } as unknown as HTMLCanvasElement;
  drawRamp(
    scene(fresh(), { mode: "scene", inFight: false, line: "liftIn" }),
    canvas,
  );
  expect(canvas.dataset.beat).toBe("basket");
  for (const [beat, title] of [
    ["lower", "The basket's going down"],
    ["power", "The wheel's turning"],
    ["hoist", "Here comes Crumb!"],
  ] as const)
    expect(plan(fresh(), { mode: "busy", rescueMotion: { beat } })).toContain(
      title,
    );
  const state = {
    mode: "busy",
    rescueMotion: { beat: "guard", u: 1 },
  } as const;
  drawRamp(scene(fresh(), state), canvas);
  expect(style.setProperty).toHaveBeenLastCalledWith("--open", "1");
  drawRamp(scene({ ...fresh(), outcome: "lost" }, state), canvas);
  expect(style.setProperty).toHaveBeenLastCalledWith("--open", "0");
});

it("keeps the bell locked through a body-only pair or repeated Guard", () => {
  let f = fresh();
  expect(f).toMatchObject({ hp: 10, max: 10, enemy: 24, bell: 3 });
  expect(() => pair(f)).toThrow();
  for (let i = 0; i < 4; i++) f = guard(f).next;
  expect(f).toEqual(fresh());
  expect(intent(f)).toBe(3);
  const bounced = pair(aimBrack(f, "boss"));
  expect(bounced).toMatchObject({
    hit: 0,
    bite: 0,
    hurt: 3,
    next: { hp: 7, enemy: 24, bell: 3 },
  });
  expect(needsRefill(bounced.next)).toBe(false);
  expect(() => flip(bounced.next, "spring")).toThrow();
  expect(pounce(bounced.next).next).toMatchObject({
    enemy: 22,
    hp: 5,
    bell: 0,
  });
});

for (const starter of ["fox", "turtle", "bat"] as const) {
  it(`keeps ${starter}'s special through an undo and opens for the ranger with Crumb first`, () => {
    const f = fresh("shell");
    const swapped = switchBrack(f, starter);
    expect(swapped.friend).toBe(starter);
    expect(switchBrack(reload(swapped), starter)).toEqual(f);
    const preview = pounce(f);
    expect(preview.arrows).toEqual([
      { source: "friend", target: "part", damage: 3 },
      { source: "ranger", target: "body", damage: 2 },
    ]);
    expect(pounce(f)).toEqual(preview);
    expect(f.enemy).toBe(24);
    const opened = preview.next;
    expect(opened).toMatchObject({
      enemy: 22,
      hp: 8,
      bell: 0,
      leap: false,
      aimed: true,
    });
    expect(needsRefill(opened)).toBe(true);
    expect(() => pair(opened)).toThrow();
    const charged = flip(opened, "spring");
    const first = pair(switchBrack(charged, starter)).next;
    expect(first).toMatchObject({
      friend: starter,
      leap: true,
      enemy: 15,
      hp: 8,
    });
    const back = switchBrack(first, starter);
    expect(back).toMatchObject({ friend: "pup", leap: false });
    expect(guard(pair(back).next).next.outcome).toBe("won");
  });

  for (const route of ["spring", "mirror"] as const) {
    it(`also wins with both at the bell, ${starter} and ${route}`, () => {
      const f = aimBrack(switchBrack(fresh(), starter), "bell");
      const open = pair(f);
      expect(open.arrows).toEqual([
        { source: "ranger", target: "part", damage: 2 },
        { source: "friend", target: "part", damage: 1 },
      ]);
      expect(open.next).toMatchObject({
        enemy: 24,
        bell: 0,
        hp: 8,
        aimed: false,
      });
      let charged = flip(open.next, route);
      expect(() => pair(charged)).toThrow();
      expect(() => aimBrack(charged, "bell")).toThrow();
      charged = aimBrack(charged, "boss");
      expect(reflecting(charged)).toBe(false);
      const turns = route === "spring" ? 3 : 4;
      for (let i = 0; i < turns; i++) {
        expect(rushing(charged)).toBe(false);
        charged = pair(charged).next;
      }
      expect(charged.enemy).toBe(10);
      expect(rushing(charged)).toBe(true);
      expect(guard(charged)).toMatchObject({
        reflect: route === "mirror",
        block: 5,
        hurt: 0,
        next: { hp: 4, enemy: route === "mirror" ? 4 : 7, outcome: "won" },
      });
    });
  }
}

it("seven and three light Springboard once, two sparks hit Brack and Shell catches one reply", () => {
  const t = rescueTask(2, "spring", "mill", 7);
  expect(t.pair).toEqual([7, 5]);
  for (const i of [3, 0, 1]) transfer(t, i);
  enterDigit(t, 1);
  enterDigit(t, 2);
  checkTotal(t);
  const solved = evidence(t, "mill", 1);
  expect(solved).toMatchObject({
    outside: 2,
    total: 12,
    independent: true,
    strategy: true,
  });
  for (const pin of [undefined, "shell"] as const) {
    const f = flip(pounce(fresh(pin)).next, "spring", solved.outside);
    expect(f).toMatchObject({ enemy: 20, hp: 8, shield: pin ? 2 : 0 });
    expect(() => flip(reload(f), "spring")).toThrow();
    const first = pair(reload(f));
    expect(first).toMatchObject({
      hit: 4,
      bite: 1,
      hurt: pin ? 0 : 2,
      absorb: pin ? 2 : 0,
      next: { enemy: 15, hp: pin ? 8 : 6, shield: 0 },
    });
    const second = pair(first.next);
    expect(second).toMatchObject({
      hurt: 0,
      absorb: 0,
      next: { enemy: 10, hp: pin ? 8 : 6 },
    });
    const rush = reload(second.next);
    expect(intent(rush)).toBe(5);
    expect(guard(rush)).toMatchObject({
      block: 5,
      hurt: 0,
      arrows: [],
      next: { hp: pin ? 8 : 6, enemy: 7, outcome: "won" },
    });
  }
});

it("shows the actual bell miss cost, applies one reply through shields and never awards a pin for a miss", () => {
  const f = pounce(fresh("shell")).next;
  expect(brackMissCost(f)).toBe(2);
  expect(missedTurn(f)).toMatchObject({ hp: 6, shield: 0, round: f.round + 1 });
  const shielded = { ...f, shield: 1 };
  expect(brackMissCost(shielded)).toBe(1);
  const missed = missedTurn(shielded);
  expect(missed).toMatchObject({ hp: 7, shield: 0 });
  expect(flip(missed, "mirror")).toMatchObject({ hp: 7, shield: 4 });
  expect(missedTurn({ ...f, hp: 1 })).toMatchObject({ hp: 0, outcome: "lost" });
});

it("repeats a five-heart rush until Guard, or restores a full retry and one earned refill", () => {
  const f = flip(pounce(fresh("shell")).next, "spring");
  const warning = pair(pair(f).next).next;
  const ignored = pair(warning);
  expect(ignored).toMatchObject({
    hit: 0,
    bite: 0,
    hurt: 5,
    next: { hp: 3, enemy: 10 },
  });
  expect(intent(ignored.next)).toBe(5);
  expect(guard(ignored.next).next.outcome).toBe("won");
  expect(pair({ ...warning, shield: 2 })).toMatchObject({ hurt: 3, absorb: 2 });
  expect(guard({ ...warning, shield: 2 }).next.shield).toBe(2);
  const lost = pair(ignored.next).next;
  expect(lost.outcome).toBe("lost");
  const again = retry(reload(lost));
  expect(again).toMatchObject({
    hp: 10,
    enemy: 24,
    bell: 3,
    shield: 0,
    earned: "spring",
    snack: true,
  });
  const earned = pounce(again).next;
  expect(earned).toMatchObject({
    hp: 8,
    enemy: 20,
    route: "spring",
    shield: 2,
  });
  expect(pair(earned).next).toMatchObject({ hp: 8, enemy: 15, shield: 0 });
  expect(() => flip(earned, "spring")).toThrow();
});

it("resumes the old Brack with exact hearts, shields and food even below the new rush threshold", () => {
  const old: Fight = {
    hp: 2,
    max: 10,
    enemy: 4,
    shield: 1,
    round: 7,
    snack: false,
    leap: false,
    boss: true,
    bell: 0,
    aimBell: false,
    friend: "turtle",
    switched: true,
    reflected: false,
    route: "mirror",
  };
  const resumed = reload(old);
  expect(resumed).toMatchObject({
    hp: 2,
    enemy: 4,
    shield: 1,
    snack: false,
    friend: "turtle",
  });
  expect(rushing(resumed)).toBe(true);
  expect(guard(resumed).next).toMatchObject({
    hp: 2,
    shield: 1,
    enemy: 1,
    outcome: "won",
  });
  expect(reload(resumed)).toEqual(resumed);
});

it("shows Shell on just the first shielded hit even when Mirror supplies two more", () => {
  const charged = flip(pounce(fresh("shell")).next, "mirror", 2);
  expect(charged.shield).toBe(4);
  const first = pair(reload(guard(charged).next));
  expect(first).toMatchObject({ absorb: 2, shell: true, next: { shield: 2 } });
  expect(pair(reload(first.next))).toMatchObject({
    absorb: 2,
    shell: false,
    next: { shield: 0 },
  });
});

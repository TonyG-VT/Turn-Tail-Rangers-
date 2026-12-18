import { expect, it, vi } from "vitest";
import {
  aimBrack,
  bellCue,
  brackMissCost,
  flip,
  intent,
  lossCue,
  missRisk,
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
import {
  attempt,
  award,
  boardAction,
  chapterTask,
  type MathAttempt,
} from "../src/gloveLesson";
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
const bounce = (f: Fight) => pair(aimBrack(f, "boss")).next;
const lastBell = (f: Fight) =>
  pair(pair(aimBrack(bounce(f), "bell")).next).next;
const open = (f: Fight) => pounce(lastBell(f)).next;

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

it("reveals the bell only after a bounce, with no blocked-hit spoilers even before Go", () => {
  expect(plan(fresh())).toContain("Tap Brack to aim");
  const body = aimBrack(fresh(), "boss");
  for (const page of [
    plan(fresh()),
    plan(body),
    plan(body, { hero: "strike", buddy: "bite" }),
    plan(switchBrack(body, "bat"), { hero: "strike", buddy: "flame" }),
  ]) {
    expect(page).not.toMatch(/bell|pounce|bounc|Brack loses 0/i);
  }
  expect(plan(body)).toContain("Your hearts are full");
  const revealed = bounce(fresh());
  expect(plan(revealed)).toContain('data-act="target:bell"');
  expect(plan(revealed)).toContain('data-act="petTarget:bell"');
  expect(plan(revealed)).not.toContain("Knocks the bell down");
  expect(plan(aimBrack(revealed, "bell"))).toContain(
    "Strike<small>The bell loses 2 ♥",
  );
  const split = aimBrack(aimBrack(lastBell(fresh()), "boss"), "bell", true);
  expect(plan(split, { hero: "strike" })).toContain(
    "Now pick your friend's move",
  );
  const ready = plan(split, { hero: "strike", buddy: "flame" });
  expect(ready).toContain("Strike<small>Brack loses 2 ♥");
  expect(ready).toContain("1: The bell loses 3 ♥   2: Brack loses 2 ♥");
  expect(ready).toContain("Brack's next hit: 1 ♥");
  const refill = plan(open(fresh()), { mode: "choose" });
  expect(refill).toContain(
    "Your extra sparks hit Brack. Strike hits him for 4 ♥.",
  );
  expect(refill).toContain(
    "Your extra sparks turn into shields. Strike hits him for 3 ♥.",
  );
});

it("explains Pounce as soon as it appears and caps its hit at the bell's remaining hearts", () => {
  const revealed = bounce(fresh());
  expect(plan(revealed)).toContain("Pounce<small>The bell loses 3 ♥");
  expect(plan({ ...revealed, bell: 1 })).toContain("Pounce<small>The bell loses 1 ♥");
  expect(plan(pounce(revealed).next)).toContain("Pounce<small>Already used");
  expect(plan(flip(open(fresh()), "spring"))).toContain("Pounce<small>The bell's already down");
});

it("explains the charge limit on Nip and the numbered preview after Strike", () => {
  const f = { ...open(fresh()), enemy: 12, refillPaused: true };
  expect(pair(f).next.enemy).toBe(10);
  expect(plan(f, { hero: "strike" })).toContain("Nip<small>Brack keeps 10 ♥ for his charge.");
  const ready = plan(f, { hero: "strike", buddy: "bite" });
  expect(ready).toContain("1: Brack loses 2 ♥   2: Brack keeps 10 ♥ for his charge.");
  expect(ready).not.toContain("Brack loses 0");
  expect(plan(f, { hero: "snack" })).toContain("Nip<small>Brack loses 1 ♥");
});

it("keeps the current threat at 15 hearts until a full plan, and only warns after the scrape", () => {
  const full = flip(open(fresh("shell")), "spring");
  expect(plan(full)).toContain("Brack's next hit: 1 ♥");
  expect(plan(full)).not.toContain('data-act="target:bell"');
  expect(plan({ ...full, shield: 1 })).toContain("Your shields block his hit");
  const at15 = pair(full).next;
  expect(at15.enemy).toBe(15);
  for (const state of [{}, { hero: "strike" }, { buddy: "bite" }] as const) {
    const card = plan(at15, state);
    expect(card).toContain("Brack's next hit: 1 ♥");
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
  const f = flip(open(fresh()), "spring");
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
  const f = flip(open(fresh()), "spring");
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
  const bell = aimBrack({ ...bounce(fresh()), hp: 7 }, "bell");
  const hit = resolve(bell, "snack", "flame");
  expect(hit.arrows).toEqual([{ source: "friend", target: "part", damage: 3 }]);
  expect(hit.next).toMatchObject({ enemy: 24, hp: 9, bell: 6 });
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

it("keeps the bell secret through Guard, then hints only after a bounced turn", () => {
  let f = fresh();
  expect(f).toMatchObject({ hp: 10, max: 10, enemy: 24, bell: 9 });
  expect(() => pair(f)).toThrow();
  for (let i = 0; i < 4; i++) f = guard(f).next;
  expect(f).toEqual(fresh());
  expect(intent(f)).toBe(2);
  expect(bellCue(f)).toBe("newplan");
  const bounced = pair(aimBrack(f, "boss"));
  expect(bounced).toMatchObject({
    hit: 0,
    bite: 0,
    bounced: true,
    hurt: 2,
    next: { hp: 8, enemy: 24, bell: 9, bounces: 1 },
  });
  expect(needsRefill(bounced.next)).toBe(false);
  expect(() => flip(bounced.next, "spring")).toThrow();
  expect(bellCue(reload(bounced.next))).toBe("bell");
  const stuck = bounce(bounced.next);
  expect(bellCue(stuck)).toBe("bellPounce");
  expect(bellCue(switchBrack(stuck, "bat"))).not.toBe("bellPounce");
  const progress = pounce(stuck);
  expect(progress).toMatchObject({
    bite: 3,
    hit: 0,
    hurt: 1,
    next: { enemy: 24, hp: 5, bell: 6, leap: false },
  });
  expect(needsRefill(progress.next)).toBe(false);
  expect(bellCue(progress.next)).toBe("again");
  expect(bellCue(pair(aimBrack(stuck, "bell")).next)).toBe("again");
  expect(() => pounce(progress.next)).toThrow();
});

for (const pin of [undefined, "shell"] as const) {
  it(`loses on body-only turn ${pin ? 5 : 4} with ${pin ?? "no pin"} and gives the last bell hint`, () => {
    let f = fresh(pin);
    for (const hp of pin ? [10, 8, 5, 2, 0] : [8, 6, 3, 0]) {
      expect(f.outcome).toBeUndefined();
      f = bounce(reload(f));
      expect(f).toMatchObject({ hp, bell: 9, enemy: 24 });
    }
    expect(f.outcome).toBe("lost");
    expect(lossCue(f)).toBe("lostBell");
    const again = retry(f);
    expect(bellCue(again)).toBe("bell");
    expect(again).toMatchObject({ bounces: 1, bell: 9, hp: 10 });
    expect(plan(again)).toContain('data-act="target:bell"');
    expect(plan(again)).toContain('data-act="flame"');
    expect(plan(again)).toContain("Pounce<small>The bell loses 3 ♥");
    expect(pounce(again).next).toMatchObject({ bell: 6, enemy: 24 });
    expect(bounce(again).hp).toBe(pin ? 10 : 8);
  });

  for (const attempts of [1, 2]) {
    it(`wins after ${attempts} bounced turns with ${pin ?? "no pin"} and three turns on the bell`, () => {
      let f = fresh(pin);
      for (let i = 0; i < attempts; i++) f = bounce(f);
      for (const bell of [6, 3]) {
        f = pair(aimBrack(f, "bell")).next;
        expect(f.bell).toBe(bell);
        expect(needsRefill(f)).toBe(false);
      }
      f = pounce(f).next;
      expect(f.bell).toBe(0);
      expect(needsRefill(f)).toBe(true);
      const charged = flip(f, "spring");
      const rush = pair(pair(charged).next).next;
      expect(rushing(rush)).toBe(true);
      expect(guard(rush).next).toMatchObject({
        outcome: "won",
        hp: 6 - 2 * attempts + (pin ? 2 : 0),
      });
    });
  }
}

it.each([
  // Bounces, shell, hearts at the question, after a miss and after a normal pair.
  [1, false, 5, 3, 2],
  [1, true, 7, 5, 4],
  [2, false, 3, 1, 0],
  [2, true, 5, 3, 2],
] as const)("charges the full cost of a miss after %i bounce(s), shell %s", (count, shell, ask, miss, reply) => {
  const f = fresh(shell ? "shell" : undefined);
  const board = open(count === 2 ? bounce(f) : f);
  expect(board.hp).toBe(ask);
  const wrong = missedTurn(board);
  expect(wrong.hp).toBe(miss);
  const ordinary = pair(wrong).next;
  expect(ordinary.hp).toBe(reply);
  if (!reply) {
    expect(ordinary.outcome).toBe("lost");
    return;
  }
  expect(needsRefill(ordinary)).toBe(true);
  const charged = flip(ordinary, "spring");
  const rush = pair(pair(charged).next).next;
  expect(rushing(rush)).toBe(true);
  expect(guard(rush).next).toMatchObject({ outcome: "won", hp: reply - 1 });
});

it("uses the final bell state on the loss card when the last hit drops it", () => {
  const lost = pair({ ...lastBell(fresh()), hp: 1 }).next;
  expect(lost).toMatchObject({ outcome: "lost", hp: 0, bell: 0 });
  expect(needsRefill(lost)).toBe(false);
  expect(lossCue(lost)).toBe("lostDrop");
  expect(lossCue(reload(lost))).toBe("lostDrop");
  expect(lossCue({ ...lost, route: "mirror" })).toBe("lostBoss");
});

for (const starter of ["fox", "turtle", "bat"] as const) {
  it(`keeps ${starter}'s special through an undo and opens for the ranger with Crumb first`, () => {
    const f = fresh("shell");
    const swapped = switchBrack(f, starter);
    expect(swapped.friend).toBe(starter);
    expect(switchBrack(reload(swapped), starter)).toEqual(f);
    const weakened = lastBell(f);
    const preview = pounce(weakened);
    expect(preview.arrows).toEqual([
      { source: "friend", target: "part", damage: 3 },
      { source: "ranger", target: "body", damage: 2 },
    ]);
    expect(pounce(weakened)).toEqual(preview);
    expect(f.enemy).toBe(24);
    const opened = preview.next;
    expect(opened).toMatchObject({
      enemy: 22,
      hp: 7,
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
      hp: 6,
    });
    const back = switchBrack(first, starter);
    expect(back).toMatchObject({ friend: "pup", leap: false });
    expect(guard(pair(back).next).next.outcome).toBe("won");
  });

  for (const route of ["spring", "mirror"] as const) {
    it(`also wins with both at the bell, ${starter} and ${route}`, () => {
      const f = switchBrack(aimBrack(bounce(bounce(fresh())), "bell"), starter);
      const dropped = pair(pair(pair(f).next).next);
      expect(dropped.arrows).toEqual([
        { source: "ranger", target: "part", damage: 2 },
        { source: "friend", target: "part", damage: 1 },
      ]);
      expect(dropped.next).toMatchObject({
        enemy: 24,
        bell: 0,
        hp: 3,
        aimed: false,
      });
      let charged = flip(dropped.next, route);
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
        next: {
          hp: route === "mirror" ? 2 : 1,
          enemy: route === "mirror" ? 4 : 7,
          outcome: "won",
        },
      });
    });
  }
}

it("a legacy seven and five draft lights Springboard once without refilling the pin", () => {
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
    const f = flip(open(fresh(pin)), "spring", solved.outside);
    const hp = pin ? 7 : 5;
    expect(f).toMatchObject({ enemy: 20, hp, shield: 0 });
    expect(() => flip(reload(f), "spring")).toThrow();
    const first = pair(reload(f));
    expect(first).toMatchObject({
      hit: 4,
      bite: 1,
      hurt: 1,
      absorb: 0,
      next: { enemy: 15, hp: hp - 1, shield: 0 },
    });
    const second = pair(first.next);
    expect(second).toMatchObject({
      hurt: 0,
      absorb: 0,
      next: { enemy: 10, hp: hp - 1 },
    });
    const rush = reload(second.next);
    expect(intent(rush)).toBe(5);
    expect(guard(rush)).toMatchObject({
      block: 5,
      hurt: 0,
      arrows: [],
      next: { hp: hp - 1, enemy: 7, outcome: "won" },
    });
  }
});

it.each(["spring", "mirror"] as const)(
  "keeps %s at the first board's strength across every retry and replay",
  (power) => {
    const misses: MathAttempt[] = [];
    const rows = [
      [7, 5, 12, 2],
      [9, 5, 14, 4],
      [8, 3, 11, 1],
      [8, 7, 15, 5],
      [9, 5, 14, 4],
    ];
    for (const [a, b, sum, outside] of rows) {
      const task = chapterTask(2, power, "ramp", 0, !misses.length, misses);
      const level = misses.length ? "S2" : "S3";
      expect(task).toMatchObject({
        pair: [a, b],
        boardLevel: level,
        support: level,
      });
      const wrong = structuredClone(task);
      boardAction(wrong, "digit:0");
      boardAction(wrong, "check");
      misses.push(attempt(wrong));
      if (level === "S2")
        for (let i = a; i < 10; i++) boardAction(task, "pile");
      for (const n of String(sum)) boardAction(task, "digit:" + n);
      boardAction(task, "check");
      const row = evidence(task, "ramp");
      expect(row).toMatchObject({
        outside,
        total: sum,
        independent: true,
        strategy: level === "S3" ? null : true,
      });
      const charged = flip(open(fresh()), power, award(task, row.outside));
      const expected = {
        route: power,
        earnedBonus: 2,
        enemy: power === "spring" ? 20 : 22,
        shield: power === "mirror" ? 2 : 0,
      };
      expect(charged).toMatchObject(expected);
      expect(pair(charged).hit).toBe(power === "spring" ? 4 : 3);
      const again = retry(reload({ ...charged, hp: 0, outcome: "lost" }));
      expect(open(again)).toMatchObject(expected);
    }
    expect(new Set(misses.map((m) => m.id)).size).toBe(rows.length);
  },
);

it("a Brack miss pays exactly once through shields, then a normal move reopens the offer", () => {
  const f = open(fresh("shell"));
  expect(brackMissCost(f)).toBe(2);
  expect(missedTurn(f)).toMatchObject({ hp: 5, shield: 0, round: f.round + 1 });
  const shielded = { ...f, shield: 1 };
  expect(brackMissCost(shielded)).toBe(1);
  const missed = reload(missedTurn(shielded));
  expect(missed).toMatchObject({ hp: 6, shield: 0 });
  expect(missed.earned).toBeUndefined();
  expect(missed.route).toBeUndefined();
  expect(needsRefill(missed)).toBe(false);
  expect(() => missedTurn(missed)).toThrow();
  expect(() => flip(missed, "mirror")).toThrow();
  for (const next of [pair(missed).next, guard(missed).next]) {
    expect(needsRefill(next)).toBe(true);
    expect(next.round).toBe(missed.round + 1);
    expect(flip(next, "mirror").shield).toBe(2);
  }
  const lost = missedTurn({ ...f, hp: 1 });
  expect(lost).toMatchObject({ hp: 0, outcome: "lost" });
  expect(lossCue(lost, true)).toBe("lostCharge2");
});

it("repeats a five-heart rush until Guard, or restores a full retry and one earned refill", () => {
  const f = flip(open(fresh("shell")), "spring");
  const warning = pair(pair(f).next).next;
  const ignored = pair(warning);
  expect(ignored).toMatchObject({
    hit: 0,
    bite: 0,
    hurt: 5,
    next: { hp: 1, enemy: 10 },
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
    bell: 9,
    shield: 0,
    earned: "spring",
    snack: true,
  });
  const earned = open(again);
  expect(earned).toMatchObject({
    hp: 7,
    enemy: 20,
    route: "spring",
    shield: 0,
  });
  expect(pair(earned).next).toMatchObject({ hp: 6, enemy: 15, shield: 0 });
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

it("preserves the shell through Guard, shields and dodge, spends it only once, then resets on retry", () => {
  const blocked = guard({ ...fresh("shell"), shield: 2 });
  expect(blocked).toMatchObject({
    shell: false,
    block: 2,
    next: { shield: 2 },
  });
  const shielded = pair(aimBrack(blocked.next, "boss"));
  expect(shielded).toMatchObject({
    absorb: 2,
    saved: 0,
    next: { hp: 10, shield: 0 },
  });
  const dodge = resolve(switchBrack(shielded.next, "bat"), "strike", "flame");
  expect(dodge).toMatchObject({ skip: true, saved: 0, next: { hp: 10 } });
  const first = pair(reload(dodge.next));
  expect(first).toMatchObject({
    absorb: 0,
    saved: 2,
    shell: true,
    hurt: 1,
    next: { hp: 9 },
  });
  const second = pair(reload(first.next));
  expect(second).toMatchObject({ hurt: 3, shell: false, next: { hp: 6 } });
  const lost = pair(pair(second.next).next).next;
  expect(bounce(retry(lost)).hp).toBe(10);
  expect(bounce(retry(lost, null)).hp).toBe(8);
});

it("uses a still-ready shell on a missed charge even after a reload", () => {
  const bat = switchBrack(
    aimBrack({ ...fresh("shell"), shield: 3 }, "boss"),
    "bat",
  );
  const dodged = resolve(bat, "strike", "flame").next;
  const bell = aimBrack(switchBrack(dodged, "bat"), "bell");
  const board = pounce(pair(pair(bell).next).next).next;
  expect(board).toMatchObject({ hp: 10, shellReady: true, shield: 0 });
  const charged = reload(flip(board, "spring"));
  expect(pair(charged)).toMatchObject({
    hurt: 0,
    saved: 1,
    next: { shellReady: false },
  });
  expect(missRisk(board)).toMatchObject({ hurt: 0, saved: 2, shell: true });
  const missed = missedTurn(reload(board));
  expect(missed).toMatchObject({ hp: 10, shellReady: false });
  expect(pair(missed).hurt).toBe(1);
});

it("keeps B9c's paid shell shields and never grants the same protection twice", () => {
  const old = {
    ...flip(open(fresh("shell")), "mirror"),
    bounces: undefined,
    shellReady: true,
    shield: 4,
  };
  const resumed = reload(old);
  expect(resumed).toMatchObject({
    shield: 4,
    shellReady: false,
    hp: old.hp,
    enemy: old.enemy,
  });
  expect(reload(resumed)).toEqual(resumed);
  expect(pair(resumed)).toMatchObject({
    absorb: 1,
    shell: false,
    next: { shield: 3 },
  });
});

it("resumes a B9c fight with the original partial bell and paid hearts intact", () => {
  const old = {
    ...aimBrack(fresh(), "bell"),
    bell: 2,
    hp: 7,
    round: 2,
    bounces: undefined,
  };
  const resumed = reload(old);
  expect(resumed).toMatchObject({ bell: 2, hp: 7, enemy: 24 });
  expect(plan(resumed)).toContain('data-act="target:bell"');
  expect(reload(resumed)).toEqual(resumed);
  expect(pair(resumed).next).toMatchObject({ bell: 0, enemy: 24, hp: 6 });
});

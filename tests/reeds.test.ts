import { expect, it } from "vitest";
import { openPool, outsideStones, stonePlay } from "../src/pool";
import {
  shownFight,
  arrive,
  atCreek,
  creekLine,
  enterReeds,
  pool,
  type Reeds,
} from "../src/reeds";

function play(state: Reeds, ...actions: string[]) {
  return actions.reduce(
    (r, action) =>
      action === "arrive" ? arrive(r, "turtle") : atCreek(r, action, "turtle"),
    state,
  );
}
const first = enterReeds(0);
const fight = play(first, "planks", "arrive", "arrive");
const pair = ["strike", "bite", "go", "arrive"];
const victory = play(fight, "leaf", ...pair, "swimmer", ...pair, ...pair);

it("draws both spots on entry and revealing or reloading does not draw again", () => {
  expect(enterReeds(0).spot).toBe(1);
  expect(enterReeds(1).spot).toBe(2);
  for (const seed of [0, 1]) {
    const r = enterReeds(seed);
    expect(r.seen).toBeUndefined();
    const revealed = play(JSON.parse(JSON.stringify(r)), "reveal");
    expect(revealed.spot).toBe(r.spot);
    expect(revealed.revealed).toBe(true);
    const lunge = play(revealed, "planks", "arrive");
    expect(lunge).toMatchObject({ phase: "lunge", seen: true, spot: r.spot });
    const decision = play(lunge, "arrive");
    expect(decision.fight).toMatchObject({
      round: 1,
      hp: 10,
      enemy: 5,
      leaf: 3,
    });
    expect(play(decision, "go", "bite", "strike", "go")).toBe(decision);
  }
});

it.each([4, 5, 6])("a forced %i lands, then escapes with no free pin", (die) => {
  for (const decision of [fight, play(fight, "swimmer", ...pair, "leaf", "strike")]) {
    const roll = atCreek(decision, "run", "turtle", { forcedRoll: die });
    expect(roll).toMatchObject({ phase: "roll", die, rolls: 1 });
    expect(creekLine(roll)).toBe("reedRoll");
    expect(creekLine(roll, 1)).toBe("reedAway");
    expect(play(roll, "go", "run", "guard")).toBe(roll);
    const r = play(structuredClone(roll), "arrive");
    expect(r).toMatchObject({ seen: true, spot: first.spot, phase: "pool" });
    expect(r.pins).toBeUndefined();
    expect(r.fight).toBeUndefined();
    expect(play(r, "planks", "arrive", "arrive")).toBe(r);
    expect(play(r, "rematch").fight?.hp).toBe(10);
    expect(play(r, "wheel", "follow").phase).toBe("crossing");
  }
});

it.each([1, 2, 3])("a forced %i costs one turn, then Run works again", (die) => {
  const chosen = play(fight, "swimmer", "strike", "flame");
  const roll = atCreek(chosen, "run", "turtle", { forcedRoll: die });
  expect(roll.fight?.hp).toBe(10);
  expect(creekLine(roll, 1)).toBe("reedCaught");
  const reply = play(structuredClone(roll), "arrive");
  expect(reply).toMatchObject({
    phase: "reply",
    reply: { arrows: [], splash: 2, hurt: 2, healed: 0 },
    fight: { hp: 8, leaf: 3, enemy: 5, round: 2, leap: true },
  });
  expect(play(reply, "run", "go")).toBe(reply);
  const next = play(structuredClone(reply), "arrive");
  expect(next.phase).toBe("fight");
  expect(next.move).toBeUndefined();
  expect(play(next, "go")).toBe(next);
  expect(play(next, "leaf", ...pair).fight?.leaf).toBe(0);
  expect(play(atCreek(next, "run", "turtle", { forcedRoll: 4 }), "arrive").phase).toBe("pool");
});

it("uses the run seed and saved attempt number independently of aim and reload", () => {
  const roll = (r: Reeds) => atCreek(r, "run", "fox", { seed: 2 });
  expect(roll(fight).die).toBe(1);
  const next = play(roll(play(fight, "leaf")), "arrive", "arrive");
  expect(roll(structuredClone(next))).toMatchObject({ rolls: 2, die: 5 });
  expect(roll(next)).toEqual(roll(structuredClone(next)));
});

it("a failed Run spends shields first, can exhaust hearts and cannot run after losing", () => {
  const f = { ...fight.fight!, shield: 1, hp: 1 };
  const roll = atCreek({ ...fight, fight: f }, "run", "turtle", { forcedRoll: 1 });
  const lost = play(roll, "arrive", "arrive");
  expect(lost.reply).toMatchObject({ absorb: 1, hurt: 1 });
  expect(lost.fight).toMatchObject({ hp: 0, outcome: "lost" });
  expect(play(lost, "run")).toBe(lost);
  expect(play(lost, "retry", "run").rolls).toBe(2);
});

it("the high path and escape both allow a peaceful seal and one shell pin", () => {
  for (const r of [play(first, "high", "arrive"), play(fight, "run", "arrive")]) {
    expect(r.phase).toBe("pool");
    expect(play(r, "stone", "invite", "wear")).toBe(r);
    expect(play(r, "book", "invite").invited).toBeFalsy();
    const three = play(r, "tilt", "digit3", "check", "arrive");
    expect(three.pins).toBeUndefined();
    expect(three.mark).toBeUndefined();
    expect(pool(three).sealed).toBe(false);
    expect(creekLine(three)).toBe("poolKeep");
    const sealed = play(three, "arrive", "wheel", "pool", "digit4", "check", "arrive", "arrive");
    expect(pool(sealed)).toMatchObject({
      total: 10,
      spurting: false,
      sealed: true,
    });
    expect(sealed).toMatchObject({
      pins: "repair",
      phase: "pins",
      mark: "turtle",
    });
    const back = play(sealed, "pool", "stone", "tilt", "book", "pool");
    expect(back.phase).toBe("pool");
    expect(back.fitted).toBe(4);
    expect(back.pins).toBe("repair");
  }
});

it("the shell pin stays on through a repair, a late invitation and a dive", () => {
  expect(victory).toMatchObject({
    phase: "pins",
    pins: "fight",
    fight: { hp: 6 },
  });
  expect(victory.mark).toBeUndefined();
  expect(play(victory, "hook", "strap")).toBe(victory);
  expect(victory.worn).toBeUndefined();
  const gear = play(victory, "wear");
  expect(creekLine(gear)).toBe("pinWear");
  const sealed = play(
    gear,
    "pool",
    "tilt",
    "digit4",
    "check",
    "arrive",
    "arrive",
  );
  expect(sealed).toMatchObject({
    phase: "pool",
    pins: "fight",
    mark: "turtle",
    worn: "shell",
  });
  const book = play(sealed, "book", "pool", "wheel", "pool", "book");
  expect(play(book, "dive")).toBe(book);
  const friend = play(book, "invite", "arrive", "dive");
  expect(pool(friend).coins).toBe(25);
  expect(play(friend, "dive", "invite")).toBe(friend);
  expect(play(friend, "wheel")).toMatchObject({
    worn: "shell",
    invited: true,
  });
});

it("resume carries the paid turn, survives a failed attempt and holds separate aim", () => {
  const split = play(fight, "leaf", "split", "swimmer");
  expect(split.fight).toMatchObject({
    target: "leaf",
    friendTarget: "swimmer",
  });
  const paid = play(split, "strike", "bite", "go");
  expect(paid.reply?.healed).toBe(1);
  expect(creekLine(paid)).not.toBe("reedHeal");
  expect(play(paid, "go", "run")).toBe(paid);
  const restored = play(JSON.parse(JSON.stringify(paid)), "arrive");
  expect(restored.fight).toMatchObject({ hp: 8, round: 2, enemy: 5, leaf: 1 });
  const lost = play(
    fight,
    "swimmer",
    ...pair,
    ...pair,
    ...pair,
    ...pair,
    ...pair,
  );
  expect(lost.fight?.outcome).toBe("lost");
  const retry = play(lost, "retry");
  expect(retry.fight).toMatchObject({ hp: 10, leaf: 3, enemy: 5, losses: 1 });
  expect(retry.spot).toBe(fight.spot);
});

it("demonstrates the winning moves on a copy after two losses", () => {
  const miss = ["swimmer", ...pair, ...pair, ...pair, ...pair, ...pair];
  const once = play(fight, ...miss);
  expect(play(once, "example")).toBe(once);
  const twice = play(once, "retry", ...miss);
  let example = twice;
  for (const hp of [10, 8, 6]) {
    example = play(example, "example");
    expect(shownFight(example)).toMatchObject({
      hp,
      target: hp === 10 ? "leaf" : "swimmer",
    });
    expect(example.fight).toEqual(twice.fight);
    expect(example.pins).toBeUndefined();
  }
  expect(play(example, "retry").fight).toMatchObject({
    hp: 10,
    leaf: 3,
    enemy: 5,
  });
});

it("a second dive finds an empty cache", () => {
  const full = play(
    victory,
    "pool",
    "tilt",
    "digit4",
    "check",
    "arrive",
    "arrive",
  );
  const dive = play(full, "book", "invite", "arrive", "dive");
  expect(dive.diveResult).toBe("coins");
  const again = play(dive, "pool", "book", "dive");
  expect(again.diveResult).toBe("empty");
  expect(pool(again).coins).toBe(25);
});

const atPool = play(first, "high", "arrive");
const plain = play(atPool, "tilt");
const supported = atCreek(atPool, "tilt", "turtle", { lastAlone: false });

it("checks the typed number against the six original stones, with a capped overflow", () => {
  expect(atCreek(atPool, "tilt", "turtle", { lastAlone: true })).toEqual(plain);
  expect(plain.board?.level).toBe("M2");
  expect(play(plain, "stone", "check", "erase")).toBe(plain);
  expect(play(plain, "digit0", "digit4", "digit5", "digit7", "erase").board?.digits).toBe("4");
  for (const n of [0, 1, 2, 3, 4, 5, 6, 7, 10, 16, 99]) {
    const digits = [...String(n)].map((x) => "digit" + x);
    const moving = play(plain, ...digits, "check");
    expect(moving.phase).toBe("stones");
    expect(play(moving, "digit4", "check", "help", "wheel")).toBe(moving);
    const trace = stonePlay(moving.board!);
    expect(trace.add).toHaveLength(Math.min(n, 4));
    expect(trace.overflow).toBe(n > 4);
    const checked = play(structuredClone(moving), "arrive");
    expect(checked.board).toMatchObject({ answers: [n], solved: n === 4, alone: n === 4 });
    if (n === 4) {
      expect(checked).toMatchObject({ phase: "fixed", pins: "repair", mark: "turtle" });
      expect(creekLine(checked)).toBe("poolFixed");
      const back = play(checked, "arrive", "pool");
      expect(play(back, "check", "undo0", "stone")).toBe(back);
      expect(creekLine(back)).toBe("poolInvite");
    } else {
      expect(checked.miss).toBe(n < 4 ? "short" : "over");
      const hint = n === 3 ? "poolKeep" : [5, 6, 10, 16].includes(n)
        ? "poolCount" : n < 4 ? "poolShort2" : "poolOver2";
      expect(creekLine(checked)).toBe(hint);
      expect(checked.mark).toBeUndefined();
      expect(checked.pins).toBeUndefined();
      expect(play(checked, "arrive").board).toMatchObject({ digits: "", placed: [] });
    }
  }
});

it("gives Help after two misses and counts all four from six after practice", () => {
  const miss = ["digit3", "check", "arrive", "arrive"];
  const spots = play(plain, ...miss, ...miss);
  expect(creekLine(spots)).toBe("poolSpots");
  expect(play(spots, "stone")).toBe(spots);
  const two = play(spots, "help", "stone", "stone", "stone", "undo1");
  expect(two.board?.placed).toEqual([0, 2]);
  const wrong = play(two, "digit2", "check");
  expect(stonePlay(wrong.board!).keep).toEqual([]);
  const restored = play(structuredClone(wrong), "arrive", "arrive");
  expect(restored.board?.placed).toEqual([0, 2]);
  const replay = play(restored, "help");
  expect(stonePlay(replay.board!)).toMatchObject({ keep: [], add: [0, 1, 2, 3] });
  expect(play(replay, "undo0", "stone", "check")).toBe(replay);
  const filled = play(replay, "arrive");
  expect(creekLine(filled)).toBe("poolHowMany");
  expect(play(filled, "stone", "check")).toBe(filled);
  expect(filled.mark).toBeUndefined();
  expect(play(filled, "digit4", "check", "arrive").board).toMatchObject({
    answers: [3, 3, 2, 4], help: ["poolSpots", "poolPlace", "poolTogether"],
    alone: false, solved: true,
  });
});

it("offers practice right away at M1 and skips hints about gaps if full", () => {
  const two = play(supported, "stone", "stone", "undo0", "stone");
  expect(two.board?.level).toBe("M1");
  expect(creekLine(play(two, "help"))).toBe("poolSpots");
  const together = play(two, "help", "help");
  expect(creekLine(together)).toBe("poolTogether");
  expect([0, 350, 560, 1300, 2000, 2600].map((ms) =>
    outsideStones(together.board!, ms))).toEqual([3, 5, 4, 3, 2, 1]);
  const full = play(two, "stone", "stone");
  expect(play(full, "check", "stone")).toBe(full);
  expect(creekLine(play(full, "help"))).toBe("poolTogether");
  const correct = play(two, "digit4", "check");
  expect(stonePlay(correct.board!)).toMatchObject({ keep: [1, 0], add: [2, 3] });
  expect(play(correct, "arrive").board?.alone).toBe(true);
});

it("distinguishes a B6 repair from four stones pending Check on resume", () => {
  const old: Reeds = {
    ...first,
    phase: "pool",
    fitted: 4,
    tilted: true,
    mark: "turtle",
    pins: "repair",
  };
  expect(pool(old).sealed).toBe(true);
  expect(play(old, "undo", "stone", "check")).toBe(old);
  const resumed = openPool({ ...old, mark: undefined, pins: undefined });
  expect(pool(resumed).sealed).toBe(false);
  expect(play(resumed, "check")).toBe(resumed);
  expect(play(resumed, "digit4", "check", "arrive", "arrive").phase).toBe("pins");
  const call = play(old, "book", "invite");
  expect(call.phase).toBe("call");
  expect(creekLine(call)).toBeUndefined();
  expect(play(call, "dive", "call", "invite")).toBe(call);
  expect(creekLine(play(call, "arrive"))).toBe("poolDive");
});

it("narrates the actual reply, including a partial heal and a win", () => {
  expect(creekLine(first)).toBe("reedMill");
  expect(creekLine(play(first, "planks", "arrive"))).toBe("reedJump");
  expect(creekLine(fight)).toBe("reedLunge");
  const full = play(fight, "swimmer", "strike", "bite", "go");
  expect(creekLine(full, 0.5)).toBeUndefined();
  expect(creekLine(full, 0.51)).toBe("reedHeal");
  expect(creekLine(play(full, "arrive", "leaf"))).toBe("reedFirst");
  const split = play(fight, "leaf", "split", "swimmer", "strike", "bite", "go");
  expect(creekLine(split, 1)).toBeUndefined();
  expect(creekLine(play(split, "arrive"))).toBe("reedFirst");
  const last = play(fight, "leaf", ...pair, "swimmer", ...pair);
  expect(creekLine(last)).toBe("again");
  const won = play(last, "strike", "bite", "go");
  expect(creekLine(won, 0.38)).toBeUndefined();
  expect(creekLine(won, 0.39)).toBe("reedWon");
  const miss = ["swimmer", ...pair, ...pair, ...pair, ...pair, ...pair];
  let lost = play(fight, ...miss, "retry", ...miss);
  expect(creekLine(lost)).toBe("reedLost");
  for (const id of ["reedShow1", "reedShow2", "reedShow3"]) {
    lost = play(lost, "example");
    expect(creekLine(lost)).toBe(id);
    expect(lost.fight?.outcome).toBe("lost");
  }
});

it("refuses a useless guard against the lone leaf bearer", () => {
  const sizzle = arrive(play(first, "planks", "arrive"), "fox");
  const alone = play(sizzle, "swimmer", "strike", "flame", "go", "arrive");
  expect(alone.fight).toMatchObject({ enemy: 0, leaf: 3 });
  expect(play(alone, "guard")).toBe(alone);
});

it("resumes a seeded creek roll once, with the original pin and face", () => {
  const pinned = { ...fight, fight: { ...fight.fight!, pin: "shell" as const, shellReady: true } };
  const roll = atCreek(pinned, "run", "turtle", { seed: 2 });
  const saved: Reeds = JSON.parse(JSON.stringify(roll));
  expect(saved).toMatchObject({ die: 1, rolls: 1, phase: "roll" });
  expect(atCreek(saved, "run", "turtle", { seed: 3 })).toBe(saved);
  const after = play(saved, "arrive", "arrive");
  expect(after.fight).toMatchObject({ hp: 10, shellReady: false, round: 2 });
  expect(play(after, "arrive").fight).toEqual(after.fight);
});

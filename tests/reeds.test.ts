import { expect, it } from "vitest";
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

it("one tap escapes before a decision or between turns and a rematch is optional", () => {
  for (const decision of [
    fight,
    play(fight, "swimmer", ...pair, "leaf", "strike"),
  ]) {
    const r = play(decision, "run");
    expect(r).toMatchObject({ seen: true, spot: first.spot, phase: "pool" });
    expect(r.pins).toBeUndefined();
    expect(r.fight).toBeUndefined();
    expect(play(r, "planks", "arrive", "arrive")).toBe(r);
    expect(play(r, "rematch").fight?.hp).toBe(10);
    expect(play(r, "wheel", "follow").phase).toBe("crossing");
  }
});

it("the signed high path and Run both allow a peaceful seal and a single pair of pins", () => {
  for (const r of [play(first, "high", "arrive"), play(fight, "run")]) {
    expect(r.phase).toBe("pool");
    expect(play(r, "stone", "invite", "wear")).toBe(r);
    expect(play(r, "book", "invite").invited).toBeFalsy();
    const three = play(r, "tilt", "stone", "stone", "stone");
    expect(three.pins).toBeUndefined();
    expect(three.mark).toBeUndefined();
    expect(pool(three)).toMatchObject({
      total: 9,
      spurting: true,
      sealed: false,
    });
    expect(creekLine(three)).toBe("poolSpurt");
    const sealed = play(three, "wheel", "pool", "stone", "check", "arrive");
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

it("battle pins stay on the strap through a repair, a late invitation and a dive", () => {
  expect(victory).toMatchObject({
    phase: "pins",
    pins: "fight",
    fight: { hp: 6 },
  });
  expect(victory.mark).toBeUndefined();
  const gear = play(victory, "strap");
  expect(gear.worn).toBeUndefined();
  expect(creekLine(gear)).toBe("pinShell");
  expect(creekLine(play(gear, "hook"))).toBe("pinHook");
  const sealed = play(
    gear,
    "hook",
    "wear",
    "pool",
    "tilt",
    "stone",
    "stone",
    "stone",
    "stone",
    "check",
    "arrive",
  );
  expect(sealed).toMatchObject({
    phase: "pool",
    pins: "fight",
    mark: "turtle",
    worn: "hook",
  });
  const book = play(sealed, "book", "pool", "wheel", "pool", "book");
  expect(play(book, "dive")).toBe(book);
  const friend = play(book, "invite", "arrive", "dive");
  expect(pool(friend).coins).toBe(25);
  expect(play(friend, "dive", "invite")).toBe(friend);
  expect(play(friend, "strap", "shell", "wear", "wheel")).toMatchObject({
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
    "stone",
    "stone",
    "stone",
    "stone",
    "check",
    "arrive",
  );
  const dive = play(full, "book", "invite", "arrive", "dive");
  expect(dive.diveResult).toBe("coins");
  const again = play(dive, "pool", "book", "dive");
  expect(again.diveResult).toBe("empty");
  expect(pool(again).coins).toBe(25);
});

it("keeps every stone count editable and pays only one checked solution", () => {
  const asking = play(first, "high", "arrive", "tilt");
  for (let n = 0; n <= 6; n++) {
    const state = play(asking, ...Array(n).fill("stone"));
    expect(state.fitted).toBe(n);
    expect(pool(state).sealed).toBe(false);
    expect(state.pins).toBeUndefined();
    expect(play(state, "book", "invite").invited).toBeFalsy();
    const checked = play(structuredClone(state), "check");
    if (n === 4) {
      expect(checked).toMatchObject({
        phase: "fixed",
        pins: "repair",
        mark: "turtle",
      });
      expect(creekLine(checked)).toBe("poolFixed");
      expect(play(checked, "undo", "check", "stone")).toBe(checked);
      const back = play(checked, "arrive", "pool");
      expect(play(back, "check", "undo", "stone")).toBe(back);
      expect(creekLine(back)).toBe("poolInvite");
    } else {
      expect(checked.miss).toBe(n < 4 ? "short" : "over");
      expect(creekLine(checked)).toBe(n < 4 ? "poolShort" : "poolOver");
      expect(checked.mark).toBeUndefined();
      expect(checked.pins).toBeUndefined();
      const edit = play(checked, n < 4 ? "stone" : "undo");
      expect(edit.miss).toBeUndefined();
      expect(edit.fitted).toBe(n + (n < 4 ? 1 : -1));
    }
  }
  expect(play(asking, "undo")).toBe(asking);
  expect(play(asking, ...Array(7).fill("stone")).fitted).toBe(6);
  expect(creekLine(play(asking, "stone", "undo"))).toBeUndefined();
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
  const before = play(
    first,
    "high",
    "arrive",
    "tilt",
    ...Array(4).fill("stone"),
  );
  const resumed = structuredClone(before);
  expect(pool(resumed).sealed).toBe(false);
  expect(play(resumed, "check", "arrive").phase).toBe("pins");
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

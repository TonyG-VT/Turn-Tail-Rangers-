import { describe, expect, it } from "vitest";
import type { FightMove, FightStart } from "../src/east/contract";
import { atSiding, enterSiding, sidingStart } from "../src/east/siding";
import { friendMoves, preview, resolveTurn, rollRun, type MineFight } from "../src/mining";
import { escapeDie } from "../src/reeds";

function start(encounter: FightStart["encounter"], changes: Partial<FightStart> = {}) {
  return preview({
    encounter, pair: ["claw", "fox"], grown: [], marks: {}, seed: 41,
    gear: { jacket: true, shell: "missing", magnet: true, lining: true, padding: false,
      trim: false, pass: false, snacks: 1, charms: 0 },
    ...changes,
  });
}
const accept = { move: "load", load: "accepted" } as const;
const miss = { move: "load", load: "missed" } as const;
const pinch = { move: "cart", friendMove: "pinch" };
const arm = (target: string) => ({ move: "cart", target, friendTarget: "main" });
const kinds = (f: MineFight) => f.detail.events.map(e => e.kind);
const reload = (f: MineFight): MineFight => JSON.parse(JSON.stringify(f));
const play = (f: MineFight, move: string) => resolveTurn(f, { move });

describe("the three worked routes", () => {
  for (const route of [
    { first: "plate", body: [18, 13, 10, 5, 0], clean: 4, missed: 2 },
    { first: "left", body: [35, 32, 27, 22, 17, 16, 10, 5, 2, 0], clean: 5, missed: 1 },
    { first: "right", body: [35, 30, 25, 20, 15, 14, 8, 3, 0], clean: 3, missed: 1 },
  ]) for (const wrong of [false, true]) {
    it(`${route.first} first, ${wrong ? "miss then defend" : "clean"}`, () => {
      const clatter = route.first === "plate";
      let f = start(clatter ? "clatter" : "foreman");
      expect(rollRun(f)).toBe(f);
      expect(play(f, "cart")).toBe(f);
      expect(f.cost).toBe(clatter ? 2 : 4);
      if (wrong) {
        const loss = preview(f, miss).cost;
        const hp = f.hp;
        f = resolveTurn(f, miss);
        expect(kinds(f)).toEqual(["close", "hit"]);
        expect(f).toMatchObject({ hp: hp - loss, charge: false, cost: 2,
          detail: { misses: 1, recovering: true, leftSpent: !clatter } });
        expect(f.cues).toEqual(["row71.1"]);
        expect(preview(reload(f))).toEqual(f);
        expect(resolveTurn(f, accept)).toBe(f);
        expect(resolveTurn(f, miss)).toBe(f);
        f = play(f, "guard");
        expect(f.detail.recovering).toBe(false);
      }
      f = resolveTurn(f, accept);
      expect(f.charge).toBe(true);
      expect(kinds(f)).toEqual(["close", "charge"]);
      expect(resolveTurn(f, accept)).toBe(f);
      const launch = clatter ? pinch : arm(route.first);
      const steps: FightMove[] = route.body.map((_, i) => {
        if (i === 0) return launch;
        if (i === (clatter ? 2 : 6)) return { move: "guard" };
        if (!clatter && i === 5) return { move: "reverse" };
        return { move: "strike" };
      });
      steps.forEach((move, i) => {
        const before = reload(f);
        const look = preview(f, move);
        expect(f).toEqual(before);
        f = resolveTurn(reload(f), move);
        expect(f.detail.events).toEqual(look.detail.forecast);
        expect(f.hp).toBe(before.hp - look.cost);
        expect(f.parts.main).toBe(route.body[i]);
        expect(f.charge).toBe(false);
        expect(resolveTurn(f, launch)).toBe(f);
        if (i === 0 && clatter) expect(kinds(f).slice(0, 2)).toEqual(["strip", "cart"]);
        if (i === 0 && !clatter) {
          expect(f.parts[route.first]).toBe(0);
          expect(f.parts[route.first === "left" ? "right" : "left"]).toBe(5);
          expect(f.detail.events[0]).toMatchObject({ kind: "cart", amount: 5 });
          expect(kinds(f).slice(1, 3)).toEqual(["open", "friend"]);
        }
        if (move.move === "reverse") {
          expect(f.signal).toBe("guard");
          expect(f.detail.shield).toBe(3);
        }
        if (move.move === "guard") {
          expect(kinds(f)).toEqual(["block", "counter"]);
          expect(f.signal).toBeUndefined();
        }
      });
      expect(f).toMatchObject({ hp: wrong ? route.missed : route.clean, outcome: "won" });
      expect(play(f, "strike")).toBe(f);
    });
  }
});

it("bounces off a closed plate, offers help and lets the rail lift it", () => {
  const f = play(resolveTurn(start("clatter"), accept), "cart");
  expect(f).toMatchObject({ hp: 8, parts: { main: 24, plate: 2 } });
  expect(kinds(f)).toEqual(["bounce", "hit"]);
  expect(play(f, "help").cues).toContain("row69.2");
  const lifted = play(f, "lift");
  expect(lifted.parts).toMatchObject({ plate: 0, main: 23 });
  expect(lifted.signal).toBe("rush");
  const missed = play(lifted, "strike");
  expect(missed).toMatchObject({ hp: 1, signal: "rush", parts: { main: 23 } });
  expect(kinds(play(missed, "guard"))).toEqual(["block", "counter"]);
});

it("lets the first bounce speak for itself, then says what gets past the armor", () => {
  for (const [enemy, pair, line] of [
    ["clatter", ["claw", "fox"], "row69.2"], ["clatter", ["turtle", "pup"], "row69.3"], ["foreman", ["claw", "fox"], "row69.5"],
  ] as const) {
    const first = play(start(enemy, { pair: [...pair] }), "strike");
    expect(kinds(first)).toContain("bounce");
    expect(first.cues).not.toContain(line);
    const second = play(first, "strike");
    expect(second.cues.at(-1)).toBe(line);
    // A turn without a bounce says nothing about the armor.
    expect(play(second, "guard").cues).not.toContain(line);
  }
});

it("keeps the Foreman closed until an arm breaks and does not redirect overflow", () => {
  const f = start("foreman");
  expect(play(f, "strike").parts.main).toBe(36);
  const both = resolveTurn(resolveTurn(f, accept), { move: "cart", target: "left", friendTarget: "left" });
  expect(both.parts).toMatchObject({ main: 36, left: 0, right: 5, plate: 2 });
  expect(both.exposed).toContain("main");
});

it("a grown starter crosses halfway early, and missing either signal holds it", () => {
  let f = start("foreman", { pair: ["fox", "claw"], grown: ["fox"],
    gear: { ...start("foreman").gear, shell: "worn" } });
  f = resolveTurn(resolveTurn(f, accept), arm("right"));
  expect(f.parts.main).toBe(34);
  f = resolveTurn(f, { move: "strike", friendMove: "flame" });
  expect(f.parts.main).toBe(26);
  f = play(play(f, "strike"), "strike");
  expect(f).toMatchObject({ signal: "reverse", detail: { stage: 2, leftSpent: false } });
  expect(kinds(f)).not.toContain("hit");
  const missed = play(f, "guard");
  expect(missed).toMatchObject({ hp: f.hp - 6, signal: "reverse", parts: f.parts });
  expect(play(missed, "reverse").signal).toBe("guard");
  const wound = play(reload(f), "reverse");
  const struck = play(wound, "strike");
  expect(struck).toMatchObject({ hp: wound.hp - 3, signal: "guard", parts: wound.parts });
  expect(kinds(play(struck, "guard"))).toEqual(["block", "counter"]);
});

it("allows one switch and undo, remembers spent moves, and applies growth only to its owner", () => {
  const f = start("clatter", { grown: ["fox"] });
  const switched = play(f, "switch");
  expect(play(switched, "switch")).toBe(switched);
  const back = play(switched, "undo");
  expect(back.detail.active).toBe("claw");
  const sent = resolveTurn(resolveTurn(back, accept), pinch);
  expect(sent.detail.specials).toContain("claw");
  const fox = play(sent, "switch");
  const leap = resolveTurn(fox, { move: "strike", friendMove: "flame" });
  expect(leap.parts.main).toBe(10);
  const claw = play(play(leap, "guard"), "switch");
  expect(friendMoves(claw)).toEqual(["basic"]);
  const hit = play(claw, "strike");
  expect(hit.parts.main).toBe(2);
  expect(friendMoves(play(hit, "switch"))).toEqual(["basic"]);
});

it("a three-mark hold prevents the right arm repairing the opened core", () => {
  const f = resolveTurn(start("foreman", { marks: { claw: 3 } }), accept);
  expect(friendMoves(f)).toContain("hold");
  const sent = resolveTurn(f, { ...arm("left"), friendMove: "hold" });
  expect(sent.parts.plate).toBe(0);
  expect(sent.detail.rightSpent).toBe(true);
  expect(friendMoves(sent)).not.toContain("hold");
});

it("spends the Shell only after shields, including partial and protected misses", () => {
  const gear: MineFight["gear"] = { ...start("clatter").gear, shell: "worn", charms: 1 };
  const partial = resolveTurn(start("clatter", { gear }), miss);
  expect(partial.detail.events.at(-1)).toMatchObject({ absorbed: 1, saved: 1, amount: 0 });
  expect(partial.cues).toContain("row67.3");
  expect(partial.gear.charms).toBe(0);
  expect(play(partial, "switch").detail.shellReady).toBe(false);
  const both = { ...gear, storedShield: true };
  const full = resolveTurn(start("clatter", { gear: both }), miss);
  expect(full).toMatchObject({ hp: 10, gear: { storedShield: false }, detail: { shellReady: true } });
  expect(play(full, "guard").detail.shellReady).toBe(true);
  const next = play(full, "strike");
  expect(next.detail.events.at(-1)).toMatchObject({ saved: 2, amount: 0 });
  expect(next.cues).toContain("row67.4");
  expect(play(next, "strike").hp).toBe(8);
  const off = start("clatter", { gear: { ...gear, shell: "off", charms: 0 } });
  expect(resolveTurn(off, miss).hp).toBe(8);
});

it("lets a dodge or three shields take the hit before a pin", () => {
  const gear = { ...start("wild").gear, shell: "worn" as const };
  const bat = start("wild", { gear, pair: ["bat", "turtle"] });
  const dodged = resolveTurn(bat, { move: "strike", friendMove: "dodge" });
  expect(kinds(dodged)).toContain("dodge");
  expect(dodged.detail.shellReady).toBe(true);
  const blocked = resolveTurn(play(bat, "switch"), { move: "strike", friendMove: "shield" });
  expect(blocked.detail).toMatchObject({ shield: 1, shellReady: true });
  expect(blocked.parts.main).toBe(3);
});

it("restores food and one earned launch through two losses", () => {
  let f = resolveTurn(start("clatter"), accept);
  for (let losses = 1; losses <= 2; losses++) {
    f = play(resolveTurn(f, pinch), "strike");
    expect(f.hp).toBe(6);
    f = play(f, "snack");
    expect(f).toMatchObject({ hp: 9, gear: { snacks: 0 } });
    f = play(play(f, "strike"), "strike");
    expect(f).toMatchObject({ outcome: "lost", hp: 0, gear: { snacks: 1 }, detail: { losses } });
    expect(play(f, "guard")).toBe(f);
    f = play(reload(f), "retry");
    expect(f).toMatchObject({ hp: 10, charge: true, parts: { main: 24, plate: 2 },
      detail: { specials: [], launched: false } });
    expect(resolveTurn(f, accept)).toBe(f);
  }
  const gear = { ...f.gear, berry: true, padding: true };
  const hurt = resolveTurn(start("foreman", { gear }), miss);
  expect(hurt.max).toBe(14);
  expect(play(hurt, "snack")).toMatchObject({ hp: 14, gear: { snacks: 1, berry: false } });
});

describe("the optional siding", () => {
  it("draws only after the ticket hall and remembers the spot, bypass and escape", () => {
    const fresh = sidingStart();
    const walk = { ticketHall: true, phase: "walk" as const, stopped: true, guided: false,
      helping: false, retrying: false, rescuing: false };
    for (const phase of ["cue", "ride", "load", "fight", "post"] as const)
      expect(enterSiding(fresh, 3, { ...walk, phase })).toBe(fresh);
    for (const key of ["ticketHall", "stopped", "guided", "helping", "retrying", "rescuing"] as const)
      expect(enterSiding(fresh, 3, { ...walk, [key]: !walk[key] })).toBe(fresh);
    const first = enterSiding(fresh, 3, walk);
    expect(first.spot).toBeDefined();
    expect(enterSiding(JSON.parse(JSON.stringify(first)), 999, walk)).toEqual(first);
    const away = atSiding(first, "leave");
    expect(enterSiding(away, 3, walk)).toBe(away);
    const second = enterSiding(atSiding(away, "localJob"), 3, walk);
    expect(second.draws).toBe(2);
    const twice = atSiding(atSiding(second, "leave"), "localJob");
    expect(enterSiding(twice, 3, walk)).toBe(twice);
    const escaped = atSiding(first, "escaped");
    expect(enterSiding(escaped, 3, walk)).toBe(escaped);
    expect(enterSiding(atSiding(escaped, "progressElsewhere"), 3, walk).draws).toBe(2);
    const won = atSiding(first, "won");
    expect(won.found).toBe(true);
    expect(enterSiding(won, 3, walk)).toBe(won);
  });

  it("allows two ordinary pairs with one reply and no load", () => {
    const f = start("wild");
    expect(resolveTurn(f, accept)).toBe(f);
    expect(play(play(f, "strike"), "strike")).toMatchObject({ hp: 8, outcome: "won" });
  });

  for (let face = 1; face <= 6; face++) it(`commits face ${face} once before playback`, () => {
    const seed = Array.from({ length: 100 }, (_, n) => n)
      .find(n => escapeDie("siding", n, 1) === face);
    expect(seed).toBeDefined();
    const f = start("wild", { seed });
    expect(preview(f, { move: "run" })).toMatchObject({ cost: 2, detail: { rolls: 0 } });
    expect(f.die).toBeUndefined();
    const rolled = rollRun(f);
    const saved = reload(rolled);
    expect(saved).toMatchObject({ die: face, hp: face < 4 ? 8 : 10,
      outcome: face < 4 ? "playing" : "escaped", detail: { rolls: 1 } });
    expect(kinds(saved)).toEqual(face < 4 ? ["roll", "hit"] : ["roll"]);
    expect(rollRun(saved)).toBe(saved);
    expect(play(saved, "strike")).toBe(saved);
    if (face < 4) {
      expect(play(saved, "continue").hp).toBe(8);
      const gear = { ...f.gear, shell: "worn" as const };
      const pinned = start("wild", { seed, gear });
      expect(pinned.cost).toBe(0);
      expect(rollRun(pinned)).toMatchObject({ hp: 10, detail: { shellReady: false } });
    }
  });
});

it("lets a child help the crawler peacefully without spending a turn or inviting it", () => {
  const f = start("wild");
  const care = {move:"care", load:"accepted"} as const;
  expect(resolveTurn(f, {move:"care", load:"missed"})).toBe(f);
  const helped = resolveTurn(f, care);
  expect(helped).toMatchObject({outcome:"repaired", hp:f.hp, charge:false, cues:[]});
  expect(kinds(helped)).toEqual(["care"]);
  expect(resolveTurn(helped, care)).toBe(helped);
  expect(atSiding(sidingStart(), "repaired").found).toBe(true);
  const story = start("clatter");
  expect(resolveTurn(story, care)).toBe(story);
});

it("keeps each aim independent across a switch and a saved load", () => {
  const attack = {move:"strike", target:"right", friendTarget:"left"};
  const aimed = resolveTurn(start("foreman"), attack);
  const charged = resolveTurn(play(reload(aimed), "switch"), accept);
  expect(charged.detail).toMatchObject({aim:"right", friendAim:"left", active:"fox"});
  expect(charged.parts).toMatchObject({left:4,right:3,main:36});
});

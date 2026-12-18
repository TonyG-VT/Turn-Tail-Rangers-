import { afterEach, expect, it, vi } from "vitest";
import checkpoints from "./fixtures/ch1DemoSaves.json";
import { enterReeds, pool } from "../src/reeds";
import type { Millbrook } from "../src/main";

// Each fixture is a home slot produced by that revision's Journey.save and
// saves.ts. The session name contains the build and git revision. Seeded
// anonymous runs start near the beat under test, with drawing/audio stubbed.
// Keep these snapshots independent of the current build's defaults.
vi.mock("phaser", () => ({
  default: {
    Game: class {},
    Scene: class {},
    Scale: {},
    Math: {
      Clamp: (n: number, lo: number, hi: number) =>
        Math.max(lo, Math.min(hi, n)),
    },
  },
}));
vi.mock("../src/openingStage", () => ({ cels: [] }));
vi.mock("../src/endingStage", () => ({
  EndingStage: class {
    paint() {}
  },
}));
vi.mock("../src/longwayStage", () => ({
  LongWayStage: class {
    paint() {}
  },
}));
vi.mock("../src/sound", () => ({
  image: (key: string) => key,
  url: (key: string) => key,
  preferences: { voice: false, effects: false, motion: true },
  sound: { hush: vi.fn(), step: vi.fn(), quietMusic: vi.fn(), fx: vi.fn(), unlock: vi.fn() },
}));

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

type Build = keyof typeof checkpoints;
async function resume(build: Build | (typeof checkpoints)[Build]) {
  // A cold boot must read the old bytes. Never reuse the memory fallback
  // written by the previous test or inject data directly into Journey.
  vi.resetModules();
  const record = typeof build === "string" ? checkpoints[build] : build;
  const slots = new Map([["beyond:home", JSON.stringify(record)]]);
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => slots.get(key) ?? null,
    setItem: (key: string, value: string) => slots.set(key, value),
  });
  vi.stubGlobal("location", { search: "" });
  vi.stubGlobal("innerWidth", 1280);
  vi.stubGlobal("innerHeight", 800);
  vi.stubGlobal("document", { hidden: false, querySelector: () => null });
  vi.stubGlobal(
    "Audio",
    class {
      pause() {}
    },
  );
  const Scene = (await import("../src/main")).Millbrook;
  const g = new Scene();
  const canvas = { dataset: {} as Record<string, string> };
  const root = {
    querySelector: (selector: string) => (selector === "canvas" ? canvas : {}),
  } as unknown as HTMLElement;
  Object.assign(g, {
    trail: {
      stationReady: vi.fn(() => true),
      tick: vi.fn(),
      start: vi.fn(),
      s: { review: [], reviewAt: [] },
    },
    ui: {
      fade: vi.fn(),
      announce: vi.fn(),
      toast: vi.fn(),
      clearToast: vi.fn(),
      render() {
        if (g.mode === "scene" && g.j.run.page === "victory")
          g.mountEnding(root);
        else if (g.ending) g.mountEnding(null);
      },
    },
    setArea(area: Millbrook["area"]) {
      g.area = area;
    },
    animate(_ms: number, _paint: unknown, end: () => void) {
      end();
    },
  });
  await g.j.boot();
  expect(g.j.available.home).toEqual(record);
  g.act("resume");
  expect(g.j.run.session).toBe(record.run.session);
  return { g, canvas };
}

it("B3 opening resumes at the ranger choice", async () => {
  const { g } = await resume("B3");
  expect(g.j.run.page).toBe("ranger");
  g.act("skin:1");
  expect(g.j.run).toMatchObject({ page: "starter", skin: 1 });
});

it("B5 retired latch sends the child to the beetle with the charm", async () => {
  const { g } = await resume("B5");
  expect(g.goal).toBe("battle");
  expect(g.line).toBe("ready");
  g.interact("battle");
  expect(g.line).toBe("aimBeetle");
  expect(g.fight).toMatchObject({ shield: 1, charm: true });
});

it("B5b resumes the opening aim without resetting the fight", async () => {
  const { g } = await resume("B5b");
  expect(g.mode).toBe("opening");
  expect(g.line).toBe("aimBeetle");
  g.act("aim");
  expect(g.fight).toMatchObject({ aimed: true, enemy: 18, shield: 1 });
  expect(g.line).toBe("intro");
});

it("B6 already awarded the fourth stone, so the pin is available", async () => {
  const { g } = await resume("B6");
  expect(g.j.run.reeds).toMatchObject({
    phase: "pins",
    fitted: 4,
    mark: "turtle",
  });
  expect(pool(g.j.run.reeds!).sealed).toBe(true);
  expect(g.j.run.reeds?.worn).toBeUndefined();
  g.act("brook:wear");
  expect(g.j.run.reeds?.worn).toBe("shell");
  g.j.restore("home");
  expect(g.j.run.reeds).toMatchObject({ pins: "repair", worn: "shell" });
});

it("an old hook on the strap leaves the shell in the Pack to put on and take off", async () => {
  const slot = structuredClone(checkpoints.B6);
  Object.assign(slot.run.reeds, {
    phase: "strap",
    invited: true,
    selected: "hook",
    worn: "hook",
  });
  slot.data.line = "pinHook";
  const { g } = await resume(slot);
  expect(g.j.run.reeds).toMatchObject({
    phase: "pool",
    pins: "repair",
    selected: "shell",
  });
  expect(g.j.run.reeds?.worn).toBeUndefined();
  expect(g.line).not.toBe("pinHook");

  const { Interface } = await import("../src/interface");
  const pack = Object.assign(Object.create(Interface.prototype), { g });
  const modal = { innerHTML: "", querySelector: () => null };
  Object.assign(document, {
    getElementById: (id: string) => (id === "modal" ? modal : {}),
    createElementNS: () => ({
      setAttribute() {},
      appendChild() {},
      outerHTML: "<svg/>",
    }),
  });
  pack.dialog("bag");
  expect(modal.innerHTML).toContain("Shell pin");
  expect(modal.innerHTML).not.toContain("Hook pin");
  expect(modal.innerHTML).toContain('data-act="shell:wear"');
  pack.click("shell:wear");
  expect(g.j.run.reeds?.worn).toBe("shell");
  expect(g.j.available.home.run.reeds.worn).toBe("shell");
  expect(modal.innerHTML).toContain('data-act="shell:remove"');
  pack.click("shell:remove");
  expect(g.j.run.reeds?.worn).toBeUndefined();
  expect(g.j.available.home.run.reeds.worn).toBeUndefined();
  expect(modal.innerHTML).toContain('data-act="shell:wear"');
});

it("a saved fight forgets the hook, keeps the paid turns and locks the Pack pin", async () => {
  const slot = structuredClone(checkpoints.B7);
  Object.assign(slot.run.reeds, { worn: "hook", selected: "hook" });
  Object.assign(slot.data.fight, { pin: "hook" });
  const { g } = await resume(slot);
  expect(g.mode).toBe("math");
  expect(g.fight.hp).toBe(slot.data.fight.hp);
  expect(g.fight.round).toBe(slot.data.fight.round);
  expect(g.fight.pin).toBeUndefined();
  expect(g.j.run.reeds?.worn).toBeUndefined();
  expect(g.j.setShellPin(true)).toBe(false);
  expect(g.j.run.reeds?.worn).toBeUndefined();
});

it("the Pack follows the current choice when returning to a lost fight", async () => {
  const { g } = await resume("B7b");
  expect(g.j.setShellPin(true)).toBe(true);
  g.j.boss();
  expect(g.fight.pin).toBe("shell");
  expect(g.j.setShellPin(false)).toBe(false);
  g.fight.outcome = "lost";
  g.mode = "lost";
  g.act("leave");
  expect(g.j.setShellPin(false)).toBe(true);
  g.j.boss();
  expect(g.fight.pin).toBeUndefined();
});

it("the Pack cannot equip an unearned pin or change it during a creek turn", async () => {
  const { g } = await resume("B6b");
  expect(g.j.setShellPin(true)).toBe(false);
  const r = g.j.run.reeds!;
  r.pins = "fight";
  for (const phase of ["lunge", "fight", "roll", "reply"] as const) {
    r.phase = phase;
    expect(g.j.setShellPin(true)).toBe(false);
    expect(r.worn).toBeUndefined();
  }
});

it.each(["demo", "preview"] as const)("shows a splash then an escape in %s", async slot => {
  const { g } = await resume("B6b");
  g.j.slot = slot;
  g.j.run.seed = 8;
  g.j.run.reeds = enterReeds(8);
  const finish = () => g.j.tickOuting(4000);
  g.act("brook:planks");
  finish();
  finish();
  g.act("brook:run");
  expect(g.j.run.reeds).toMatchObject({ phase: "roll", die: 1, rolls: 1 });
  finish();
  finish();
  expect(g.j.run.reeds?.fight).toMatchObject({ hp: 8, round: 2 });
  g.act("brook:run");
  expect(g.j.run.reeds).toMatchObject({ phase: "roll", die: 5, rolls: 2 });
  finish();
  expect(g.j.run.reeds?.phase).toBe("pool");
  expect(g.j.run.seed).toBe(8);
});

it("still honors an explicit face in Scene preview", async () => {
  const { g } = await resume("B6b");
  location.search = "?canvas&creekRoll=6";
  g.j.slot = "preview";
  g.j.run.reeds = enterReeds(8);
  g.act("brook:planks");
  g.j.tickOuting(4000);
  g.j.tickOuting(4000);
  g.act("brook:run");
  expect(g.j.run.reeds).toMatchObject({ phase: "roll", die: 6, rolls: 1 });
});

it("resumes a failed roll and its free hit once, ignoring preview overrides on home saves", async () => {
  const { g } = await resume("B6b");
  location.search = "?creekRoll=6";
  g.j.run.seed = 2;
  g.j.run.reeds = enterReeds(2);
  const finish = () => g.j.tickOuting(4000);
  g.act("brook:planks");
  finish();
  finish();
  g.act("brook:run");
  g.j.restore("home");
  expect(g.j.run.reeds).toMatchObject({ phase: "roll", die: 1, rolls: 1 });
  finish();
  g.j.restore("home");
  expect(g.j.run.reeds).toMatchObject({ phase: "reply", fight: { hp: 8 } });
  finish();
  expect(g.j.run.reeds?.fight).toMatchObject({ hp: 8, round: 2 });
  g.act("brook:run");
  expect(g.j.run.reeds).toMatchObject({ phase: "roll", die: 5, rolls: 2 });
  finish();
  expect(g.j.run.reeds?.phase).toBe("pool");
});

it("B6b keeps the four practice stones but needs a typed answer", async () => {
  const { g } = await resume("B6b");
  expect(g.j.run.reeds).toMatchObject({ phase: "pool", fitted: 4 });
  g.act("brook:check");
  expect(pool(g.j.run.reeds!).sealed).toBe(false);
  expect(g.j.run.reeds?.phase).toBe("pool");
  g.act("brook:digit4");
  g.act("brook:check");
  expect(g.j.run.reeds?.phase).toBe("stones");
  g.j.tickOuting(4000);
  expect(g.j.run.reeds).toMatchObject({ phase: "fixed", mark: "turtle" });
});

it("B7 keeps the unfinished bell refill and accepts its second digit", async () => {
  const { g } = await resume("B7");
  expect(g.mode).toBe("math");
  expect(g.fight).toMatchObject({ hp: 9, enemy: 22, bell: 0 });
  expect(g.j.run.task).toMatchObject({ digits: "1", moved: [0, 1, 2] });
  g.act("digit:2");
  g.act("check");
  expect(g.j.run.rows).toHaveLength(1);
  expect(g.j.run.rows[0]).toMatchObject({ total: 12, step: 2 });
});

it("B7b rescue fix resumes after the basket lands and asks the lift question", async () => {
  const { g } = await resume("B7b");
  expect(g.j.run.page).toBe("lift");
  expect(g.line).toBe("liftIn");
  g.advanceCue();
  expect(g.mode).toBe("math");
  expect(g.j.run.task).toMatchObject({ move: "lift", responses: [] });
});

it("B8 waits for Stoneback to brace the plank", async () => {
  const { g } = await resume("B8");
  expect(g.ending?.way.beat).toBe("tap");
  expect(g.ending?.way.plank).toBe(true);
  expect(g.ending?.way.act("brace")).toBe(true);
  expect(g.j.run.longWay).toEqual({ beat: "unfold", choice: "grow" });
});

it("B8b resumes after the brace and walks without asking twice", async () => {
  const { g } = await resume("B8b");
  expect(g.ending?.way.beat).toBe("ready");
  g.ending!.tick(performance.now() + 100);
  expect(g.j.run.longWay).toEqual({ beat: "walk", choice: "grow" });
});

it("B4c ending fix resumes the departing train and opens Eastbank", async () => {
  const { g, canvas } = await resume("B4c");
  expect(g.ending?.way.beat).toBe("trainOut");
  expect(canvas.dataset.shot).toBe("train");
  vi.spyOn(performance, "now").mockReturnValue(performance.now() + 8000);
  vi.mocked(g.trail.stationReady).mockReturnValueOnce(false);
  g.update(performance.now(), 16);
  expect(g.trail.start).not.toHaveBeenCalled();
  expect(g.ending).toBeDefined();
  g.update(performance.now(), 16);
  expect(g.trail.tick).toHaveBeenCalledExactlyOnceWith(0);
  expect(g.trail.start).toHaveBeenCalledWith("east");
  expect(g.j.run).toMatchObject({ page: "home", done: true });
});

it("changes Brack's recording only when starting another try", async () => {
  const { g } = await resume("B7");
  const { millbrookMusic } = await import("../src/music");
  expect(millbrookMusic(g)).toBe("boss");
  for (const next of ["boss-2", "boss"]) {
    const before = millbrookMusic(g);
    g.fight.outcome = "lost";
    g.mode = "lost";
    expect(millbrookMusic(g)).toBe(before);
    g.act("retry");
    expect(g.mode).toBe("plan");
    expect(millbrookMusic(g)).toBe(next);
    g.j.ask(2, "mirror");
    expect(g.mode).toBe("math");
    expect(millbrookMusic(g)).toBe(next);
  }
});

it.each(["Gate", "lift"])("plays through the %s board in the scene update", async (place) => {
  const gate = place === "Gate";
  const { g } = await resume(gate ? "B5b" : "B7b");
  const { sound } = await import("../src/sound");
  vi.mocked(sound.step).mockClear();
  Object.assign(g.ui, { rescueCanvas: {}, follow: vi.fn(), number: vi.fn() });
  g.sparks = vi.fn();
  const tick = () => {
    g.update(0, 16);
    expect(sound.step).toHaveBeenLastCalledWith(gate ? "battle-2" : "field");
  };
  if (gate) {
    g.fight.round = 2;
    g.show("choose", "choosePower");
  }
  tick();
  if (gate) g.act("mirror");
  else g.advanceCue();
  expect(g.mode).toBe("math");
  tick();
  g.act("spark:0");
  g.act("spark:1");
  if (gate) {
    g.act("spark:2");
    g.act("digit:3");
  } else {
    g.act("digit:1");
    g.act("digit:3");
  }
  tick();
  g.act("check");
  if (gate) g.j.tickBoard(2000);
  else g.act("releasePower");
  expect(g.mode).toBe(gate ? "plan" : "scene");
  tick();
  expect(sound.step).toHaveBeenCalledTimes(4);
});

it("continues the first walk saved by frozen B9c (36bce59) after choosing Whisk", async () => {
  const { g } = await resume("B9c");
  expect(g.mode).toBe("roam");
  expect(g.j.run).toMatchObject({ skin: 2, starter: "bat", done: false });
  expect(g.area).toBe("village");
  expect(g.j.run.seed).toBe(checkpoints.B9c.run.seed);
});

it("keeps the Pack off the ending and Lodge seal while leaving it on friend choices", async () => {
  const { g } = await resume("B6");
  const { Interface } = await import("../src/interface");
  const ui = Object.assign(Object.create(Interface.prototype), { g }) as InstanceType<typeof Interface>;
  g.mode = "scene";
  expect(g.j.run.reeds?.pins).toBeTruthy();
  for (const page of ["title", "story", "victory", "lodge", "home", "duel"] as const) {
    g.j.run.page = page;
    expect(ui.scenePack).toBe(false);
  }
  for (const page of ["pip", "crew"] as const) {
    g.j.run.page = page;
    expect(ui.scenePack).toBe(true);
  }
});

it("keeps Grow and shell controls together in both Packs between fights", async () => {
  const { g } = await resume("B6");
  g.act("brook:wear");
  const r = g.j.run;
  Object.assign(r, { page: "home", done: true, safe: true, lifted: true, starter: "turtle" });
  g.jacket = true;
  const { Trail } = await import("../src/trail");
  const trail = Object.assign(Object.create(Trail.prototype), {
    g, popup: "menu", lock: 0, timer: 0, draw: vi.fn(),
  });
  expect(trail.menuHTML()).toContain('data-x="grow"');
  expect(trail.menuHTML()).toContain('data-x="shell:remove"');
  trail.act("shell:remove");
  expect(r.reeds?.worn).toBeUndefined();
  expect(trail.menuHTML()).toContain('data-x="shell:wear"');
  trail.act("shell:wear");
  expect(r.reeds?.worn).toBe("shell");
  const { Interface } = await import("../src/interface");
  const pack = Object.assign(Object.create(Interface.prototype), { g });
  const modal = { innerHTML: "", querySelector: () => null };
  Object.assign(document, {
    getElementById: (id: string) => id === "modal" ? modal : {},
    createElementNS: () => ({ setAttribute() {}, appendChild() {}, outerHTML: "<svg/>" }),
  });
  pack.dialog("bag");
  expect(modal.innerHTML).toContain('data-act="grow"');
  expect(modal.innerHTML).toContain('data-act="shell:remove"');
  pack.click("shell:remove");
  expect(trail.menuHTML()).toContain('data-x="shell:wear"');
  expect(trail.menuHTML()).toContain('data-x="grow"');
});

it("carries the earned shell through a failed Run and Continue once, then resets per fight", async () => {
  const { g } = await resume("B6");
  const { millbrookMusic } = await import("../src/music");
  const { aim, opening, aimBrack, resolve } = await import("../src/battle");
  g.act("brook:wear");
  const r = g.j.run;
  expect(r.reeds).toMatchObject({ pins: "repair", worn: "shell" });
  // Revisit the reeds with the earned equipment and a losing roll.
  r.seed = 2;
  r.reeds = { ...r.reeds!, phase: "fork" };
  g.act("brook:planks");
  const advance = () => g.j.tickOuting(4000);
  advance();
  advance();
  expect(millbrookMusic(g)).toBe("battle-2");
  g.act("brook:run");
  expect(g.j.run.reeds).toMatchObject({ phase: "roll", die: 1 });
  expect(millbrookMusic(g)).toBe("battle-2");
  g.j.restore("home");
  advance();
  expect(g.j.run.reeds).toMatchObject({
    phase: "reply", reply: { shell: true, saved: 2, healed: 0, arrows: [] },
    fight: { hp: 10, shellReady: false, round: 2 },
  });
  expect(millbrookMusic(g)).toBe("battle-2");
  g.j.restore("home");
  advance();
  for (const id of ["leaf", "strike", "bite", "go"]) g.act("brook:" + id);
  expect(g.j.run.reeds?.fight?.hp).toBe(8);
  expect(millbrookMusic(g)).toBe("battle-2");
  g.j.boss();
  const bounce = resolve(aimBrack(g.fight, "boss"), "strike", "bite");
  expect(bounce).toMatchObject({ bounced: true, saved: 2, hurt: 0 });
  g.charm = false;
  g.enterBattle(true);
  expect(resolve(opening(aim(g.fight)), "strike", "bite"))
    .toMatchObject({ saved: 2, hurt: 0 });
});

it.each([[10000, "boss"], [10001, "boss-2"]] as const)(
  "chooses the first Brack recording from seed %i, then keeps it through Continue",
  async (seed, take) => {
    const {g} = await resume("B7b");
    g.j.run.seed = seed;
    g.j.boss();
    expect(g.j.brackTrack).toBe(take);
    g.j.restore("home");
    expect(g.j.brackTrack).toBe(take);
  },
);

async function eastStore() {
  vi.resetModules();
  const { createExpedition } = await import("../src/expedition");
  const { arriveEast } = await import("../src/east/restore");
  const storage = await import("../src/saves");
  const slots = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (id: string) => slots.get(id) ?? null,
    setItem: (id: string, json: string) => slots.set(id, json),
  });
  const base = structuredClone(checkpoints.B4c);
  const trip = createExpedition("turtle");
  Object.assign(trip, { map: "repair", step: 10, view: "world", coins: 64 });
  const run = { ...base.run, page: "home", done: true, expedition: trip } as import("../src/journey").Run;
  arriveEast(run, true);
  return { slots, storage, slot: { ...base, schema: 4, time: 100, run }, trip };
}

it("keeps a last good Eastbank copy and rejects an older action even with a later clock", async () => {
  const { storage, slots, slot, trip } = await eastStore();
  expect(storage.save("home", slot)).toBe(true);
  const old = structuredClone(slot);
  trip.east!.lastActionId++;
  trip.coins += 6;
  expect(storage.save("home", slot)).toBe(true);
  old.time = 500;
  expect(storage.save("home", old)).toBe(false);
  expect((await storage.load("home")).run.expedition.coins).toBe(70);
  expect(JSON.parse(slots.get("beyond:good:home")!).run.expedition.coins).toBe(64);
  slots.set("beyond:home", "{");
  vi.resetModules();
  const cold = await import("../src/saves");
  expect((await cold.load("home")).run.expedition.coins).toBe(64);
  expect(await cold.load("preview")).toBeUndefined();
});

it("honors the newer on-disk action over memory, and refuses future formats", async () => {
  const { storage, slots, slot, trip } = await eastStore();
  storage.save("home", slot);
  trip.east!.lastActionId = 5;
  slot.time--;
  slots.set("beyond:home", JSON.stringify(slot));
  expect((await storage.load("home")).run.expedition.east.lastActionId).toBe(5);
  const future = JSON.stringify({ ...slot, schema: 5 });
  slots.set("beyond:home", future);
  expect(await storage.load("home")).toBeUndefined();
  expect(storage.save("home", slot)).toBe(false);
  expect(slots.get("beyond:home")).toBe(future);
});

it("keeps a B10 paused ride and an unfinished fight with a draft at their saved actions", async () => {
  const { storage, slot, trip } = await eastStore();
  const { newRide } = await import("../src/rail");
  const { clash } = await import("../src/mining");
  const { work, question } = await import("../src/academy");
  const { arriveEast } = await import("../src/east/restore");
  delete trip.east;
  slot.schema = 3;
  Object.assign(trip, { step: 12, view: "ride", ride: newRide(2) });
  Object.assign(trip.ride!, { section: 1, pos: 600, bank: 4, turn: -1 });
  storage.save("home", slot);
  const riding = (await storage.load("home")).run;
  arriveEast(riding, true);
  expect(riding.expedition.ride).toMatchObject({ section: 1, pos: 600, bank: 4, turn: -1 });
  expect(riding.expedition.east.marks.turtle).toBe(10);
  delete trip.ride;
  Object.assign(trip, { step: 15, view: "school", map: "yard", clash: clash("clatter", "turtle", false) });
  trip.clash!.hp = 3;
  trip.clash!.specials = ["claw"];
  trip.work = work(question(4, "build", 46), "combat");
  trip.work.counts[0] = 4;
  slot.time++;
  storage.save("home", slot);
  const fighting = (await storage.load("home")).run;
  arriveEast(fighting, true);
  expect(fighting.expedition.work).toEqual(trip.work);
  expect(fighting.expedition.clash).toMatchObject({ hp: 3, specials: ["claw"] });
  expect(fighting.expedition.step).toBe(15);
});

it("locks the worn Shell on a ride, at a load, and during a fight, including B10 views", async () => {
  const { g } = await resume("B4c");
  const { createExpedition } = await import("../src/expedition");
  const { arriveEast } = await import("../src/east/restore");
  const r = g.j.run;
  r.reeds!.pins = "repair";
  r.reeds!.worn = "shell";
  r.page = "home";
  r.done = true;
  const s = r.expedition = createExpedition(r.starter);
  arriveEast(r, true);
  for (const [object, key] of [[s, "ride"], [s, "work"], [s.east, "ride"], [s.east, "job"], [s.east, "fight"]] as const) {
    Object.assign(object!, { [key]: {} });
    expect(g.j.setShellPin(false)).toBe(false);
    expect(r.reeds!.worn).toBe("shell");
    Reflect.deleteProperty(object!, key);
  }
  expect(g.j.canChangePin()).toBe(true);
});

import { afterEach, expect, it, vi } from "vitest";
import checkpoints from "./fixtures/ch1DemoSaves.json";
import { pool } from "../src/reeds";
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
  sound: { hush: vi.fn(), step: vi.fn(), fx: vi.fn() },
}));

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

async function resume(build: keyof typeof checkpoints) {
  // A cold boot must read the old bytes. Never reuse the memory fallback
  // written by the previous test or inject data directly into Journey.
  vi.resetModules();
  const record = checkpoints[build];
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
  g.act("brook:strap");
  expect(g.j.run.reeds?.phase).toBe("strap");
});

it("B6b creek fix keeps four stones pending Check", async () => {
  const { g } = await resume("B6b");
  expect(g.j.run.reeds).toMatchObject({ phase: "pool", fitted: 4 });
  expect(pool(g.j.run.reeds!).sealed).toBe(false);
  g.act("brook:check");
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
  if (gate) g.act("spark:2");
  else {
    g.act("digit:1");
    g.act("digit:3");
  }
  tick();
  g.act("check");
  if (!gate) g.act("releasePower");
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

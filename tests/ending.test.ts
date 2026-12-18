import { afterAll, beforeAll, expect, it, vi } from "vitest";
import sharp from "sharp";
import { millbrookMusic } from "../src/music";
import { rescueMarks } from "../src/rescue";
import { enterReeds } from "../src/reeds";
import { rampUI } from "../src/rescueUI";
import { aimBrack, flip, resolve, start } from "../src/battle";
import {
  arrival,
  bakeryVisible,
  endingFrame,
  endingLines,
  fenceAt,
  gateAt,
  latchAt,
  liftAt,
  stationAt,
  trainAt,
} from "../src/ending";
import { effects, trainVolume } from "../src/endingPlayer";
import { createExpedition, stops } from "../src/expedition";
import { Interface } from "../src/interface";
import { load, save } from "../src/saves";
import { gateRefill, rescueTask } from "../src/learning";
import { board, report, story } from "../src/screens";
import { preferences, sound } from "../src/sound";
import lines from "../src/lines.json";
import type { Millbrook } from "../src/main";

// Leave the game, its save reader and the ending clock running. Substitute
// only the browser, canvas and sound output.
vi.mock("phaser", () => ({
  default: {
    Game: class {},
    Scene: class {},
    Math: {
      Clamp: (n: number, a: number, b: number) => Math.min(b, Math.max(a, n)),
    },
    Scale: {},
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
    constructor(
      _root: unknown,
      private canvas: HTMLCanvasElement,
      _stage: unknown,
      _art: unknown,
      private way: import("../src/longway").LongWay,
      private act: (key: import("../src/longway").Input) => void,
    ) {}
    paint(elapsed: number) {
      const beat = this.way.beat;
      this.canvas.dataset.shot = beat;
      if (elapsed < 5) return;
      if (beat === "trace") this.act("traced");
      if (beat === "choice") this.act("grow");
      if (beat === "tap") this.act("brace");
      if (beat === "ovens" || beat === "beam") this.act("help");
    }
  },
}));
vi.mock("../src/sound", () => ({
  image: (key: string) => key,
  url: (key: string) => key,
  preferences: { motion: true, voice: true, effects: false },
  sound: {
    activated: true,
    hush: vi.fn(),
    momBark: vi.fn(),
    fx: vi.fn(),
    step: vi.fn(), quietMusic: vi.fn(),
    readAloud: vi.fn(),
  },
}));
const pileBounce = vi.fn();
let Scene: typeof Millbrook;
beforeAll(async () => {
  vi.stubGlobal("location", { search: "" });
  vi.stubGlobal("innerWidth", 1280);
  vi.stubGlobal("innerHeight", 800);
  vi.stubGlobal(
    "Audio",
    class {
      pause() {}
    },
  );
  vi.stubGlobal("document", {
    hidden: false,
    createElementNS: () => ({
      setAttribute() {},
      appendChild() {},
      outerHTML: "<svg/>",
    }),
    querySelector: (selector: string) =>
      selector === '[data-act="pile"]' ? { animate: pileBounce } :
      selector === "#float .voice" || selector === "#ui .voice" ? {} : null,
  });
  Scene = (await import("../src/main")).Millbrook;
});
afterAll(() => vi.unstubAllGlobals());

function game() {
  const g = new Scene();
  const canvas = { dataset: {} as Record<string, string> };
  const root = {
    querySelector: (sel: string) => (sel === "canvas" ? canvas : {}),
  };
  const spoken: string[] = [];
  Object.assign(g, {
    trail: {
      stationReady: vi.fn(() => true),
      tick: vi.fn(),
      start: vi.fn(),
      restore: vi.fn(),
    },
    ui: {
      fade: vi.fn(),
      toast: vi.fn(),
      clearToast: vi.fn(),
      announce: (id: string) => spoken.push(id),
      render() {
        if (g.j.run.page === "victory" && g.mode === "scene")
          g.mountEnding(root as unknown as HTMLElement);
        else if (g.ending) g.mountEnding(null);
      },
    },
    bug: { body: { setAngle: vi.fn() } },
    heroArt: { body: { setAngle: vi.fn() } },
    sparks: vi.fn(),
    setArea(area: Millbrook["area"]) {
      g.area = area;
    },
  });
  return { g, spoken, canvas };
}

const nellCues = ["nell", "nellBasket", "nellGate", "nellGlove"] as const;

it("replays each of Nell's four lines before the child takes her glove", () => {
  const { g, spoken } = game();
  const ui = Object.assign(Object.create(Interface.prototype), {
    g,
  }) as Interface;
  const speaker = { closest: () => null } as unknown as HTMLButtonElement;
  g.mode = "roam";
  g.interact("nell");
  for (const id of nellCues) {
    expect(g.mode).toBe("talk");
    expect(g.line).toBe(id);
    expect(g.glove).toBe(false);
    ui.read(speaker);
    expect(sound.readAloud).toHaveBeenLastCalledWith(id, speaker);
    g.act("next");
  }
  // A second button press must not equip twice or skip the explanation.
  g.talk();
  expect(g.glove).toBe(true);
  expect(g.line).toBe("gloveSparks");
  expect(spoken).toEqual([...nellCues, "gloveSparks"]);
});

// Reveal the bell with a bounce, soften it twice, then aim the ranger at
// Brack as Crumb knocks the last three hearts off the bell.
const bounce = ["target:boss", "strike", "bite", "go"];
const weakenBell = [
  "target:bell",
  "strike",
  "bite",
  "go",
  "strike",
  "bite",
  "go",
];
const pounce = ["target:boss", "strike", "flame", "go"];
const dropBell = [...bounce, ...weakenBell, ...pounce];

it("Pounce, Mirror and the wall Guard lead through the two hinges, Nell, the latch and train to Otto", () => {
  const { g, spoken, canvas } = game();
  g.j.run.recruit = true;
  g.j.page("brack");
  expect(story(g, "")).toContain("Brack's blocking the ramp!");
  g.act("face");
  expect(g.fight).toMatchObject({ hp: 10, boss: true, bell: 9 });
  for (const target of ["boss", "bell", "bell"] as const)
    g.fight = resolve(aimBrack(g.fight, target), "strike", "bite").next;
  const finalHit = resolve(
    aimBrack(aimBrack(g.fight, "boss"), "bell", true),
    "strike",
    "flame",
  ).next;
  expect(finalHit.bell).toBe(0);
  g.fight = flip(finalHit, "mirror", 2);
  for (let i = 0; i < 3; i++) g.fight = resolve(g.fight, "strike", "bite").next;
  g.fight = resolve(g.fight, "guard", "bite").next;
  expect(g.fight.outcome).toBe("won");
  g.afterTurn();
  expect(g.inFight).toBe(false);
  expect(g.j.run).toMatchObject({
    safe: true,
    open: false,
    done: false,
    page: "victory",
  });
  expect(story(g, "")).toContain('class="ending"');
  expect(g.j.act("lower")).toBe(false);
  expect(g.j.world("family")).toBe(false);
  const shots: string[] = [];
  vi.mocked(sound.readAloud).mockClear();
  let now = 100;
  vi.spyOn(performance, "now").mockImplementation(() => now);
  try {
    for (let i = 0; i < 160 * 30 && g.ending; i++) {
      now = 100 + (i * 1000) / 30;
      g.update(now, 1000 / 30);
      if (shots.at(-1) !== canvas.dataset.shot) shots.push(canvas.dataset.shot);
      if (g.ending) {
        expect(g.j.run.open || g.j.run.done).toBe(false);
        expect(g.trail.start).not.toHaveBeenCalled();
      }
    }
  } finally {
    vi.restoreAllMocks();
  }
  expect([...shots]).toEqual([
    "retreat",
    "ramp",
    "road",
    "cliff",
    "lever",
    "blocked",
    "river",
    "map",
    "road",
    "trace",
    "train",
    "bakery",
    "few",
    "bank",
    "walk",
    "tracks",
    "latch",
    "door",
    "longWay",
    "fence",
    "latch",
    "gate",
    "mom",
    "train",
  ]);
  expect(spoken).toEqual(["brack", "newplan", "wonBoss"]);
  expect(vi.mocked(sound.readAloud).mock.calls.map(([key]) => key)).toEqual([
    "wonBoss",
    "nellCliff",
    "nellHall",
    ...[
      "lever",
      "blocked",
      "river",
      "map",
      "road",
      "trace",
      "train",
      "bakery",
      "fewSizzle",
      "bank",
      "tracks",
      "latch",
      "door",
    ].map((k) => "longway/" + k),
    "nellLongWay",
    "gateOpen",
    "trainLeaves",
  ]);
  expect(g.j.run).toMatchObject({ open: false, done: true });
  expect(g.trail.start).toHaveBeenCalledExactlyOnceWith("east");
  expect(stops[0].slice(0, 2)).toEqual(["east", "otto"]);
  expect(stops[0][3]).toContain("cart");
});

it.each([true, false])(
  "keeps both roads blocked until departure (motion %s)",
  (motion) => {
    expect(endingFrame(1.45, motion).ramp).toBe(0);
    expect(endingFrame(3, motion)).toMatchObject({ ramp: 1, road: 0 });
    expect(endingFrame(6, motion)).toMatchObject({ ramp: 1, road: 1 });
    expect(endingFrame(liftAt + 0.5, motion)).toMatchObject({
      lift: 1,
      gate: 0,
    });
    expect(endingFrame(gateAt + 1, motion).gate).toBe(1);
    expect(endingFrame(stationAt + 0.5, motion).travel).toBe(0);
    expect(endingFrame(trainAt + 1, motion).travel).toBeGreaterThan(0);
  },
);

it("keeps each new recording inside its own shot, clear of the impacts and barks", () => {
  const [wonBoss, cliff, hall, call, gate, departure] = endingLines;
  expect(wonBoss.id).toBe("wonBoss");
  expect(wonBoss.until).toBeLessThan(effects[0].at);
  expect(cliff.at).toBe(5.15);
  expect(cliff.until).toBe(hall.at);
  expect(endingFrame(hall.at - 0.001).line).toBe(cliff);
  expect(endingFrame(hall.at).line).toBe(hall);
  expect(endingFrame(hall.until - 0.01).shot).toBe("cliff");
  expect(hall.until).toBeLessThan(call.at);
  expect(endingFrame(gateAt).line).toBeUndefined();
  expect(endingFrame(gate.at).gate).toBeGreaterThan(0.2);
  expect(endingFrame(gate.at).line).toBe(gate);
  expect(stationAt - 0.21 - gate.until).toBeGreaterThanOrEqual(0.25);
  expect(effects[2].at).toBeGreaterThan(liftAt);
  expect(effects[2].at + effects[2].length).toBeLessThan(gateAt);
  expect(effects[3].at).toBeGreaterThan(gate.until);
  expect(effects[3].at + effects[3].length).toBeLessThan(effects[4].at);
  expect(effects[4].at + effects[4].length).toBeLessThan(departure.at);
  expect(arrival - 0.34 - departure.until).toBeGreaterThanOrEqual(0.25);
  const lengths = [1.675, 4.48, 4.24, 3.72, 3.35, 5.15];
  endingLines.forEach((line, i) => {
    expect(line.until - line.at, line.id).toBeGreaterThan(lengths[i]);
    expect(endingFrame(line.at + lengths[i]).line).toBe(line);
  });
});

it("keeps the chugs under the whole departure with room for the voice", () => {
  expect(trainVolume(trainAt - 0.01, true)).toBe(0);
  expect(trainVolume(trainAt + 0.85, true)).toBe(1);
  expect(trainVolume(trainAt + 1.2, true)).toBeCloseTo(0.42);
  expect(trainVolume(arrival - 0.3, true)).toBeCloseTo(0.42);
  expect(trainVolume(arrival - 0.3, false)).toBe(1);
  expect(trainVolume(arrival, false)).toBe(0);
});

it("shows the bakery before Nell calls Crumb and waits before he runs", () => {
  const call = endingLines[3];
  expect(endingFrame(bakeryVisible).shot).toBe("longWay");
  expect(endingFrame(bakeryVisible).line).toBeUndefined();
  expect(call.id).toBe("nellLongWay");
  expect(call.at - bakeryVisible).toBeGreaterThanOrEqual(0.25);
  expect(call.until).toBeLessThan(fenceAt - 0.22);
});

it("holds the cliff for delayed speech, then plays the Hall line before the detour", () => {
  const { g, canvas } = game();
  Object.assign(g.j.run, {
    safe: true,
    page: "victory",
    longWay: { beat: "cliff" },
  });
  g.mode = "scene";
  g.ui.render();
  const player = g.ending!;
  const now = performance.now();
  player.tick(now + 20);
  expect(sound.readAloud).toHaveBeenLastCalledWith(
    "nellCliff",
    expect.anything(),
  );
  try {
    sound.speaking = true;
    player.tick(now + 5300);
    expect(sound.readAloud).toHaveBeenLastCalledWith(
      "nellCliff",
      expect.anything(),
    );
    sound.speaking = false;
    player.tick(now + 5500);
    expect(sound.readAloud).toHaveBeenLastCalledWith(
      "nellHall",
      expect.anything(),
    );
    expect(canvas.dataset.shot).toBe("cliff");
    sound.speaking = true;
    player.tick(now + 10500);
    expect(g.j.run.longWay?.beat).toBe("cliff");
    sound.speaking = false;
    player.tick(now + 10600);
    expect(g.j.run.longWay?.beat).toBe("lever");
  } finally {
    sound.speaking = false;
  }
});

it("uses the ledge, beetle and mill lift in the pre-beetle journal", () => {
  const { g } = game();
  const ui = Object.assign(Object.create(Interface.prototype), {
    g,
  }) as Interface;
  expect(ui.journalLine).toBe("journal");
  expect(lines[ui.journalLine]).toBe(
    "Crumb fell onto the ledge. The lift at the mill can reach him, but the beetle's in our way.",
  );
});

// Use the real painter here, unlike the game flow tests above. Record the
// source crops and destination rectangles handed to Canvas in scene units.
async function drawing(width: number, height: number) {
  const { EndingStage } =
    await vi.importActual<typeof import("../src/endingStage")>(
      "../src/endingStage",
    );
  vi.stubGlobal("devicePixelRatio", 1);
  let origin: number[] = [];
  const calls: { key: string; box: number[]; origin: number[] }[] = [];
  const context = new Proxy(
    {
      drawImage(img: { key: string }, ...box: number[]) {
        calls.push({ key: img.key, box, origin });
      },
      translate(x: number, y: number) {
        origin = [x, y];
      },
      createRadialGradient: () => ({ addColorStop() {} }),
    },
    { get: (target, key) => Reflect.get(target, key) ?? (() => {}) },
  );
  const stage = new EndingStage(
    {
      clientWidth: width,
      clientHeight: height,
      getContext: () => context,
    } as unknown as HTMLCanvasElement,
    (key) => ({ key, width: 100, height: 100 }) as unknown as HTMLImageElement,
  );
  return (time: number) => {
    calls.length = 0;
    stage.paint(endingFrame(time));
    return calls.slice();
  };
}

it.each([
  [1280, 800],
  [768, 1024],
])("closes both runs of fencing at %i × %i", async (w, h) => {
  const paint = await drawing(w, h);
  for (const t of [bakeryVisible, fenceAt + 0.5, latchAt + 0.8]) {
    const bars = paint(t).filter((p) => p.key === "ending/latch");
    expect(bars.length).toBe(t < latchAt ? 0 : 1);
    const panels = paint(t).filter((p) =>
      ["ending/post", "ending/fence", "ending/passage"].includes(p.key),
    );
    expect(panels.some((p) => p.key === "ending/passage")).toBe(true);
    const spans = panels
      .map(({ key, box: [x, , width] }) => {
        // The leaf is drawn relative to its right-hand pivot.
        const left = key === "ending/passage" ? x + 995 : x;
        return [left, left + width];
      })
      .sort((a, b) => a[0] - b[0]);
    let end = 0;
    for (const [x, right] of spans) {
      expect(x).toBeLessThanOrEqual(end);
      end = Math.max(end, right);
    }
    expect(end).toBeGreaterThanOrEqual(1536);
  }
});

it("keeps the planks intact above an arch tall enough for Crumb", async () => {
  const pixels = (key: string) =>
    sharp(`public/ending/${key}.webp`).ensureAlpha().raw().toBuffer();
  const [leaf, passage] = await Promise.all([
    pixels("gate"),
    pixels("passage"),
  ]);
  // The former splice shifted or rescaled all the planks at row 336.
  for (const x of [44, 98, 169, 200]) {
    for (const y of [285, 332, 348, 385, 420, 460, 505]) {
      const i = 4 * (y * 514 + x);
      expect(Math.abs(leaf[i] - passage[i])).toBeLessThan(12);
    }
  }
  for (const y of [365, 403, 460, 530])
    expect(passage[4 * (y * 514 + 347) + 3]).toBe(0);
});

it("keeps Crumb planted on his shadow while his paw reaches the latch", async () => {
  const paint = await drawing(1280, 800);
  for (const t of [liftAt - 0.1, liftAt + 0.2, liftAt + 0.4, gateAt]) {
    const calls = paint(t);
    const dog = calls.find((p) => p.key.startsWith("opening/"))!;
    const bar = calls.find((p) => p.key === "ending/latch")!;
    expect(dog.origin).toEqual([556, 854]);
    const [boltX, boltY] = bar.origin;
    expect(995 + boltX - 204).toBeCloseTo(dog.origin[0] - 54);
    expect(845 + boltY).toBe(dog.origin[1] - 64);
  }
});

it("leaves room for Crumb's tail beside the open gate in portrait", async () => {
  const paint = await drawing(768, 1024);
  const frame = paint(gateAt + 1.4);
  const left = -frame.find((p) => p.key === "village")!.origin[0];
  const dog = frame.find((p) => p.key === "opening/smile")!;
  const { width, height } = await sharp("public/opening/smile.webp").metadata();
  expect(dog.origin[0] - (dog.box[3] * width) / height / 2).toBeGreaterThan(
    left,
  );
});

it("draws Crumb at one height running in, lifting the latch and running out", async () => {
  const paint = await drawing(768, 1024);
  const heights = new Set<number>(),
    poses = new Set<string>();
  for (let i = 0; fenceAt + i / 60 < stationAt; i++) {
    const puppy = paint(fenceAt + i / 60).filter((p) =>
      p.key.startsWith("opening/"),
    );
    expect(puppy.length).toBeGreaterThan(0);
    for (const { key, box } of puppy) {
      poses.add(key);
      heights.add(box[3]);
    }
  }
  expect(poses).toEqual(
    new Set(
      ["contact", "pass", "coil", "extend", "offer", "paw", "smile"].map(
        (k) => "opening/" + k,
      ),
    ),
  );
  expect([...heights]).toEqual([150]);
});

it.each([
  [1280, 800],
  [768, 1024],
])("keeps clear rails at native proportions at %i × %i", async (w, h) => {
  const paint = await drawing(w, h);
  for (let i = 0; stationAt + i / 30 < arrival; i++) {
    const calls = paint(stationAt + i / 30);
    expect(calls.some((p) => p.key === "ending/train")).toBe(true);
    const tracks = calls.filter((p) => p.key === "ending/tracks");
    expect(tracks).toHaveLength(1);
    expect(tracks[0].box).toEqual([0, 0, 1152, 1024, 0, 0, 1152, 1024]);
  }
  expect(452 + endingFrame(arrival - 0.34).travel).toBeGreaterThan(1152);
});

it.each(["brack", "victory", "cross", "home"] as const)(
  "continues a B3 %s checkpoint without offering the old lever or reunion",
  (checkpoint) => {
    const { g } = game();
    const before = checkpoint === "brack";
    const run = {
      ...g.j.run,
      session: "old-save",
      name: "Biscuit",
      starter: "bat",
      page: checkpoint === "cross" ? "victory" : checkpoint,
      recruit: true,
      safe: !before,
      open: checkpoint === "cross" || checkpoint === "home",
      done: checkpoint === "home",
    };
    g.j.available.home = {
      schema: 3,
      id: "home",
      run,
      seen: ["mirror"],
      data: {
        area: "bridge",
        mode: checkpoint === "cross" ? "roam" : "scene",
        line: checkpoint,
        inFight: checkpoint === "victory",
        fight: start(true, 0, "pup", true),
        avatar: { x: 658, z: 540 },
        pet: { x: 586, z: 570 },
      },
    };
    g.j.restore("home");
    expect(g.j.run).toMatchObject({
      session: "old-save",
      name: "Biscuit",
      starter: "bat",
      open: false,
      done: false,
    });
    expect(g.line).toBe(before ? "brack" : "wonBoss");
    expect(g.j.run.page).toBe(before ? "brack" : "victory");
    expect(g.inFight).toBe(false);
    if (before) {
      g.act("face");
      expect(g.fight.boss).toBe(true);
    } else expect(g.ending).toBeDefined();
  },
);

it("does not restart an expedition saved over the old home card", () => {
  const { g } = game();
  const expedition = createExpedition("fox");
  Object.assign(expedition, { view: "world", map: "east", step: 1 });
  g.j.available.home = {
    schema: 3,
    seen: [],
    run: {
      ...g.j.run,
      expedition,
      page: "home",
      safe: true,
      open: true,
      done: true,
    },
    data: { mode: "scene", area: "bridge", line: "home" },
  };
  g.j.restore("home");
  expect(g.trail.restore).toHaveBeenCalledOnce();
  expect(g.ending).toBeUndefined();
  expect(g.j.run.expedition?.step).toBe(1);
  expect(g.line).toBe("region1");
});

it("keeps the old home and cross recordings out of every journal stage and new caption", () => {
  const { g } = game();
  const ui = Object.assign(Object.create(Interface.prototype), {
    g,
  }) as Interface;
  const keys = new Set<keyof typeof lines>([
    "story",
    "nell",
    "gate",
    "well",
    "meet",
    "brack",
    "bell",
    "region1",
  ]);
  for (const key of ["lifted", "recruit", "safe", "done"] as const) {
    keys.add(ui.journalLine);
    g.j.run[key] = true;
  }
  keys.add(ui.journalLine);
  for (let i = 0; i < arrival * 30; i++) {
    const line = endingFrame(i / 30).line;
    if (line) keys.add(line.id);
  }
  for (const key of keys) {
    expect(["home", "cross"]).not.toContain(key);
    expect(lines[key]).not.toMatch(
      /bridge is (open|down)|lower the bridge|got Crumb home|Crumb(?:’s|'s| is) home/i,
    );
  }
});

// Drive the same controls as the player. Skip drawing between actions, but
// keep both the impact and end callbacks, where a turn actually settles.
function plaza() {
  const { g } = game();
  Object.assign(g.ui, { number: vi.fn() });
  Object.assign(g.trail, { s: createExpedition() });
  const prop = { setScale: vi.fn() };
  Object.assign(g.bug.body, { setTint: vi.fn(), clearTint: vi.fn() });
  Object.assign(g, {
    place: vi.fn(),
    impact: vi.fn(),
    barrier: vi.fn(),
    panel: prop,
    mirror: prop,
    pad: prop,
    objects: { reflect: {}, boost: {} },
    animate(_ms: number, tick: (t: number) => void, end: () => void) {
      if (g.fightCaption) g.show("busy", g.fightCaption);
      else if (g.rescueMotion?.caption) g.show("busy", g.rescueMotion.caption);
      else g.mode = "busy";
      tick(1);
      end();
    },
  });
  return g;
}

it.each(["mill", "village"] as const)("fades into %s only once, without an arrival flash at departure", area => {
  const g = plaza();
  g.j.run.page = "creek";
  g.animate = (_ms, tick, finish) => {
    tick(0);
    tick(0.5);
    tick(1);
    finish();
  };
  g.travel(area, area === "mill");
  expect(vi.mocked(g.ui.fade).mock.calls).toEqual([[0, false], [0.5, false], [1, false], [0]]);
});

// Advance through the queued narration and the Gate's solved equation.
// Battle motions themselves use the impact and completion callbacks above.
function settleBoard(g: Millbrook) {
  for (let i = 0; i < 6 && g.mode === "math"; i++) g.j.tickBoard(10000);
}

it("replays the first five minutes on a new home game without resetting opening or later voices", () => {
  const g = plaza();
  g.j.initialized = true;
  const keep = ["story", "ranger", "brack", "nellCliff"];
  const heard = [
    ...keep,
    "starter",
    "turtle",
    "start",
    "meetNell",
    ...nellCues,
    "gloveSparks",
    "field",
    "path",
    "chest",
    "ready",
    "gateExtra",
    "won",
    "jacket",
  ];
  g.j.available.home = { run: { ...g.j.run, heard } };
  g.j.begin();
  expect(g.j.run.page).toBe("story");
  expect(g.j.run.heard).toEqual(keep);
});

it("keeps the walk prompts and Gate question after a successful optional warm-up", () => {
  const g = plaza();
  g.j.run.ready = true;
  g.act("startTeam");
  for (const answer of [3, 3, 14]) g.act("warm:" + answer);
  expect(g.line).toBe("start");
  g.advanceCue();
  expect(g.line).toBe("meetNell");
  vi.mocked(sound.readAloud).mockClear();
  g.j.ask(0, "mirror");
  expect(sound.readAloud).toHaveBeenCalledWith("pair", expect.anything());
});

it("keeps the glove explanation playing when a short walk ends early", () => {
  const g = plaza();
  g.glove = true;
  g.show("roam", "gloveSparks");
  g.avatar = { x: 149, z: 460 };
  g.pending = "thorns";
  g.move(16);
  expect(g.line).toBe("gloveSparks");
  expect(g.cleared).toBe(false);
  g.advanceCue();
  expect(g.line).toBe("field");
  g.move(16);
  expect(g.line).toBe("path");
});

it.each([
  [1280, 800],
  [768, 1024],
])(
  "frames the vines before the child hears where to tap at %i × %i",
  (width, height) => {
    const g = plaza();
    const main = { width, height, setZoom: () => main, centerOn: vi.fn() };
    Object.assign(g, { cameras: { main }, avatar: { x: 425, z: 515 } });
    g.glove = true;
    g.show("roam", "gloveSparks");
    for (let i = 0; i < 90; i++) g.cameraFrame(16);
    g.advanceCue();
    expect(g.line).toBe("field");
    const vines = g.spots().find((s) => s.id === "thorns")!;
    const corner = g.screen({
      x: vines.p.x - 57,
      z: vines.p.z - vines.high - 60,
    });
    expect(corner.x).toBeGreaterThan(0);
    expect(corner.y).toBeGreaterThan(100);
    expect(g.screen(g.avatar).x).toBeLessThan(width - 44);
  },
);

for (const starter of ["fox", "turtle", "bat"] as const) {
  for (const route of ["mirror", "spring"] as const) {
    it(`walks the first chapter from ranger to creek with ${starter} and ${route}`, () => {
      const g = plaza();
      vi.mocked(sound.readAloud).mockClear();
      g.j.page("ranger");
      g.act("skin:0");
      g.act("starter:" + starter);
      expect(story(g, "")).toContain(lines[starter]);
      g.act("startTeam");
      expect(g.j.active).toBe(starter);
      expect(g.line).toBe("start");
      g.advanceCue();
      expect(g.line).toBe("meetNell");
      const visit = (id: string) => {
        expect(g.goal).toBe(id);
        expect(g.spots().some((o) => o.id === id)).toBe(true);
        expect(g.spots().some((o) => o.id === "latch")).toBe(false);
        g.interact(id);
      };
      visit("nell");
      for (const id of nellCues.slice(0, 3)) {
        expect(g.line).toBe(id);
        g.advanceCue();
      }
      expect(g.line).toBe("nellGlove");
      expect(g.glove).toBe(false);
      g.act("next");
      expect(g.glove).toBe(true);
      expect(g.line).toBe("gloveSparks");
      g.advanceCue();
      expect(g.line).toBe("field");
      g.interact("battle");
      expect(g.inFight).toBe(false);
      visit("thorns");
      expect(g.line).toBe("path");
      visit("chest");
      expect(g.line).toBe("chest");
      g.act("next");
      expect(g.line).toBe("ready");
      visit("battle");
      expect(g.fight).toMatchObject({ friend: starter, shield: 1, enemy: 18 });
      g.act("aim");
      g.act("opening");
      const strike = () => {
        g.act("strike");
        g.act("bite");
        g.act("go");
      };
      strike();
      expect(g.charm).toBe(false);
      expect(g.fight.hp).toBe(7);
      expect(g.mode).toBe("choose");
      expect(g.charmResult).toBe(true);
      g.act(route);
      expect(g.mode).toBe("choose");
      g.timeNow += 2650;
      g.syncCharm();
      expect(g.charmResult).toBe(false);
      g.act(route);
      const t = g.j.run.task!;
      expect(t).toMatchObject({ pair: [7, 4], boardLevel: "M1" });
      settleBoard(g);
      for (const id of ["spark:0", "spark:3", "back:0", "spark:2"]) g.act(id);
      expect(t.moved).toEqual([3, 2]);
      const tracks = [millbrookMusic(g)];
      const animate = g.animate.bind(g);
      g.animate = (...args) => {
        tracks.push(millbrookMusic(g));
        animate(...args);
        tracks.push(millbrookMusic(g));
      };
      g.act("digit:2");
      g.act("check");
      expect(g.j.run.task).toBeUndefined();
      expect(g.j.run.mathAttempts?.at(-1)).toMatchObject({
        pair: [7, 4],
        answers: [2],
        alone: false,
        outcome: "miss",
        hint: "hintFill",
      });
      expect(g.j.run.lastAlone).toBe(false);
      expect(g.fight).toMatchObject({ hp: 6, round: 3, refillPaused: true });
      expect(g.mode).toBe("plan");
      expect(g.fight.route).toBeUndefined();
      strike();
      expect(g.mode).toBe("choose");
      expect(g.line).toBe("chargeChance");
      g.act(route);
      expect(g.line).toBe("hintFill");
      settleBoard(g);
      expect(g.line).toBe("pair8");
      tracks.push(millbrookMusic(g));
      expect(tracks.length).toBeGreaterThan(4);
      expect(new Set(tracks)).toEqual(new Set(["battle-2"]));
      g.animate = animate;
      expect(g.j.run.task).toMatchObject({ pair: [8, 3], boardLevel: "M1" });
      for (const id of ["spark:2", "spark:0", "digit:2", "check"]) g.act(id);
      expect(g.line).toBe("gloveWorking");
      expect(g.mode).toBe("math");
      expect(g.fight.route).toBeUndefined();
      settleBoard(g);
      expect(g.j.run.rows).toHaveLength(1);
      expect(g.j.run.rows[0]).toMatchObject({
        outside: 1,
        grouped: [2, 0],
        initial: true,
        independent: true,
      });
      expect(g.j.run.mathAttempts).toHaveLength(2);
      expect(g.j.run.lastAlone).toBe(true);
      expect(g.fight.route).toBe(route);
      if (route === "spring") strike();
      g.act("guard");
      if (route === "spring") strike();
      expect(g.mode).toBe("reward");
      expect(g.line).toBe("won");
      expect(lines[g.line]).toBe("You beat the beetle!");
      g.advanceCue();
      expect(g.line).toBe("jacket");
      expect(g.fight.max).toBe(8);
      expect(g.jacket).toBe(false);
      g.act("explore");
      expect(g.fight).toMatchObject({ max: 10, hp: 10 });
      expect(g.jacket).toBe(true);
      g.act("explore");
      expect(g.fight).toMatchObject({ max: 10, hp: 10 });
      expect(vi.mocked(sound.readAloud).mock.calls.map(([id]) => id)).toEqual([
        "ranger",
        "starter",
        starter,
        "start",
        "meetNell",
        ...nellCues,
        "gloveSparks",
        "field",
        "path",
        "chest",
        "ready",
        "aimBeetle",
        "intro",
        "newplan",
        "charmCrack",
        "pair",
        "answerHow",
        "pair", // Returning a spark restores the question and its voice.
        "missFight",
        "turnOver",
        "chargeAgain",
        "chargeChance",
        "hintFill",
        "pair8",
        "gloveWorking",
        ...(route === "mirror" ? ["mirrorLock"] : ["spring", "gateRush"]),
        "won",
        "jacket",
        route === "mirror" ? "door" : "roof",
      ]);
      visit(route === "mirror" ? "door" : "spring");
      expect(g.j.run.page).toBe("creek");
      expect(g.j.run.creek?.roof).toBe(route === "spring");
      expect(g.j.run.millHp).toBe(10);
    });
  }
}

it.each([
  [1280, 800, true],
  [1280, 800, false],
  [768, 1024, true],
  [768, 1024, false],
] as const)(
  "keeps the lock in frame at %i×%i (motion %s)",
  (width, height, motion) => {
    const g = plaza();
    const main = { width, height, setZoom: () => main, centerOn: vi.fn() };
    Object.assign(g, { cameras: { main } });
    const before = preferences.motion;
    preferences.motion = motion;
    try {
      g.cameraFrame(16);
      g.j.jump("split");
      for (let i = 0; i < 3; i++) g.act("spark:" + i);
      g.act("digit:3");
      g.act("check");
      settleBoard(g);
      expect(g.line).toBe("mirrorLock");
      const controls = Interface.prototype.gatePlans.call({ g } as Interface);
      expect(controls).toContain("pointGuard");
      expect(controls).toContain("Bounce the beetle into the lock.");
      // Allow the normal camera to settle. Reduced motion moves in one frame.
      for (let i = 0; i < (motion ? 120 : 1); i++) g.cameraFrame(16);
      // World bounds include the shackle and its dark outline, not just the body.
      const top = g.screen({ x: 1178, z: 256 });
      const bottom = g.screen({ x: 1234, z: 321 });
      expect(top.x).toBeGreaterThan(0);
      expect(top.y).toBeGreaterThan(0);
      expect(bottom.x).toBeLessThan(width);
      expect(bottom.y).toBeLessThan(height);
    } finally {
      preferences.motion = before;
    }
  },
);

it("keeps the Gate sum hidden after a miss and gives only the Gate overfill hint", () => {
  const g = plaza();
  g.j.jump("split");
  const checkQuestion = () => {
    expect(g.mode).toBe("math");
    const html = board(g, "");
    const base = g.j.run.task!.pair[0];
    expect(html.replace(/<[^>]*>/g, "")).toContain(`${base} + ? = 10`);
    expect(html).toContain("Glove");
    expect(html).not.toMatch(/Glove ·|[0-9] outside|[0-9] \+ [0-9]/);
  };
  checkQuestion();
  for (const act of ["spark:0", "spark:1"]) {
    g.act(act);
    checkQuestion();
  }
  g.act("check");
  expect(g.mode).toBe("math");
  g.act("digit:2");
  g.act("check");
  expect(g.mode).toBe("plan");
  g.act("guard");
  g.act("mirror");
  settleBoard(g);
  for (const id of ["spark:0", "spark:1", "spark:2"]) {
    g.act(id);
    checkQuestion();
  }
  expect(g.j.run.task?.moved).toEqual([0, 1]);
  expect(g.j.run.task?.responses).toHaveLength(0);
  expect(g.line).toBe("gateExtra2");
  expect(board(g, "")).toContain(lines.gateExtra2);
  expect(sound.readAloud).toHaveBeenLastCalledWith(
    "gateExtra2",
    expect.anything(),
  );
  g.act("digit:2");
  g.act("check");
  settleBoard(g);
  expect(g.fight.route).toBe("mirror");
  expect(g.j.run.lastAlone).toBe(true);
});

it.each(["latchHint", "latchTry"])(
  "loads a B5 %s save at the beetle with the shield charm intact",
  async (line) => {
    const g = plaza();
    save("home", {
      schema: 3,
      id: "home",
      seen: [],
      run: { ...g.j.run, page: "starter", heard: ["chest", line] },
      data: {
        area: "village",
        mode: line === "latchTry" ? "talk" : "roam",
        line,
        triedLatch: line === "latchTry",
        avatar: g.avatar,
        pet: g.pet,
        fight: g.fight,
        glove: true,
        secret: true,
        cleared: true,
        charm: true,
      },
    });
    g.j.available.home = await load("home");
    g.j.restore("home");
    expect(g.mode).toBe("roam");
    expect(g.line).toBe("ready");
    expect(g.goal).toBe("battle");
    expect(g.spots().some((o) => o.id === "latch")).toBe(false);
    g.interact("battle");
    expect(g.line).toBe("aimBeetle");
    expect(g.fight).toMatchObject({ shield: 1, charm: true, enemy: 18 });
  },
);

it("resumes B5 overfill and rewards, keeping the B5b jacket offer after the win", async () => {
  const g = plaza();
  g.j.initialized = true;
  g.j.jump("split");
  const resumeB5 = (line: string) => {
    const { data, run } = g.j.available.preview;
    delete data.gateReady;
    data.triedLatch = true;
    data.line = line;
    run.heard = ["pair", line];
    g.j.restore("preview");
  };
  const task = gateRefill("mirror", g.j.run.session, g.j.run.seed);
  Object.assign(task, { moved: [0, 1, 2], prompt: "extra", hints: ["extra"] });
  g.j.available.preview.run.task = task;
  resumeB5("extra");
  expect(g.line).toBe("gateExtra2");
  expect(g.j.run.task).toMatchObject({
    prompt: "gateExtra2",
    moved: [0, 1, 2],
    boardLevel: "M1",
    digits: "",
  });
  g.act("digit:3");
  g.act("check");
  settleBoard(g);
  g.act("guard");
  // B5 showed "jacket" first, then "won" once the jacket was equipped.
  resumeB5("jacket");
  expect(g.line).toBe("won");
  expect(g.jacket).toBe(false);
  g.act("explore");
  expect(g.line).toBe("jacket");
  // B5b saved gateReady and already announced the win at this point.
  g.j.available.preview = await load("preview");
  expect(g.j.available.preview.data.gateReady).toBe(true);
  g.j.restore("preview");
  expect(g.line).toBe("jacket");
  expect(g.jacket).toBe(false);
  g.act("explore");
  expect(g.jacket).toBe(true);
  resumeB5("won");
  g.act("explore");
  expect(g.mode).toBe("roam");
  expect(g.goal).toBe("door");
  expect(g.fight).toMatchObject({ hp: 10, max: 10 });
});

it.each(["opening", "nell", "plan", "math", "past"])(
  "loads a legacy %s checkpoint through the save reader",
  async (where) => {
    const { request, transfer } = await import("../src/learning");
    const g = plaza();
    const task = request(0, "mirror", "before", 0, [], false);
    transfer(task, 1);
    const combat = where === "plan" || where === "math";
    const fight = start(false, 0, "turtle");
    delete fight.aimed;
    delete fight.charm;
    if (combat)
      Object.assign(fight, {
        round: where === "plan" ? 1 : 2,
        hp: 6,
        enemy: where === "plan" ? 15 : 12,
        shield: 1,
      });
    save("home", {
      schema: 3,
      id: "home",
      seen: [],
      run: {
        ...g.j.run,
        starter: "turtle",
        session: "before",
        page: where === "opening" ? "story" : "starter",
        task: where === "math" ? task : undefined,
      },
      data: {
        mode:
          where === "opening"
            ? "scene"
            : where === "nell"
              ? "talk"
              : combat
                ? where
                : "roam",
        area: "village",
        line:
          where === "opening"
            ? "story"
            : where === "nell"
              ? "gate"
              : where === "math"
                ? task.prompt
                : "again",
        glove: combat || where === "past",
        avatar: g.avatar,
        pet: g.pet,
        stage: 1,
        jacket: where === "past",
        lastRoute: where === "past" ? "mirror" : undefined,
        inFight: combat,
        fight,
      },
    });
    g.j.available.home = await load("home");
    g.j.restore("home");
    expect(g.j.run.session).toBe("before");
    if (where === "opening") expect(g.j.run.page).toBe("ranger");
    if (where === "nell") {
      for (const cue of nellCues) {
        expect(g.line).toBe(cue);
        g.act("next");
      }
      expect(g.goal).toBe("thorns");
    }
    if (where === "plan") {
      expect(g.fight).toMatchObject({
        hp: 6,
        enemy: 15,
        shield: 1,
        aimed: true,
      });
      g.act("strike");
      g.act("bite");
      g.act("go");
      expect(g.mode).toBe("choose");
    }
    if (where === "math") {
      expect(g.j.run.task).toEqual(task);
      g.act("spark:0");
      g.act("spark:2");
      expect(g.line).toBe("extra");
      g.act("answer:" + (task.pair[0] + task.pair[1]));
      g.act("releasePower");
      expect(g.fight).toMatchObject({ route: "mirror", hp: 6 });
    }
    if (where === "past") {
      expect(g.jacket).toBe(true);
      expect(g.goal).toBe("door");
      g.interact("door");
      expect(g.j.run.page).toBe("creek");
    }
  },
);

it("keeps help across Continue and replays the whole Gate addition before the child answers", async () => {
  const g = plaza();
  g.j.initialized = true;
  g.j.jump("split");
  settleBoard(g);
  const before = structuredClone(g.fight);
  g.act("tip");
  expect(g.line).toBe("helpSpots");
  g.act("tip");
  expect(g.line).toBe("helpOne");
  expect(g.j.run.task?.moved).toHaveLength(1);
  g.act("tip");
  expect(g.line).toBe("helpTogether");
  expect(g.j.run.task?.moved).toEqual([]);
  g.act("spark:3");
  expect(g.j.run.task?.moved).toEqual([]);
  settleBoard(g);
  expect(g.line).toBe("helpHowMany");
  expect(g.j.run.task?.moved).toEqual([0, 1, 2]);
  expect(g.fight).toEqual(before);
  g.act("digit:3");
  const h = plaza();
  h.j.available.preview = await load("preview");
  h.j.restore("preview");
  expect(h.j.run.task).toMatchObject({
    digits: "3",
    locked: true,
    moved: [0, 1, 2],
  });
  h.act("tip");
  expect(h.line).toBe("helpHowMany");
  h.act("check");
  settleBoard(h);
  expect(h.fight.route).toBe("mirror");
  expect(h.j.run.mathAttempts?.at(-1)).toMatchObject({
    answers: [3],
    alone: false,
    outcome: "solved",
  });
  expect(h.j.run.lastAlone).toBe(false);
  h.j.ask(1, "lift");
  expect(h.j.run.task).toMatchObject({ boardLevel: "S1", pair: [8, 5] });
  h.act("swap");
  expect(h.j.run.task).toMatchObject({ swapped: true, reverse: false });
  for (const id of ["spark:4", "spark:1", "digit:1", "digit:3", "check"])
    h.act(id);
  expect(h.j.run.lastAlone).toBe(true);
  expect(h.j.run.rows.at(-1)).toMatchObject({
    pair: [8, 5],
    grouped: [4, 1],
    outside: 3,
  });
});

it("keeps the paid Gate miss and saved response, then offers a fresh charge after a normal turn", async () => {
  const g = plaza();
  g.j.initialized = true;
  g.j.jump("split");
  g.act("spark:2");
  g.act("digit:1");
  g.act("check");
  const h = plaza();
  h.j.available.preview = await load("preview");
  h.j.restore("preview");
  expect(h.mode).toBe("plan");
  expect(h.j.run.task).toBeUndefined();
  expect(h.j.run.mathAttempts?.at(-1)).toMatchObject({
    answers: [1],
    pair: [7, 4],
    alone: false,
    outcome: "miss",
  });
  expect(h.fight).toMatchObject({ round: 3, hp: 6, refillPaused: true });
  h.act("check");
  expect(h.fight).toMatchObject({ round: 3, hp: 6 });
  h.act("guard");
  expect(h.mode).toBe("choose");
  h.act("mirror");
  expect(h.mode).toBe("math");
  expect(h.j.run.task?.moved).toEqual([]);
  expect(h.j.run.task!.pair).toEqual([8, 3]);
  h.act("digit:2");
  h.act("check");
  settleBoard(h);
  expect(h.fight).toMatchObject({
    round: 4,
    hp: 6,
    shield: 1,
    route: "mirror",
  });
  expect(h.j.run.rows).toHaveLength(1);
  // A rematch after a solved Gate reuses the reward without another question.
  h.enterBattle(true);
  for (const id of ["aim", "opening", "strike", "bite", "go"]) h.act(id);
  expect(h.mode).toBe("choose");
  expect(h.line).toBe("choosePower");
  h.act("mirror");
  expect(h.j.run.task).toBeUndefined();
  expect(h.fight.route).toBe("mirror");
});

// Exercise the same action dispatch and clock as the creek page. Cross the
// real travel boundary, then let the existing lift take over.
for (const starter of ["fox", "turtle", "bat"] as const) {
  for (const route of ["mirror", "spring"] as const) {
    it.each(["fight", "run", "high"])(
      `${starter} takes the ${route} jacket to the wheel via %s`,
      (choice) => {
        const g = plaza();
        const r = g.j.run;
        r.starter = starter;
        g.mode = "reward";
        g.line = "won";
        g.glove = g.inFight = true;
        g.wins = 1;
        g.lastRoute = route;
        g.fight = { ...start(false, 0, starter), route, outcome: "won" };
        g.act("explore");
        expect(g.line).toBe("jacket");
        expect(g.jacket).toBe(false);
        g.act("explore");
        expect(g.jacket).toBe(true);
        g.act("explore");
        g.interact(route === "mirror" ? "door" : "spring");
        const phase = () => r.reeds!.phase;
        const tap = (...actions: string[]) =>
          actions.forEach((a) => g.act("brook:" + a));
        const finish = () => g.j.tickOuting(4000);
        const spot = r.reeds!.spot;
        expect(phase()).toBe("approach");
        finish();
        expect(phase()).toBe("fork");
        tap(choice === "high" ? "high" : "planks");
        expect(phase()).toBe("walk");
        finish();
        if (choice !== "high") {
          expect(phase()).toBe("lunge");
          finish();
          expect(phase()).toBe("fight");
          expect(r.reeds!.fight!.friend).toBe(starter);
          if (choice === "run") {
            const before = structuredClone(g.fight);
            r.seed = 8;
            tap("swimmer", "strike", "run");
            expect(phase()).toBe("roll");
            finish();
            expect(g.fight).toEqual(before);
            expect(r.reeds!.pins).toBeUndefined();
          } else {
            for (const target of ["leaf", "swimmer", "swimmer"]) {
              tap(target, "strike", "bite", "go");
              expect(phase()).toBe("reply");
              finish();
            }
            expect(phase()).toBe("pins");
            expect(r.reeds!.fight!.hp).toBe(6);
            finish();
            tap("wear", "pool");
          }
        }
        expect(phase()).toBe("pool");
        expect(g.lastRoute).toBe(route);
        expect(r.reeds!.spot).toBe(spot);
        expect(r.crossed).toBeFalsy();
        if (choice !== "high") {
          tap("tilt");
          finish();
          tap("digit4");
          expect(r.reeds!.mark).toBeUndefined();
          tap("check");
          expect(phase()).toBe("stones");
          finish();
          expect(g.line).toBe("poolFixed");
          expect(r.lastAlone).toBe(true);
          finish();
          if (choice === "run") {
            expect(phase()).toBe("pins");
            finish();
            tap("wear", "pool");
          }
          expect(r.reeds!.mark).toBe(starter);
          expect(r.reeds!.pins).toBe(choice === "run" ? "repair" : "fight");
          const coins = g.trail.s.coins;
          tap("book", "invite");
          expect(phase()).toBe("call");
          finish();
          expect(g.line).toBe("poolDive");
          tap("dive", "dive");
          expect(g.trail.s.coins).toBe(coins + 25);
          expect(g.j.active).toBe(starter);
          expect(r.reeds?.worn).toBe("shell");
        }
        tap("wheel");
        expect(g.line).toBe("reedWheel");
        tap("follow");
        finish();
        expect(g.area).toBe("mill");
        expect(r.crossed).toBe(true);
        expect(g.line).toBe(route === "mirror" ? "flowers" : "top");
        expect(g.j.active).toBe(starter);
        g.interact("finish");
        expect(r.page).toBe("lift");
        const act = (...actions: string[]) => actions.forEach((a) => g.act(a));
        act("pullHandle");
        expect(r.recruit).toBe(false);
        act("powerLift");
        expect(g.line).toBe("liftIn");
        expect(r.task).toBeUndefined();
        g.advanceCue();
        expect(g.line).toBe("liftSparks");
        settleBoard(g);
        expect(r.task?.boardLevel).toBe("S2");
        act("pile", "pile", "digit:1", "digit:5", "check");
        expect(g.line).toBe("hintOnce");
        expect(r.millHp).toBe(10);
        expect(r.task?.responses).toHaveLength(1);
        act("digit:1", "digit:3", "check");
        expect(r.task?.stage).toBe("done");
        expect(r.lastAlone).toBe(false);
        act("releasePower");
        expect(g.line).toBe("lever");
        expect(r.lifted).toBe(true);
        expect(r.recruit).toBe(false);
        act("pullHandle");
        expect(r.page).toBe("meet");
        expect(r.recruit).toBe(true);
        const marks = choice === "high" ? 5 : 6;
        expect(rescueMarks(r, g.jacket)).toEqual({ starter: marks, pup: 0 });
        expect(g.line).toBe("meet");
        expect(story(g, "")).not.toMatch(/nickname:|toBridge|joined/);
        act("nickname:Biscuit", "toBridge");
        expect(r.name).toBe("Crumb");
        expect(r.page).toBe("meet");
        preferences.effects = true;
        vi.mocked(sound.momBark).mockClear();
        g.advanceCue();
        preferences.effects = false;
        expect(sound.momBark).toHaveBeenCalledOnce();
        g.advanceCue();
        expect(g.line).toBe("momBark");
        expect(story(g, "")).not.toMatch(/nickname:|toBridge/);
        g.advanceCue();
        expect(g.line).toBe("crumbTeam");
        expect(story(g, "")).toContain("nickname:Scout");
        expect(story(g, "")).not.toContain("toBridge");
        act("nickname:Scout", "toBridge");
        expect(g.line).toBe("crumbTeam");
        g.advanceCue();
        expect(g.line).toBe("homeGoal");
        expect(story(g, "")).toContain("toBridge");
        act("toBridge");
        expect(g.line).toBe("rampGoal");
        g.advanceCue();
        expect(g.line).toBe("brack");
        expect(r.name).toBe("Scout");
        expect(r.page).toBe("brack");
        act("face");
        expect(g.fight.pin).toBe(choice === "high" ? undefined : "shell");
        expect(g.fight).toMatchObject({ hp: 10, enemy: 24, friend: "pup" });
        expect(g.line).toBe("newplan");
        act(...bounce);
        expect(g.line).toBe("bell");
        expect(g.fight.hp).toBe(choice === "high" ? 8 : 10);
        act(...weakenBell, ...pounce);
        expect(g.line).toBe("bellSpill");
        g.advanceCue();
        expect(g.line).toBe("chooseBoss");
        expect(g.mode).toBe("choose");
        expect(g.fight).toMatchObject({
          hp: choice === "high" ? 5 : 7,
          enemy: 22,
          bell: 0,
        });
        act("spring");
        expect(r.task?.boardLevel).toBe("S2");
        const read = vi.mocked(sound.readAloud);
        const beforeFill = read.mock.calls.length;
        act("pile", "pile", "pile");
        expect(read).toHaveBeenCalledTimes(beforeFill + 1);
        act("pile");
        expect(read).toHaveBeenCalledTimes(beforeFill + 2);
        expect(g.line).toBe("tenGlove");
        expect(sound.readAloud).toHaveBeenLastCalledWith(
          "tenGlove",
          expect.anything(),
        );
        act("digit:1", "digit:2", "check", "releasePower");
        expect(g.fight.enemy).toBe(20);
        expect(rescueMarks(r, g.jacket)).toEqual({
          starter: marks + 1,
          pup: 1,
        });
        act("strike", "bite", "go");
        expect(g.fight).toMatchObject({
          hp: choice === "high" ? 4 : 6,
          enemy: 15,
          shield: 0,
        });
        act("strike", "bite", "go");
        expect(g.line).toBe("heavyA");
        expect(g.fight.enemy).toBe(10);
        act("guard");
        expect(g.fight).toMatchObject({ enemy: 7, outcome: "won" });
        expect(g.line).toBe("wonBoss");
        expect(r.page).toBe("victory");
        expect(rescueMarks(r, g.jacket)).toEqual({
          starter: marks + 4,
          pup: 4,
        });
      },
    );
  }
}

it.each(["creek", "lift"] as const)(
  "resumes B5 at %s without changing the old task",
  async (page) => {
    const g = plaza();
    const tiles = [6, 10, 5, 12, 5, 3, 5, 14, 3, 14, 5, 6];
    save("home", {
      schema: 3,
      id: "home",
      seen: ["mirror"],
      run: {
        ...g.j.run,
        page,
        session: "older",
        creek: { tiles, roof: false },
        crossed: page === "lift",
      },
      data: {
        fight: start(true),
        jacket: true,
        lastRoute: "mirror",
        mode: "scene",
        area: page === "lift" ? "mill" : "village",
        avatar: g.avatar,
        pet: g.pet,
        line: page,
      },
    });
    g.j.available.home = await load("home");
    g.j.restore("home");
    expect(g.j.run.session).toBe("older");
    expect(g.j.run.page).toBe(page);
    expect(g.j.run.reeds).toBeUndefined();
    if (page === "creek") {
      expect(g.j.run.creek?.tiles).toEqual(tiles);
      g.act("plank:2");
      expect(g.j.run.creek?.tiles[2]).toBe(10);
    } else {
      g.act("powerLift");
      g.advanceCue();
      expect(g.j.run.task?.move).toBe("lift");
    }
  },
);

// B6 through B8 descended from B5 and still wrote triedLatch.
async function loadBeforeJoin(g: Millbrook) {
  const old = structuredClone(g.j.available.home);
  delete old.data.gateReady;
  old.data.triedLatch = true;
  save("home", old);
  return load("home");
}

it("resumes B6 at the saved bend and between hits with exact aim, shields and hearts", async () => {
  const g = plaza();
  g.j.initialized = true;
  g.j.run.starter = "turtle";
  g.j.run.seed = 1;
  g.j.creek();
  const resume = async (from: Millbrook) => {
    const h = plaza();
    h.j.initialized = true;
    h.j.available.home = await loadBeforeJoin(from);
    h.j.restore("home");
    return h;
  };
  const h = await resume(g);
  expect(h.j.run.reeds?.spot).toBe(2);
  h.act("brook:planks");
  h.j.tickOuting(3000);
  h.j.tickOuting(2000);
  for (const action of ["swimmer", "strike", "flame", "go"])
    h.act("brook:" + action);
  const k = await resume(h);
  expect(k.j.run.reeds?.phase).toBe("reply");
  k.j.tickOuting(3000);
  expect(k.j.run.reeds!.fight).toMatchObject({
    hp: 10,
    shield: 1,
    enemy: 5,
    leaf: 3,
    round: 2,
    target: "swimmer",
    leap: false,
  });
  const after = await resume(k);
  expect(after.j.run.reeds).toEqual(k.j.run.reeds);
});

it("continues a B6 low-heart Brack with food and shields intact, then pays the wall Guard", () => {
  const g = plaza();
  const f = {
    ...start(true, 1, "pup", true),
    enemy: 6,
    round: 5,
    hp: 3,
    bell: 0,
    route: "spring",
    snack: false,
  };
  delete f.aimed;
  delete f.friendBell;
  delete f.benchLeap;
  g.j.available.home = {
    schema: 3,
    id: "home",
    seen: ["spring"],
    run: { ...g.j.run, page: "brack", recruit: true, lifted: true },
    data: {
      area: "bridge",
      avatar: g.avatar,
      pet: g.pet,
      mode: "plan",
      inFight: true,
      fight: f,
      line: "again",
      jacket: true,
    },
  };
  g.j.restore("home");
  expect(g.fight).toMatchObject({ hp: 3, enemy: 6, shield: 1, snack: false });
  expect(g.line).toBe("heavyA");
  g.act("guard");
  expect(g.fight).toMatchObject({ outcome: "won", hp: 3, enemy: 3, shield: 1 });
  expect(g.j.run.page).toBe("victory");
});

it("keeps a B7 bell refill's exact draft, then reuses its charge once on a fresh retry", async () => {
  const g = plaza();
  g.store = true;
  g.j.run.lifted = g.j.run.recruit = true;
  g.j.run.starter = "turtle";
  g.j.page("brack");
  g.j.initialized = true;
  g.act("face");
  // B7 went straight from its three-heart bell to this paid reply.
  Object.assign(g.fight, {
    hp: 9,
    enemy: 22,
    shield: 0,
    round: 2,
    bell: 0,
    aimed: true,
    leap: false,
    bounces: undefined,
  });
  g.show("choose", "chooseBoss");
  const old = rescueTask(2, "spring", g.j.run.session, g.j.run.seed);
  Object.assign(old, { prompt: "retryTotal", moved: [0, 1, 2], digits: "1" });
  g.j.run.task = old;
  g.show("math", "retryTotal");
  const h = plaza();
  h.j.available.home = await loadBeforeJoin(g);
  h.j.restore("home");
  expect(h.mode).toBe("math");
  expect(h.line).toBe("tenGlove");
  expect(h.fight).toMatchObject({ hp: 9, enemy: 22, bell: 0 });
  expect(h.j.run.task).toMatchObject({ digits: "1", moved: [0, 1, 2] });
  for (const id of ["digit:2", "check", "releasePower"]) h.act(id);
  expect(h.fight.enemy).toBe(20);
  for (let i = 0; i < 4; i++)
    for (const id of ["strike", "bite", "go"]) h.act(id);
  expect(h.mode).toBe("lost");
  h.act("retry");
  expect(h.fight).toMatchObject({ hp: 10, enemy: 24, shield: 1 });
  for (const id of dropBell) h.act(id);
  expect(h.fight).toMatchObject({
    hp: 6,
    enemy: 20,
    route: "spring",
    shield: 0,
  });
  expect(h.j.run.rows.filter((row) => row.step === 2)).toHaveLength(1);
  expect(h.j.run.rows.at(-1)?.independent).toBe(true);
});

it("counts the two independent frame strategies in the combined report without doubling observations", async () => {
  const { Trail } = await import("../src/trail");
  const g = plaza();
  g.area = "mill";
  g.mode = "roam";
  g.interact("finish");
  g.act("powerLift");
  g.advanceCue();
  for (const id of [
    "pile",
    "pile",
    "digit:1",
    "digit:3",
    "check",
    "releasePower",
    "pullHandle",
  ])
    g.act(id);
  for (let step = 0; step < 4 && g.line !== "homeGoal"; step++) g.advanceCue();
  expect(g.line).toBe("homeGoal");
  for (const id of [
    "toBridge",
    "face",
    ...dropBell,
    "spring",
    "digit:1",
    "digit:0",
    "check",
    "guard",
    "spring",
    "pile",
    "digit:1",
    "digit:4",
    "check",
  ])
    g.act(id);
  expect(
    g.j.run.mathAttempts?.map((a) => [a.boardLevel, a.outcome, a.alone]),
  ).toEqual([
    ["S2", "solved", true],
    ["S3", "miss", false],
    ["S2", "solved", true],
  ]);
  const report = Object.create(Trail.prototype) as InstanceType<typeof Trail>;
  const overview = report.reportOverview(structuredClone(g.j.run));
  expect(overview.checked).toHaveLength(2);
  expect(overview.verifiedRefs).toEqual(["P.11", "P.12"]);
});

it.each([
  ["nellCliff", "cliff"],
  ["nellLongWay", "longWay"],
  ["trainOut", "train"],
])("loads an old %s scene in its original shot", (line, shot) => {
  const { g, canvas } = game();
  g.j.available.home = {
    schema: 3,
    id: "home",
    seen: [],
    run: { ...g.j.run, page: "victory", safe: true },
    data: {
      area: "bridge",
      mode: "scene",
      line,
      avatar: { x: 670, z: 540 },
      pet: { x: 589, z: 553 },
      fight: start(true, 0, "pup", true),
    },
  };
  g.j.restore("home");
  expect(canvas.dataset.shot).toBe(shot);
});

it.each(["fox", "bat", "turtle"] as const)(
  "saves and resumes B8 with %s at the gate and on the departing train",
  async (starter) => {
    const { g, canvas } = game();
    g.j.initialized = true;
    Object.assign(g.j.run, {
      starter,
      safe: true,
      recruit: true,
      page: "victory",
      reeds: { mark: starter },
    });
    g.jacket = true;
    g.mode = "scene";
    g.area = "bridge";
    g.ui.render();
    const beats = new Set<string>();
    const restored = new Set<string>();
    let now = performance.now();
    for (let step = 0; g.ending && step < 720; step++) {
      g.ending.tick((now += 250));
      beats.add(canvas.dataset.shot);
      const beat = g.j.available.home?.run.longWay?.beat;
      if (
        !restored.has(beat) &&
        ["tap", "ovens", "beam", "door", "trainOut"].includes(beat)
      ) {
        const resumed = game();
        resumed.g.j.available.home = await loadBeforeJoin(g);
        resumed.g.j.restore("home");
        expect(resumed.g.ending?.way.beat).toBe(beat);
        expect(resumed.g.ending?.way.plank).toBe(starter === "turtle");
        expect(resumed.canvas.dataset.shot).toBe(
          beat === "trainOut" ? "train" : beat,
        );
        restored.add(beat);
        if (beat === "trainOut") break;
      }
    }
    expect([...restored]).toEqual(
      [starter === "turtle" ? "tap" : starter === "fox" ? "ovens" : "beam", "door", "trainOut"],
    );
    expect(beats.has("unfold")).toBe(starter === "turtle");
    expect(beats.has("bank")).toBe(starter !== "turtle");
    expect(beats.has("door")).toBe(true);
    expect(beats.has("longWay")).toBe(true);
    expect(canvas.dataset.shot).toBe("train");
    expect(g.j.available.home.run.longWay).toEqual({
      beat: "trainOut",
      choice: "grow",
    });
  },
);

it("holds creek prompts through speech and starts the full heal on the stream beat", () => {
  const g = plaza();
  g.j.initialized = true;
  g.j.run.starter = "turtle";
  g.j.creek();
  const speak = vi.mocked(sound.readAloud);
  const tick = (ms: number) => g.j.tickOuting(ms);
  const tap = (...actions: string[]) =>
    actions.forEach((action) => g.act("brook:" + action));
  expect(g.j.creekCue).toBe("reedMill");
  tick(3200);
  expect(g.j.creekCue).toBe("reedFork");
  tap("planks");
  tick(3000);
  expect(g.j.creekCue).toBe("reedJump");
  sound.speaking = true;
  try {
    tick(3000);
    expect(g.j.creekCue).toBe("reedJump");
  } finally {
    sound.speaking = false;
  }
  tick(1);
  expect(g.j.creekCue).toBe("reedLunge");
  tick(3200);
  expect(g.j.creekCue).toBe("reedRun");
  tap("swimmer", "strike", "bite");
  expect(g.j.creekCue).toBe("reedRun");
  speak.mockClear();
  tap("go");
  expect(g.j.creekCue).toBeUndefined();
  tick(1033);
  expect(speak).not.toHaveBeenCalled();
  tick(318);
  expect(speak).not.toHaveBeenCalled();
  tick(1);
  expect(g.j.creekCue).toBe("reedHeal");
  expect(speak).toHaveBeenCalledTimes(1);
  tick(1500);
  expect(g.j.creekCue).toBe("reedFirst");
  g.j.run.seed = 8;
  tap("run");
  tick(1800);
  expect(g.j.creekCue).toBe("reedAway");
  tick(1700);
  tap("tilt");
  expect(g.j.creekCue).toBe("poolFit");
  tick(3200);
  expect(g.j.creekCue).toBe("poolMore2");
  expect(g.j.waitingForQuestion).toBe(false);
  tap("digit4", "check");
  tick(4000);
  expect(g.j.creekCue).toBe("poolFixed");
  const startVoice = () => { sound.speaking = true; };
  speak.mockImplementationOnce(startVoice).mockImplementationOnce(startVoice);
  try {
    tick(3500);
    expect(sound.fx).toHaveBeenCalledWith("win", 0.13);
    for (const cue of ["reedPins", "pinShell"]) {
      expect(g.j.creekCue).toBe(cue);
      expect(speak).toHaveBeenLastCalledWith(cue, expect.anything());
      const screen = story(g, "");
      for (const action of ["brook:wear", "brook:wheel", "brook:pool", "bag"])
        expect(screen).toContain(`data-act="${action}" disabled`);
      tap("wear", "pool", "wheel");
      expect(g.j.setShellPin(true)).toBe(false);
      tick(5000);
      expect(g.j.creekCue).toBe(cue);
      expect(g.j.run.reeds?.phase).toBe("pins");
      sound.speaking = false;
      tick(1);
    }
  } finally {
    sound.speaking = false;
  }
  expect(story(g, "")).not.toContain('data-act="brook:wear" disabled');
  expect(g.j.canChangePin()).toBe(true);
  tap("wear");
  expect(g.j.creekCue).toBe("pinWear");
  tap("pool");
  expect(g.j.creekCue).toBe("poolInvite");
  tap("book", "call");
  tick(1100);
  expect(g.j.creekCue).toBeUndefined();
  tap("invite");
  tick(1000);
  expect(g.j.creekCue).toBeUndefined();
  tick(100);
  expect(g.j.creekCue).toBe("poolDive");
});

it.each([
  ["skip", true, true],
  ["skip", false, false],
  ["help", true, false],
  ["miss", true, false],
  ["alone", false, true],
] as const)(
  "keeps lastAlone across a reload at the pool (%s, Gate %s, result %s)",
  (way, gate, result) => {
    const g = plaza();
    g.j.initialized = true;
    g.j.run.lastAlone = gate;
    g.j.creek();
    const tick = () => g.j.tickOuting(4000);
    const tap = (...actions: string[]) =>
      actions.forEach((a) => g.act("brook:" + a));
    tap("high");
    tick();
    if (way !== "skip") {
      tap("tilt");
      tick();
      expect(g.j.run.reeds?.board?.level).toBe(gate ? "M2" : "M1");
      if (way === "help") tap("help");
      if (way === "miss") tap("digit3", "check");
      if (way === "alone") tap("stone", "undo0", "digit4", "check");
      tick();
      if (way === "alone") tick();
    }
    g.j.restore("home");
    if (way === "alone") {
      tap("wheel");
      expect(g.j.run.reeds?.phase).toBe("pins");
      tick();
      expect(g.j.creekCue).toBe("pinShell");
    }
    tap("wheel");
    expect(g.j.run.reeds?.phase).toBe("wheel");
    expect(g.j.run.lastAlone).toBe(result);
    const page = report(g);
    if (way === "skip") expect(page).not.toContain("Willow Creek ·");
    if (way === "alone")
      expect(page).toContain("Willow Creek · 6 + 4 = 10 · Solved independently");
    if (way === "miss") {
      expect(page).toContain("Willow Creek · 6 + ? = 10 · In progress");
      expect(page).toContain("M2 · Answers (1) 3");
    }
    if (way === "help") expect(page).toContain("Hints (1) " + lines.poolSpots);
  },
);

it.each(["mirror", "spring"] as const)(
  "keeps the crossing visible until the mill replaces the village on the %s route",
  (route) => {
    const { g } = game();
    Object.assign(g, { place: vi.fn() });
    g.lastRoute = route;
    g.j.creek(route === "spring");
    g.act("brook:high");
    g.j.tickOuting(3000);
    g.act("brook:wheel");
    g.act("brook:follow");
    expect(g.j.run.reeds?.phase).toBe("crossing");
    const areas: string[] = [];
    vi.spyOn(g.ui, "render").mockImplementation(() => {
      areas.push(g.area);
    });
    g.j.tickOuting(3000);
    expect(g.mode).toBe("busy");
    expect(g.area).toBe("village");
    g.active!.tick(0.92);
    expect(g.ui.fade).toHaveBeenCalledWith(0.92, false);
    expect(areas).toEqual([]);
    g.active!.end();
    expect(areas).toEqual(["mill"]);
    expect(g.line).toBe(route === "mirror" ? "flowers" : "top");
  },
);

it("lets the child leave, retry or watch Guard after a lost Gate charge", () => {
  const g = plaza();
  g.j.jump("split");
  g.losses = 1;
  g.fight.hp = 1;
  g.act("digit:9");
  g.act("check");
  expect(g.mode).toBe("lost");
  expect(g.line).toBe("lostCharge2");
  expect(g.losses).toBe(2);
  const dead = structuredClone(g.fight);
  g.act("guardDemo");
  expect(g.fight).toEqual(dead);
  expect(g.line).toBe("lostCharge2");
  g.act("leave");
  expect(g.inFight).toBe(false);
  expect(g.mode).toBe("roam");
  g.enterBattle(true);
  expect(g.fight.hp).toBe(8);
  expect(g.fight.route).toBeUndefined();
});

it("reserves the Gate rush advice for a rush, even after a wrong answer", () => {
  const g = plaza();
  g.j.jump("split");
  g.fight.hp = 2;
  for (const id of ["digit:2", "check", "strike", "bite", "go"]) g.act(id);
  expect(g.mode).toBe("lost");
  expect(g.line).toBe("lostCharge2");
  const h = plaza();
  h.j.jump("split");
  h.fight.hp = 1;
  h.power("mirror", 1);
  for (const id of ["strike", "bite", "go"]) h.act(id);
  expect(h.mode).toBe("lost");
  expect(h.line).toBe("lost");
});

it.each([false, true])("keeps ordinary Brack losses neutral through Continue, starting shield %s", async shield => {
  const g = plaza();
  g.j.initialized = true;
  g.store = shield;
  g.j.boss();
  for (const id of [...bounce, ...dropBell, "spring", "digit:1", "digit:1", "check"]) g.act(id);
  expect(g.fight).toMatchObject({ hp: shield ? 2 : 1, refillPaused: true });
  for (const id of ["strike", "bite", "go"]) g.act(id);
  if (shield) {
    expect(g.fight.hp).toBe(1);
    g.act("spring");
    expect(g.j.run.task?.pair).toEqual([9, 5]);
    for (const id of ["digit:1", "digit:4", "check", "releasePower", "strike", "bite", "go"])
      g.act(id);
    expect(g.fight).toMatchObject({ route: "spring", enemy: 12 });
  }
  expect(g.mode).toBe("lost");
  expect(g.line).toBe("lostCharge2");
  const h = plaza();
  h.j.available.home = await load("home");
  h.j.restore("home");
  expect(h.mode).toBe("lost");
  expect(h.line).toBe("lostCharge2");
});

it("keeps Brack's paid miss off the board through Continue and offers a new pair after Guard", async () => {
  const g = plaza();
  g.j.initialized = true;
  g.j.boss();
  for (const id of [...dropBell, "spring"]) g.act(id);
  expect(g.j.run.task).toMatchObject({
    pair: [7, 5],
    boardLevel: "S3",
    support: "S3",
  });
  const saved = structuredClone(g.fight);
  for (const id of ["tip", "voice", "pile", "digit:9", "erase", "check"])
    g.act(id);
  expect(g.fight).toEqual(saved);
  expect(g.mode).toBe("math");
  expect(g.j.run.task?.support).toBe("S2");
  const gloveCalls = () => vi.mocked(sound.readAloud).mock.calls.filter(([id]) => id === "tenGlove").length;
  const initial = gloveCalls();
  g.act("pile");
  g.act("pile");
  expect(gloveCalls()).toBe(initial + 1);
  g.act("digit:9");
  g.act("check");
  expect(g.mode).toBe("plan");
  expect(g.fight.hp).toBe(saved.hp - 2);
  expect(g.fight.route).toBeUndefined();
  const h = plaza();
  h.j.available.home = await load("home");
  h.j.restore("home");
  expect(h.mode).toBe("plan");
  expect(h.fight.hp).toBe(saved.hp - 2);
  h.act("guard");
  expect(h.mode).toBe("choose");
  h.act("mirror");
  expect(h.j.run.mathAttempts?.at(-1)).toMatchObject({
    pair: [7, 5],
    answers: [9],
    outcome: "miss",
    alone: false,
  });
  expect(h.j.run.task).toMatchObject({
    pair: [9, 5],
    boardLevel: "S2",
    responses: [],
    digits: "",
  });
  h.act("pile");
  expect(gloveCalls()).toBe(initial + 2);
  h.fight.hp = 1;
  h.losses = 1;
  h.act("digit:9");
  h.act("check");
  expect(h.line).toBe("lostCharge2");
  h.act("assist");
  expect(h.line).toBe("lostCharge2");
  h.act("retry");
  expect(h.fight.hp).toBe(10);
  expect(h.line).toBe("bell");
  for (const id of [...weakenBell, ...pounce, "spring"]) h.act(id);
  expect(h.j.run.task).toMatchObject({ pair: [8, 3], boardLevel: "S2" });
  h.act("pile");
  h.act("pile");
  expect(gloveCalls()).toBe(initial + 3);
});

it("gives Pounce advice when the bell and final heart fall together", async () => {
  const g = plaza();
  g.j.initialized = true;
  g.j.boss();
  g.losses = 1;
  g.fight = aimBrack({ ...g.fight, bounces: 2, bell: 3, hp: 1 }, "bell");
  for (const id of ["strike", "bite", "go"]) g.act(id);
  expect(g.mode).toBe("lost");
  expect(g.line).toBe("lostDrop");
  const h = plaza();
  h.j.available.home = await load("home");
  h.j.restore("home");
  expect(h.line).toBe("lostDrop");
  const demo = vi.spyOn(h, "rescueBeat");
  h.act("assist");
  expect(demo.mock.calls.at(-1)?.[0]).toBe("pounce");
  expect(h.line).toBe("lostDrop");
  expect(h.fight).toMatchObject({ hp: 0, bell: 0, outcome: "lost" });
  h.act("retry");
  expect(h.line).toBe("bell");
  for (const id of ["target:bell", "strike", "flame", "go"]) h.act(id);
  expect(h.fight).toMatchObject({ bell: 4, hp: 9, bounces: 1 });
});

it("waits for a bounce before the hint and a second bounce before Pounce, then returns a defeated team to the goal", () => {
  const g = plaza();
  g.j.run.recruit = true;
  g.j.boss();
  g.advanceCue();
  expect(g.line).toBe("newplan");
  vi.mocked(sound.readAloud).mockClear();
  for (const id of bounce) g.act(id);
  expect(g.fight.bell).toBe(9);
  expect(g.line).toBe("bell");
  g.advanceCue();
  expect(g.line).toBe("bell");
  for (const id of bounce) g.act(id);
  expect(g.line).toBe("bellPounce");
  expect(vi.mocked(sound.readAloud).mock.calls.map(([id]) => id)).toEqual([
    "bell",
    "bellPounce",
  ]);
  g.fight.hp = 1;
  g.act("strike");
  g.act("bite");
  g.act("go");
  expect(g.line).toBe("lostBell");
  g.losses = 2;
  const before = structuredClone(g.fight);
  const demo = vi.spyOn(g, "rescueBeat");
  g.act("assist");
  expect(demo.mock.calls.at(-1)?.[0]).toBe("pounce");
  expect(g.fight).toEqual(before);
  expect(g.line).toBe("lostBell");
  g.act("leave");
  expect(g.j.run.page).toBe("meet");
  expect(g.line).toBe("homeGoal");
});

it.each([
  ["spring", "heavyA", "Scout"],
  ["mirror", "heavyB", "Biscuit"],
] as const)(
  "repeats the %s warning after an ignored charge, Continue and retry",
  async (route, warning, nickname) => {
    const g = plaza();
    g.j.initialized = true;
    g.j.run.recruit = true;
    // The pin gives enough room to survive one ignored charge.
    g.j.run.reeds = { ...enterReeds(0), phase: "wheel", worn: "shell" };
    g.j.page("meet", "crumbTeam");
    g.act("nickname:" + nickname);
    g.advanceCue();
    g.act("toBridge");
    g.act("face");
    for (const id of [
      ...dropBell,
      route,
      "digit:1",
      "digit:2",
      "check",
      "releasePower",
    ])
      g.act(id);
    const beat = vi.spyOn(g, "rescueBeat");
    const voice = vi.mocked(sound.readAloud).mockClear();
    const attack = (player: Millbrook) => {
      for (const id of ["strike", "bite", "go"]) player.act(id);
    };
    for (let i = 0; i < 3 && g.fight.enemy > 10; i++) attack(g);
    expect(g.line).toBe(warning);
    const banner = "Brack's getting ready to charge at " + nickname + "!";
    expect(beat.mock.calls.at(-1)?.[4]?.detail).toBe(banner);
    attack(g);
    expect(beat.mock.calls.at(-2)?.[4]?.detail).toBe(banner);
    expect(voice.mock.calls.filter(([id]) => id === warning)).toHaveLength(2);
    const h = plaza();
    await h.j.boot();
    voice.mockClear();
    h.act("resume");
    expect(h.fight.hp).toBe(g.fight.hp);
    expect(h.line).toBe(warning);
    expect(voice.mock.calls.map(([id]) => id)).toEqual([warning]);
    attack(h);
    expect(h.mode).toBe("lost");
    expect(h.line).toBe("lostBoss");
    voice.mockClear();
    for (const id of ["retry", ...dropBell]) h.act(id);
    for (let i = 0; i < 3 && h.fight.enemy > 10; i++) attack(h);
    expect(h.line).toBe(warning);
    expect(voice.mock.calls.filter(([id]) => id === warning)).toHaveLength(1);
  },
);

it("reveals both hits on contact and carries a single bell line into the choice", () => {
  const { g } = game();
  g.j.run.recruit = true;
  g.j.boss();
  const voice = vi.mocked(sound.readAloud).mockClear();
  const fx = vi.mocked(sound.fx).mockClear();
  const frame = (u: number) => {
    g.active!.tick(u);
    return rampUI(g, "", "", "");
  };
  const finish = () => {
    const action = g.active!;
    action.tick(1);
    g.active = undefined;
    action.end();
  };
  for (const id of bounce) g.act(id);
  frame(0.47);
  expect(fx).not.toHaveBeenCalledWith("clang");
  frame(0.48);
  expect(fx).toHaveBeenCalledWith("clang");
  finish();
  finish();
  for (const id of weakenBell) {
    g.act(id);
    if (id === "go") {
      finish();
      finish();
    }
  }
  expect(g.fight).toMatchObject({ bell: 3, hp: 6 });
  voice.mockClear();
  fx.mockClear();
  for (const id of pounce) g.act(id);
  const leap = frame(0.47);
  expect(leap).toContain("Pounce!");
  expect(leap).toContain("♥ 24 / 24");
  expect(leap).not.toMatch(/lost|bell's down/);
  const hit = frame(0.48);
  expect(hit).toContain("♥ 22 / 24");
  expect(hit).toContain("Brack lost 2 ♥");
  expect(hit).not.toContain("bell's down");
  expect(voice).not.toHaveBeenCalled();
  finish();
  const approach = frame(0.51);
  expect(approach).toContain(lines.bellSpill);
  expect(approach).toContain("♥ 6 / 10");
  expect(approach).not.toContain("Brack hit you");
  expect(fx).not.toHaveBeenCalledWith("hurt");
  const reply = frame(0.52);
  expect(reply).toContain("♥ 5 / 10");
  expect(reply).toContain("Brack hit you. You lost 1 ♥");
  expect(fx).toHaveBeenCalledWith("hurt");
  finish();
  expect(g.mode).toBe("choose");
  expect(rampUI(g, "", "", "")).toContain(lines.bellSpill);
  expect(voice.mock.calls.map(([id]) => id)).toEqual(["bellSpill"]);
  g.power("spring", 2);
  expect(frame(0.74)).toContain("♥ 22 / 24");
  expect(frame(0.75)).toContain("♥ 20 / 24");
});

it("keeps the same damage totals and gives the scrape no damage number", () => {
  const g = plaza();
  g.j.run.recruit = true;
  g.j.run.reeds = { ...enterReeds(0), phase: "wheel", worn: "shell" };
  g.j.boss();
  const beat = vi.spyOn(g, "rescueBeat");
  for (const id of [
    ...dropBell,
    "spring",
    "digit:1",
    "digit:2",
    "check",
    "releasePower",
    "strike",
    "bite",
    "go",
    "strike",
    "bite",
    "go",
    "guard",
  ])
    g.act(id);
  expect(
    beat.mock.calls.map(([key, , , , extra]) => [key, extra?.detail]),
  ).toEqual([
    ["pair", "The bell blocked your hit"],
    ["reply", undefined],
    ["pair", "The bell lost 3 ♥"],
    ["reply", "Brack hit you. You lost 1 ♥"],
    ["pair", "The bell lost 3 ♥"],
    ["reply", "Brack hit you. You lost 1 ♥"],
    ["pounce", "Brack lost 2 ♥"],
    ["reply", "Brack hit you. You lost 1 ♥"],
    ["refill", "Your extra sparks hit Brack. He lost 2 ♥"],
    ["pair", "You hit Brack. He lost 5 ♥"],
    ["reply", "Brack hit you. You lost 1 ♥"],
    ["pair", "You hit Brack. He lost 5 ♥"],
    ["scrape", "Brack's getting ready to charge at Crumb!"],
    ["guard", "You're holding the wall"],
  ]);
  expect(beat.mock.calls[1][4]).toMatchObject({ shell: true, saved: 2 });
  expect(g.j.run.rows.at(-1)).toMatchObject({
    demonstratedSkills: [],
    strategy: null,
    independent: true,
  });
  expect(g.j.run.safe).toBe(true);
});

it("resumes between the basket landing and the lift question without replaying the drop", async () => {
  const g = plaza();
  g.j.initialized = true;
  g.area = "mill";
  g.j.page("lift");
  g.act("powerLift");
  const h = plaza();
  h.j.available.home = await load("home");
  h.j.restore("home");
  expect(h.line).toBe("liftIn");
  h.advanceCue();
  expect(h.mode).toBe("math");
  expect(h.line).toBe("liftSparks");
  expect(h.j.run.task?.responses).toEqual([]);
});

it("separates a Snack from the friend's hit on the result banner", () => {
  const g = plaza();
  g.j.boss();
  const beat = vi.spyOn(g, "rescueBeat");
  for (const id of [
    ...dropBell,
    "mirror",
    "digit:1",
    "digit:2",
    "check",
    "releasePower",
    "snack",
    "bite",
    "go",
  ])
    g.act(id);
  expect(
    beat.mock.calls.find(([, , , , extra]) => extra?.snack)?.[4],
  ).toMatchObject({
    title: "Snack",
    detail: "You got 3 ♥ back\nBrack lost 1 ♥",
  });
});

it.each([1, 2] as const)("speaks each fill, full tap and undo on S2 step %i", step => {
  const g = plaza();
  g.j.run.lastAlone = step === 1;
  g.j.ask(step, step === 1 ? "lift" : "spring");
  settleBoard(g);
  const ten = step === 1 ? "tenWheel" : "tenGlove";
  const need = step === 1 ? 2 : 3;
  const read = vi.mocked(sound.readAloud).mockClear();
  pileBounce.mockClear();
  for (let i = 0; i < need; i++) g.act("pile");
  expect(read).toHaveBeenCalledTimes(1);
  expect(read).toHaveBeenLastCalledWith(ten, expect.anything());
  expect(pileBounce).not.toHaveBeenCalled();
  if (step === 1) {
    for (const cmd of ["digit:1", "digit:0", "check"]) g.act(cmd);
    expect(read).toHaveBeenLastCalledWith("hintLeftWheel", expect.anything());
  }
  const before = read.mock.calls.length;
  for (const taps of [1, 2]) {
    g.act("pile");
    expect(g.j.run.task?.moved).toHaveLength(need);
    expect(pileBounce).toHaveBeenCalledTimes(taps);
    expect(g.line).toBe(ten);
    expect(read).toHaveBeenCalledTimes(before + taps);
    expect(read).toHaveBeenLastCalledWith(ten, expect.anything());
  }
  g.act("back:0");
  expect(read).toHaveBeenCalledTimes(before + 3);
  expect(read).toHaveBeenLastCalledWith(g.line, expect.anything());
  g.act("pile");
  expect(read).toHaveBeenCalledTimes(before + 4);
  expect(read).toHaveBeenLastCalledWith(ten, expect.anything());
});

it("gives the next lift help after two misses before a quick third answer, even across Continue", async () => {
  const g = plaza();
  g.j.initialized = true;
  g.area = "mill";
  g.j.page("lift");
  g.j.ask(1, "lift");
  const hearts = g.j.run.millHp;
  for (const id of ["digit:3", "check", "digit:1", "digit:5", "check"])
    g.act(id);
  expect(g.line).toBe("hintOnce");
  expect(g.j.run.task).toMatchObject({
    hints: ["helpFillWheel"],
    queued: ["helpFillWheel"],
    glow: true,
  });
  const h = plaza();
  h.j.available.home = await load("home");
  h.j.restore("home");
  settleBoard(h);
  expect(h.line).toBe("helpFillWheel");
  for (const id of ["digit:3", "check", "digit:1", "digit:3", "check"])
    h.act(id);
  expect(h.j.run.millHp).toBe(hearts);
  expect(h.j.run.mathAttempts?.at(-1)).toMatchObject({
    alone: false,
    answers: [3, 15, 3, 13],
    help: ["helpFillWheel", "helpCountOn"],
    outcome: "solved",
  });
});

it("reports missed Gate asks and counts help on the open one exactly once", () => {
  const g = plaza();
  g.j.jump("split");
  for (const id of ["digit:0", "check", "guard", "mirror", "tip"])
    g.act(id);
  const current = report(g);
  expect(current).toContain("1 attempt · 0 solved");
  expect(current).toContain("7 + ? = 10 · Missed · M1");
  expect(current).toContain("In progress · 8 + ? = 10 · 1 hint.");
  expect(current).toContain("0 assisted · 1 hint</h3>");
  expect(current).not.toContain("Play a charge");
  g.act("digit:2");
  g.act("check");
  const solved = report(g);
  expect(solved).toContain("2 attempts · 1 solved");
  expect(solved).toContain("8 + 2 = 10 · M1");
  expect(solved).toContain("1 assisted · 1 hint</h3>");
  expect(solved).not.toContain("In progress");
});

it("keeps Whistle at the path until the pass is taken and saves Post entry exactly once", async () => {
  const { arriveEast, eastSnapshot, commitEast } = await import("../src/east/restore");
  const { dispatch, stamp } = await import("../src/east/route");
  const { finished } = await import("../src/east/stage");
  const { g } = game();
  const run = g.j.run;
  run.done = run.recruit = run.safe = true;
  run.name = "Biscuit";
  const s = run.expedition = createExpedition(run.starter);
  Object.assign(s, { map: "forest", step: 24, view: "world" });
  arriveEast(run, true);
  let state = eastSnapshot(run, "home", true, false);
  expect(dispatch(state, { ...stamp(state), type: "visit", target: "bird" })).toBe(state);
  state = dispatch(state, { ...stamp(state), type: "visit", target: "tess" });
  while (state.phase === "cue" && state.stop === 24)
    state = dispatch(state, finished(stamp(state), state.cue!.id));
  expect(state.stop).toBe(25);
  expect(state.gear.pass).toBe(true);
  expect(state.purse.coins).toBe(56);
  commitEast(run, state);
  state = eastSnapshot(structuredClone(run), "home", true, false);
  expect(state.crumb.name).toBe("Biscuit");
  expect(state.cue?.id).toBe("row49.5b");
  state = dispatch(state, finished(stamp(state), state.cue!.id));
  state = dispatch(state, { ...stamp(state), type: "visit", target: "bird" });
  while (state.phase === "cue" && state.lines?.length)
    state = dispatch(state, finished(stamp(state), state.cue!.id));
  const follow = finished(stamp(state), state.cue!.id);
  const post = dispatch(state, follow);
  expect(post).toMatchObject({ stop: 26, phase: "post", purse: state.purse });
  expect(post.roster).not.toContain("bird");
  expect(dispatch(post, follow)).toBe(post);
});

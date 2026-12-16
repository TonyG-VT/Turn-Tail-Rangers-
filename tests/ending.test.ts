import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { flip, resolve, start } from "../src/battle";
import { arrival, endingFrame } from "../src/ending";
import { createExpedition, stops } from "../src/expedition";
import { Interface } from "../src/interface";
import { board, story } from "../src/screens";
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
vi.mock("../src/sound", () => ({
  image: (key: string) => key,
  url: (key: string) => key,
  preferences: { motion: true, voice: true, effects: false },
  sound: {
    activated: true,
    hush: vi.fn(),
    fx: vi.fn(),
    step: vi.fn(),
    readAloud: vi.fn(),
  },
}));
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
  vi.stubGlobal("document", { hidden: false, querySelector: () => ({}) });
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
    trail: { start: vi.fn(), restore: vi.fn() },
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

it("Pounce, Mirror and the last hit lead through the two hinges, Nell, the latch and train to Otto", () => {
  const { g, spoken, canvas } = game();
  g.j.run.recruit = true;
  g.j.page("brack");
  expect(story(g, "")).toContain("charging at Crumb");
  g.act("face");
  expect(g.fight).toMatchObject({ hp: 10, boss: true, bell: 3 });
  const pounce = resolve(g.fight, "strike", "flame").next;
  expect(pounce.bell).toBe(0);
  g.fight = resolve(flip(pounce, "mirror", 2), "guard", "bite").next;
  for (let i = 0; i < 4; i++) g.fight = resolve(g.fight, "strike", "bite").next;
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
  const shots = new Set<string>();
  vi.mocked(sound.readAloud).mockClear();
  let now = 100;
  vi.spyOn(performance, "now").mockImplementation(() => now);
  try {
    for (let i = 0; i < arrival * 30; i++) {
      now = 100 + (i * 1000) / 30;
      g.update(now, 1000 / 30);
      shots.add(canvas.dataset.shot);
      expect(g.j.run.open || g.j.run.done).toBe(false);
    }
    expect(g.trail.start).not.toHaveBeenCalled();
    now += 40;
    g.update(now, 40);
  } finally {
    vi.restoreAllMocks();
  }
  expect([...shots]).toEqual([
    "retreat",
    "ramp",
    "road",
    "cliff",
    "longWay",
    "fence",
    "latch",
    "gate",
    "mom",
    "train",
  ]);
  expect(spoken).toEqual(["brack", "bell", "wonBoss"]);
  expect(vi.mocked(sound.readAloud).mock.calls.map(([key]) => key)).toEqual([
    "wonBoss",
    "nellCliff",
    "nellLongWay",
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
    expect(endingFrame(20.5, motion)).toMatchObject({ lift: 1, gate: 0 });
    expect(endingFrame(21.9, motion).gate).toBeGreaterThan(0.95);
    expect(endingFrame(22.5, motion).travel).toBe(0);
    expect(endingFrame(24.7, motion).travel).toBeGreaterThan(0);
  },
);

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
      g.mode = "busy";
      tick(1);
      end();
    },
  });
  return g;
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

for (const starter of ["fox", "turtle", "bat"] as const) {
  for (const route of ["mirror", "spring"] as const) {
    it(`walks the first chapter from ranger to creek with ${starter} and ${route}`, () => {
      const g = plaza();
      vi.mocked(sound.readAloud).mockClear();
      g.j.page("ranger");
      g.act("skin:0");
      g.act("starter:" + starter);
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
      g.act(route);
      const t = g.j.run.task!;
      expect(t.pair).toEqual([7, 4]);
      g.act("spark:0");
      g.act("spark:3");
      g.act("back:0");
      g.act("spark:2");
      g.act("check");
      expect(t.moved).toEqual([3, 2]);
      expect(g.fight).toMatchObject({ hp: 7, round: 3 });
      expect(g.line).toBe("gateCheck");
      g.act("spark:1");
      g.act("check");
      g.act("check");
      expect(g.j.run.rows).toHaveLength(1);
      expect(g.j.run.rows[0]).toMatchObject({
        outside: 1,
        grouped: [3, 2, 1],
        initial: false,
      });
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
        "gateCheck",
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
      g.act("check");
      expect(g.line).toBe("mirrorLock");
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

it("keeps the Gate sum hidden even after a miss and gives only the Gate overfill hint", () => {
  const g = plaza();
  g.j.jump("split");
  const checkQuestion = () => {
    const html = board(g, "");
    expect(html).toContain("<h1>7 + ? = 10</h1>");
    expect(html).toContain("<b>Glove</b>");
    expect(html).not.toMatch(/Glove ·|7 \+ [0-9]/);
  };
  checkQuestion();
  for (const act of ["spark:0", "spark:1", "check", "spark:2", "spark:3"]) {
    g.act(act);
    checkQuestion();
  }
  expect(g.j.run.task?.moved).toEqual([0, 1, 2]);
  expect(g.line).toBe("gateExtra");
  expect(board(g, "")).toContain(lines.gateExtra);
  expect(sound.readAloud).toHaveBeenLastCalledWith(
    "gateExtra",
    expect.anything(),
  );
  g.act("check");
  expect(g.fight.route).toBe("mirror");
});

it.each(["latchHint", "latchTry"])(
  "loads a B5 %s save at the beetle with the shield charm intact",
  async (line) => {
    const { save, load } = await import("../src/saves");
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

it("resumes B5 overfill and reward saves without losing sparks or awarding a second jacket", () => {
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
  for (let i = 0; i < 4; i++) g.act("spark:" + i);
  const task = g.j.available.preview.run.task;
  task.prompt = "extra";
  task.hints = ["extra"];
  resumeB5("extra");
  expect(g.line).toBe("gateExtra");
  expect(g.j.run.task).toMatchObject({ prompt: "gateExtra", moved: [0, 1, 2] });
  g.act("check");
  g.act("guard");
  // B5 showed "jacket" first, then "won" once the jacket was equipped.
  resumeB5("jacket");
  expect(g.line).toBe("won");
  expect(g.jacket).toBe(false);
  g.act("explore");
  expect(g.line).toBe("jacket");
  g.j.restore("preview");
  expect(g.line).toBe("jacket");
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
    const { save, load } = await import("../src/saves");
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

it("keeps the moved sparks, teaching Guard and charge when resuming after a miss", async () => {
  const { load } = await import("../src/saves");
  const g = plaza();
  g.j.initialized = true;
  g.j.jump("split");
  g.act("spark:2");
  g.act("check");
  const h = plaza();
  h.j.available.preview = await load("preview");
  h.j.restore("preview");
  expect(h.mode).toBe("math");
  expect(h.j.run.task?.moved).toEqual([2]);
  expect(h.fight).toMatchObject({ round: 3, hp: 7 });
  h.act("check");
  expect(h.fight).toMatchObject({ round: 4, hp: 7 });
  h.act("spark:0");
  h.act("spark:3");
  h.act("check");
  expect(h.fight).toMatchObject({
    round: 4,
    hp: 7,
    shield: 1,
    route: "mirror",
  });
  expect(h.j.run.rows).toHaveLength(1);
});

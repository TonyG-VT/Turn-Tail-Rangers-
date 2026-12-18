import { trailParty } from "../src/expedition";
import { describe, expect, it, vi } from "vitest";
import { paintCreek } from "../src/longwayCreek";
import { readFileSync } from "node:fs";
import { packedAudio } from "../tools/packed-audio.mjs";
import {
  LongWay,
  growFromPack,
  packAction,
  type Starter,
  type Way,
  type Input,
  type Beat,
} from "../src/longway";
import { traceMap, mapMarks, mapPoint } from "../src/longwayMap";
import type { Run } from "../src/journey";
import lines from "../src/longwayLines.json";
import { crew } from "../src/valley";
import { enterReeds } from "../src/reeds";
import { createExpedition } from "../src/expedition";
import { collectBakeryMark, rescueMarks } from "../src/rescue";
import { lessons, work } from "../src/academy";

function setup(
  starter: Starter,
  repair = true,
  jacket = true,
  checkpoint?: Way,
) {
  const run = {
    starter,
    reeds: { ...enterReeds(0), mark: repair ? starter : undefined },
    safe: true,
    recruit: true,
    rows: [],
    longWay: checkpoint,
  } as unknown as Run;
  const saves: Way[] = [];
  const way = new LongWay(run, jacket, () =>
    saves.push(structuredClone(run.longWay!)),
  );
  if (!checkpoint) way.checkpoint("cliff");
  return { way, saves };
}

describe("Nell's road", () => {
  it("waits for a finger, keeps the last point off-road, and accepts a continuous drag", () => {
    let p = 0;
    expect(
      traceMap(0, ...([mapPoint(1).x, mapPoint(1).y] as const), true),
    ).toBe(0);
    for (let i = 0; i <= 250; i++) {
      const { x, y } = mapPoint(i / 250);
      p = traceMap(p, x, y, false);
      if (i === 125) {
        expect(p).toBeCloseTo(0.5, 2);
        expect(traceMap(p, 712, 460, false)).toBe(p);
        expect(traceMap(p, 60, 60, true)).toBe(p);
      }
    }
    expect(p).toBe(1);
  });
  it("finishes one tap at a time and never goes backwards", () => {
    let p = 0;
    for (const [index, { x, y }] of mapMarks.entries()) {
      p = traceMap(p, x, y, true);
      expect(p).toBeCloseTo(index / (mapMarks.length - 1));
      expect(traceMap(p, 205, 462, true)).toBe(p);
    }
    expect(p).toBe(1);
  });
});

const path = [
  "cliff",
  "lever",
  "blocked",
  "river",
  "map",
  "road",
  "trace",
  "train",
  "bakery",
];
const fence = ["tracks", "latch", "door", "call"];
function play(way: LongWay, choice: Input) {
  const beats: Beat[] = [];
  for (let i = 0; i < 30; i++) {
    const beat = way.beat!;
    beats.push(beat);
    if (beat === "call") break;
    const input: Input =
      beat === "trace"
        ? "traced"
        : beat === "choice"
          ? choice
          : beat === "tap"
            ? "brace"
            : beat === "ovens" || beat === "beam"
              ? "help"
            : "next";
    if (input !== "next") expect(way.act("next")).toBe(false);
    expect(way.act(input)).toBe(true);
  }
  return beats;
}
for (const starter of ["turtle", "fox", "bat"] as const) {
  const [small, big] = crew[starter];
  it(
    small + " can grow once at ten marks and reach Nell's call at the gate",
    () => {
      const { way, saves } = setup(starter);
      expect(way.marks).toBe(10);
      const route =
        starter === "turtle" ? ["steady", "tap", "unfold", "walk"] :
        starter === "fox" ? ["bank", "walk", "ovens", "lighting", "lit"] :
        ["bank", "walk", "beam", "echo", "found"];
      const beats = play(way, "grow");
      expect(beats).toEqual([
        ...path,
        "earned",
        "choice",
        "grow",
        "grew",
        ...route,
        ...fence,
      ]);
      expect(saves.map((s) => s.beat)).toEqual(beats);
      expect(way.grown).toBe(true);
      expect(way.plank).toBe(starter === "turtle");
      for (const point of [
        "train",
        "grow",
        "walk",
        "tracks",
        "call",
      ] as const) {
        const save = saves.find((s) => s.beat === point)!;
        const restored = setup(starter, true, true, save).way;
        expect(restored.act("grow")).toBe(false);
        expect(play(restored, "grow")).toEqual(
          beats.slice(beats.indexOf(point)),
        );
      }
      const grown = setup(starter, true, true, {
        beat: "grew",
        choice: "grow",
      }).way;
      expect(lines[grown.cue!].text).toBe(small + " grew into " + big + "!");
    },
  );
  it(small + " may stay little and take the bank, even on reload", () => {
    const { way, saves } = setup(starter);
    expect(play(way, "stay")).toEqual([
      ...path,
      "earned",
      "choice",
      "stay",
      "later",
      "bank",
      "walk",
      ...fence,
    ]);
    const restored = setup(
      starter,
      true,
      true,
      saves.find((s) => s.beat === "stay"),
    ).way;
    expect(restored.grown).toBe(false);
    expect(restored.act("grow")).toBe(false);
    expect(play(restored, "grow")).toEqual(["stay", "later", "bank", "walk", ...fence]);
  });
  it(small + " takes the bank without a growth offer below ten marks", () => {
    for (const jacket of [true, false]) {
      const { way } = setup(starter, false, jacket);
      expect(way.marks).toBe(jacket ? 9 : 5);
      expect(play(way, "grow")).toEqual([
        ...path,
        ...(jacket ? ["one", "job"] : ["few"]),
        "bank",
        "walk",
        ...fence,
      ]);
      expect(way.grown).toBe(false);
    }
  });
}

it.each(["ready", "unfold", "bank"] as const)(
  "walks automatically from a saved %s beat and keeps the growth choice",
  (beat) => {
    const choice = beat === "bank" ? "stay" : "grow";
    const { way, saves } = setup("turtle", true, true, { beat, choice });
    expect(way.act("next")).toBe(true);
    expect(saves).toEqual([{ beat: "walk", choice }]);
  },
);

it("packs every new caption's recording with the standalone game", () => {
  const audio = packedAudio({}, lines);
  expect(Object.keys(lines)).toHaveLength(38);
  for (const [cue, line] of Object.entries(lines)) {
    expect(line.ms).toBeGreaterThan(500);
    const path = "longway/" + cue + ".mp3";
    expect(audio[path]).toBe(
      "data:audio/mpeg;base64," + readFileSync("public/" + path, "base64"),
    );
    expect(["Nell", "Narrator"]).toContain(line.speaker);
  }
});

it.each([true, false])(
  "hides both folded plates and draws the bank in depth order (motion %s)",
  (motion) => {
    vi.stubGlobal("devicePixelRatio", 1);
    try {
      const drawImage = vi.fn();
      const context = new Proxy(
        {
          drawImage,
          createRadialGradient: () => ({ addColorStop() {} }),
        },
        { get: (obj, key) => Reflect.get(obj, key) ?? (() => {}) },
      );
      const canvas = {
        clientWidth: 1280,
        clientHeight: 800,
        getContext: () => context,
      } as unknown as HTMLCanvasElement;
      const art = (key: string) =>
        ({ key, width: 728, height: 270 }) as unknown as HTMLImageElement;
      const frame = {
        skin: 0,
        starter: "turtle",
        grown: true,
        t: 1,
        walk: 0,
        unfold: 0,
        hint: "",
        motion,
      } as const;
      const parts = () =>
        drawImage.mock.calls.filter(
          ([sprite]) => sprite.key === "longway-creek/fittings",
        );
      paintCreek(canvas, art, frame);
      expect(parts()).toHaveLength(1);
      drawImage.mockClear();
      paintCreek(canvas, art, { ...frame, unfold: 1 });
      expect(parts()).toHaveLength(3);
      drawImage.mockClear();
      paintCreek(canvas, art, { ...frame, grown: false });
      expect(
        drawImage.mock.calls.slice(-3).map(([sprite]) => sprite.key),
      ).toEqual(["turtle", "opening/smile", "h4"]);
      // Both the small bank view and the walk need two distinct layers.
      for (const walk of [0, 0.45]) {
        drawImage.mockClear();
        paintCreek(canvas, art, { ...frame, starter: "fox", walk });
        const flames = drawImage.mock.calls.filter(
          ([sprite]) => sprite.key === "longway/fox",
        );
        expect(flames).toHaveLength(2);
        expect(flames[0].slice(1)).toEqual([0, 0, 1, 1]);
        expect(flames[1].at(-1)).toBe(127);
      }
    } finally {
      vi.unstubAllGlobals();
    }
  },
);

import { openingFrame, end } from "../src/opening";
it("keeps the opening's frames and captions unchanged through a full departure", () => {
  const frames = () =>
    Array.from({ length: Math.ceil(end * 30) }, (_, frame) =>
      openingFrame(frame / 30),
    );
  const before = frames();
  play(setup("turtle").way, "grow");
  expect(frames()).toEqual(before);
  expect(
    before.filter((f, i) => f.shot !== before[i - 1]?.shot).map((f) => f.shot),
  ).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
  expect(
    before.every(
      (f) => !f.caption || !/Nell's map|marks|Stoneback/.test(f.caption),
    ),
  ).toBe(true);
});

describe("the train party at Eastbank", () => {
  for (const starter of ["turtle", "fox", "bat"] as const) {
    it(`keeps ${starter}'s chosen size and Crumb when the ranger walks`, () => {
      const s = { pet: starter, map: "east" };
      for (const choice of ["grow", "stay", undefined] as const) {
        const { way } = setup(starter, true, true, {
          beat: "trainOut",
          choice,
        });
        for (const walking of [false, true]) {
          const party = trailParty(way.run, s, walking);
          expect(party.art).toBe(
            (choice === "grow" ? "longway/" : walking ? "run" : "") + starter,
          );
          expect(party.size).toBe(
            choice === "grow" ? 127 : starter === "bat" ? 104 : 92,
          );
          expect(party.crumb).toBe(walking ? "runpup" : "opening/smile");
          for (const key of [party.art, party.crumb])
            expect(readFileSync(`public/${key}.webp`).length).toBeGreaterThan(
              0,
            );
        }
      }
    });
  }
  it("keeps old saves little and never draws Crumb twice", () => {
    const run = { starter: "fox", recruit: true } as const;
    expect(trailParty(run, { map: "east", pet: "fox" }, true).art).toBe(
      "runfox",
    );
    expect(
      trailParty(run, { map: "east", pet: "pup" }, false).crumb,
    ).toBeUndefined();
  });
});

it.each(["fox", "bat"] as const)("saves the %s job and its five coins once, even on reload", starter => {
  const { way } = setup(starter, true, true, {beat: "walk", choice: "grow"});
  const trip = way.run.expedition = createExpedition(starter);
  expect(way.act("next")).toBe(true);
  expect(way.act("next")).toBe(false);
  expect(way.act("brace")).toBe(false);
  expect(way.act("help")).toBe(true);
  expect(way.act("help")).toBe(false);
  expect(trip.coins).toBe(10);
  const action = way.run.longWay;
  const resumed = new LongWay(way.run, true, vi.fn());
  expect(resumed.act("next")).toBe(true);
  expect(trip.coins).toBe(15);
  expect(trip.xp).toBe(0);
  way.run.longWay = action;
  expect(resumed.act("next")).toBe(true);
  expect(trip.coins).toBe(15);
  expect(play(resumed, "stay").slice(1)).toEqual(fence);
});

it.each(["fox", "bat", "turtle"] as const)("lets %s grow once from the Pack after staying little", starter => {
  const { way } = setup(starter, true, true, {beat: "trainOut", choice: "stay"});
  const run = way.run;
  expect(growFromPack(run, true, false)).toBe(false);
  run.done = true;
  run.page = "home";
  run.expedition = createExpedition(starter);
  expect(growFromPack(run, true, true)).toBe(false);
  run.expedition.view = "battle";
  expect(growFromPack(run, true, false)).toBe(false);
  run.expedition.view = "world";
  expect(packAction(run, true, false)).toBe("grow");
  expect(growFromPack(run, true, false)).toBe(true);
  expect(run.longWay).toEqual({beat: "trainOut", choice: "grow"});
  const restored = structuredClone(run);
  expect(growFromPack(restored, true, false)).toBe(false);
  expect(trailParty(restored, restored.expedition!, false).grown).toBe(true);
});

it.each(["delivery", "job:6"])("credits one completed bakery job (%s) at nine marks without inventing a pool repair", (source) => {
  const { way } = setup("turtle", false, true, { beat: "trainOut" });
  const run = way.run;
  run.done = true;
  const trip = run.expedition = createExpedition("turtle");
  trip.view = "world";
  // Journey.begin copies past schoolwork, but not past rewards.
  trip.book.push({lesson: 1, source: "delivery"} as typeof trip.book[number]);
  expect(packAction(run, true, false)).toBe("job");
  expect(growFromPack(run, true, false)).toBe(false);
  const order = work(lessons[1][0], source);
  expect(collectBakeryMark(run, true, order)).toBe(false);
  order.done = true;
  expect(collectBakeryMark(run, true, {...order, source: "review"})).toBe(false);
  expect(collectBakeryMark(run, true, {...order, source: "job:5"})).toBe(false);
  expect(collectBakeryMark(run, true, {...order, q: lessons[0][0]})).toBe(false);
  expect(collectBakeryMark(run, true, order)).toBe(true);
  expect(collectBakeryMark(run, true, order)).toBe(false);
  expect(collectBakeryMark(run, true, {...order, source: source === "job:6" ? "delivery" : "job:6"})).toBe(false);
  expect(rescueMarks(run, true).starter).toBe(10);
  expect(run.reeds?.mark).toBeUndefined();
  const saved = structuredClone(run);
  expect(growFromPack(saved, true, false)).toBe(true);
  run.reeds!.mark = "turtle";
  expect(rescueMarks(run, true).starter).toBe(10);
});

it("leaves Eastbank one bend closer to the Hall without skipping the trip home", async () => {
  const { eastMapProgress } = await import("../src/longwayMap");
  const at = (time: number) => mapPoint(eastMapProgress(time, true));
  expect(at(0)).toEqual(mapMarks[1]);
  expect(at(1600)).toEqual(mapMarks[2]);
  expect(at(800).y).toBeLessThan(at(0).y);
  expect(at(800).y).toBeGreaterThan(at(1600).y);
  expect(at(60000)).toEqual(at(1600));
  expect(mapPoint(eastMapProgress(0, false))).toEqual(mapMarks[2]);
});

import { expect, it, vi } from "vitest";
import {
  boardPoint,
  clack,
  grip,
  lip,
  chestOffset,
  railEnds,
  tilt,
  radians,
  latch,
  release,
  impact,
  stageView,
  stride,
  deckPosition,
  runStop,
  cuts,
  end,
  questionHold,
  hinge,
  landing,
  narration,
  openingFrame,
  OpeningClock,
  span,
} from "../src/opening";
import { Journey } from "../src/journey";
import { story } from "../src/screens";
import type { Millbrook } from "../src/main";
import lines from "../src/lines.json";
import { start } from "../src/battle";

vi.mock("../src/sound", () => ({
  preferences: { voice: true },
  image: (id: string) => id,
  sound: { hush: vi.fn(), activated: true },
}));

it("stages the ram between the crossing and the slip, keeps the hinge fixed and lands on dry rock", () => {
  expect(cuts).toEqual([0, 1.33, 4.5, 7, 9, 10.32, 13, 16]);
  expect(openingFrame(6).lever).toBe(0);
  expect(openingFrame(clack - 0.001).lever).toBe(0);
  expect(openingFrame(clack)).toMatchObject({ lever: 0, lift: 0 });
  expect(openingFrame(latch).lever).toBe(1);
  expect(openingFrame(latch).lift).toBe(0);
  expect(openingFrame(latch + 1 / 30).lift).toBe(0);
  expect(openingFrame(6.6).lift).toBeGreaterThan(0);
  let prev = 0;
  for (let i = 0; i <= end * 60; i++) {
    const { t, lift, crumb, lever } = openingFrame(i / 60);
    expect(boardPoint(lift, 0)).toEqual(hinge);
    expect(boardPoint(lift, 0, 94)).toEqual({ x: 992, y: 512 });
    expect(lift).toBeGreaterThanOrEqual(prev);
    expect(lever).toBeGreaterThanOrEqual(openingFrame((i - 1) / 60).lever);
    if (t < clack) expect(lift).toBe(0);
    if (t >= 9 && t < impact) expect(crumb.y).toBeLessThan(landing.y);
    prev = lift;
  }
  expect(openingFrame(9).lift).toBe(48);
  // Through the pivot the paw remains at the same painted point while
  // the center of mass moves away from the hinge.
  const hold = boardPoint(48, lip);
  for (let i = 0; i <= 12; i++) {
    const t = grip + (i * (release - grip)) / 12;
    const { crumb, lift } = openingFrame(t);
    const a = radians(tilt(t, lift));
    expect(crumb.x + 45 * Math.cos(a)).toBeCloseTo(hold.x);
    expect(crumb.y + 45 * Math.sin(a)).toBeCloseTo(hold.y);
  }
  expect(openingFrame(release).crumb.x).toBeGreaterThan(hinge.x + 50);
  const y = (t: number) => openingFrame(t).crumb.y + chestOffset(t).y;
  let prevDrop = 0;
  for (let i = 1; i <= 30; i++) {
    const dt = (impact - release) / 30;
    const t = release + i * dt;
    const x = openingFrame(t).crumb.x + chestOffset(t).x;
    expect(Math.abs(x - (landing.x + chestOffset(impact).x))).toBeLessThan(1);
    const drop = y(t) - y(t - dt);
    expect(drop).toBeGreaterThan(prevDrop);
    prevDrop = drop;
  }
  expect(y((release + impact) / 2) - y(release)).toBeCloseTo(
    (y(impact) - y(release)) / 4,
  );
  expect(openingFrame(impact).crumb).toEqual(landing);
});

it("keeps the same board across cuts and releases through the open section", () => {
  expect(openingFrame(impact - 0.05).shot).toBe(
    openingFrame(impact + 0.25).shot,
  );
  for (const at of [
    1.33,
    4.5,
    5.2,
    7,
    9,
    grip,
    release,
    impact,
    10.32,
    13,
    16,
  ]) {
    const a = openingFrame(at - 0.00001),
      b = openingFrame(at);
    expect(
      Math.hypot(a.crumb.x - b.crumb.x, a.crumb.y - b.crumb.y),
    ).toBeLessThan(0.01);
  }
  let last = 203;
  for (let i = 312; i < grip * 60; i++) {
    const { t, lift, crumb } = openingFrame(i / 60);
    const { along, depth } = deckPosition(t);
    expect(crumb).toEqual(boardPoint(lift, along, depth));
    expect(along).toBeLessThanOrEqual(last);
    expect(depth).toBeGreaterThanOrEqual(0);
    if (depth < 27) {
      expect(along - 76).toBeGreaterThan(railEnds[0] + 5);
      expect(along + 70).toBeLessThan(railEnds[1] - 5);
    }
    last = along;
  }
  expect(last).toBeCloseTo(lip - 45, 0);
});

it("keeps six window shapes inside the painting at one scale, with room for the dogs, brass and shelf", () => {
  for (let i = 0; i < end * 30; i++) {
    const f = openingFrame(i / 30);
    for (const aspect of [1.6, 16 / 9, 2560 / 1080, 4 / 3, 0.75, 390 / 844]) {
      const { x, y, width, height } = stageView(f, aspect);
      expect(width / height).toBeCloseTo(aspect);
      expect(
        x >= 0 && y >= -580 && x + width <= 2048 && y + height <= 1852,
      ).toBe(true);
      expect(f.crumb.x - x).toBeGreaterThan(60);
      expect(x + width - f.crumb.x).toBeGreaterThan(60);
      expect(y + height - f.crumb.y).toBeGreaterThan(8);
      if (f.shot >= 1 && f.shot <= 4) {
        expect(y + height).toBeGreaterThan(746);
        const first = stageView(openingFrame(2), aspect);
        expect((hinge.x - x) / width).toBeCloseTo(
          (hinge.x - first.x) / first.width,
          7,
        );
        expect((hinge.y - y) / height).toBeCloseTo(
          (hinge.y - first.y) / first.height,
          7,
        );
        expect(stageView(f, aspect)).toEqual(first);
      }
      if ([1, 2, 3, 4, 6].includes(f.shot)) {
        expect(x < 635 && x + width > 1480 && y < 236).toBe(true);
        expect(boardPoint(f.lift, span, 94).y - y).toBeGreaterThan(35);
        if (f.shot === 6) expect((746 - y) / height).toBeLessThan(0.85);
        if (aspect > 2) expect((250 - y) / height).toBeGreaterThan(0.075);
      }
      if (aspect > 2 && f.shot === 7) {
        expect((746 - y) / height).toBeLessThan(0.85);
      }
    }
  }
});

it("plants both front and both hind paws on eight staggered strides, then brakes", () => {
  for (let i = 0; i <= 7; i++)
    for (const front of [true, false])
      for (const near of [true, false]) {
        const at = 1.4 + i * 0.5 + (front ? 0 : 0.25) + (near ? 0 : 0.05);
        const contact = stride(at, front, near);
        expect(contact.planted).toBe(true);
        expect(contact.toe >= boardPoint(0, 0, near ? 47 : 51).x).toBe(i >= 4);
        for (let j = 1; j <= 17; j++)
          expect(stride(at + j / 100, front, near)).toEqual(contact);
        if (i < 7)
          expect(stride(at + 0.31, front, near).height).toBeGreaterThan(10);
        else
          expect(contact.toe - runStop).toBe(
            (front ? 18 : -32) + (near ? 0 : 16),
          );
      }
});
it("holds a single reduced-motion pose per beat and uses exactly the existing story", () => {
  for (const [i, at] of cuts.entries()) {
    const last = (cuts[i + 1] ?? end) - 0.001;
    expect(openingFrame(last, false)).toEqual(openingFrame(at, false));
    expect(openingFrame(at).caption).toBe(openingFrame(last, false).caption);
  }
  expect(questionHold - cuts[7]).toBeGreaterThanOrEqual(3);
  expect(openingFrame(narration - 0.01).caption).toBe("");
  expect(
    [openingFrame(narration).caption, openingFrame(16).caption].join(" "),
  ).toBe(lines.story);
});

it("ignores early R, grants a complete replay and emits the picker action only once", () => {
  const time = new OpeningClock();
  expect(time.replay()).toBe(false);
  expect(time.advance(18.9)).toBeUndefined();
  expect(time.replay()).toBe(true);
  expect(time.seconds).toBe(narration);
  expect(time.advance(6.7)).toBeUndefined();
  expect(time.advance(0.2)).toBe("nextScene");
  expect(time.advance(1)).toBeUndefined();
  expect(time.replay()).toBe(false);
});

function setup() {
  const g = {
    mode: "scene",
    area: "village",
    fight: start(),
    heroArt: { body: {} },
    bug: { body: { clearTint: vi.fn() } },
    ui: { fade: vi.fn(), render: vi.fn(), clearToast: vi.fn() },
    setArea: vi.fn(),
    cancelWalk: vi.fn(),
    keys: new Set(),
    seen: new Set(),
    show(mode: string, line: string) {
      Object.assign(this, { mode, line });
    },
  } as unknown as Millbrook;
  g.j = new Journey(g);
  g.j.initialized = true;
  return g;
}
it("routes Play and New game through the opening, then enables the existing picker and friend Back", () => {
  const g = setup(),
    j = g.j;
  for (const prior of [false, true]) {
    if (prior) j.available.home = { run: structuredClone(j.run) };
    j.run.page = "title";
    expect(story(g, "")).toContain(prior ? "New game" : "Play");
    j.act("begin");
    expect(j.run.page).toBe("story");
    expect(story(g, "")).not.toContain("data-primary");
    expect(story(g, "")).not.toContain("nextScene");
    j.first("story"); // Must never query the DOM or read before the landing.
    const clock = new OpeningClock();
    j.act(clock.advance(end)!);
    expect(story(g, "")).toContain("Pick your ranger");
    j.act("skin:1");
    expect(j.run.page).toBe("starter");
    j.act("nextScene");
    expect(j.run.page).toBe("ranger");
  }
});
it.each(["story", "starter"] as const)(
  "Continue bypasses the movie from a %s checkpoint",
  (page) => {
    const g = setup(),
      j = g.j;
    j.available.home = {
      data: { mode: "scene", area: "village", line: page },
      run: { ...j.run, page, skin: 2 },
      seen: [],
    };
    j.act("resume");
    const expected = page === "story" ? "ranger" : page;
    expect(j.run).toMatchObject({ page: expected, skin: 2 });
    expect(g.line).toBe(expected);
  },
);

import { expect, it, vi } from "vitest";
import {
  boardPoint,
  clack,
  slip,
  miss,
  hopStart,
  hopEnd,
  hopLength,
  fallPose,
  footfall,
  runEnd,
  chestOffset,
  railEnds,
  tilt,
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
import { faceChild } from "../src/openingDogs";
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
  expect(cuts).toEqual([0, 1.57, 4.5, 7, 9, 10.32, 13, 16]);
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
  expect(openingFrame(impact).crumb).toEqual(landing);
});

it("moves the boards in one acceleration and deceleration through the stop", () => {
  const start = 6.53,
    stop = 9;
  const angles = Array.from(
    { length: 75 },
    (_, i) => openingFrame(start + (i * (stop - start)) / 74).lift,
  );
  const speeds = angles.slice(1).map((v, i) => v - angles[i]);
  expect(angles[0]).toBe(0);
  expect(angles.at(-1)).toBe(48);
  for (const [i, speed] of speeds.entries()) {
    expect(speed).toBeGreaterThan(0);
    if (i && i < 37) expect(speed).toBeGreaterThan(speeds[i - 1]);
    if (i > 37) expect(speed).toBeLessThan(speeds[i - 1]);
  }
});

it("skids toward the hinge before tipping over the near side", () => {
  const first = openingFrame(9);
  const last = openingFrame(miss);
  expect(first.lift).toBe(48);
  expect(deckPosition(9).depth).toBe(deckPosition(miss).depth);
  expect(first.crumb.x - last.crumb.x).toBeGreaterThan(6);
  expect(
    (last.crumb.y - first.crumb.y) / (first.crumb.x - last.crumb.x),
  ).toBeCloseTo(Math.tan((48 * Math.PI) / 180));
  expect(tilt(miss, 48)).toBe(-48);
  expect(tilt(release, 48)).toBeGreaterThan(-33);
  expect(tilt(9.5, 48)).toBeGreaterThan(-22);
});

it("slides into the fall and descends faster on each frame without a swing or a reversal", () => {
  const torso = (t: number) => {
    const { crumb, lift } = openingFrame(t);
    const offset = chestOffset(t);
    return {
      x: crumb.x + offset.x,
      y: crumb.y + offset.y,
      angle: tilt(t, lift),
    };
  };
  let previous = torso(9);
  let previousSpeed = 0;
  const vx = (torso(impact).x - torso(release).x) / (impact - release);
  for (let i = 1; i <= 60; i++) {
    const t = 9 + ((impact - 9) * i) / 60;
    const current = torso(t);
    expect(current.x).toBeLessThanOrEqual(previous.x);
    expect(current.y).toBeGreaterThan(previous.y);
    expect(current.angle - previous.angle).toBeGreaterThanOrEqual(0);
    expect(current.angle - previous.angle).toBeLessThan(2.1);
    if (t >= release) {
      const step = current.y - previous.y;
      expect(step).toBeGreaterThan(previousSpeed);
      expect(current.x).toBeCloseTo(torso(release).x + vx * (t - release), 6);
      previousSpeed = step;
    }
    previous = current;
  }
  expect(previous.angle).toBeCloseTo(0);
  expect(fallPose(impact).extend).toBe(1);
  expect(fallPose(impact + 0.1).extend).toBe(0);
  for (let i = 0; i <= 8; i++) {
    const t = impact + i / 30;
    expect(openingFrame(t).crumb).toEqual(landing);
    expect(fallPose(t).gather).toBe(0);
  }
});

it("keeps the same board across cuts and releases through the open section", () => {
  expect(openingFrame(impact - 0.05).shot).toBe(
    openingFrame(impact + 0.25).shot,
  );
  for (const at of [
    1.57,
    4.5,
    runEnd,
    7,
    9,
    hopStart,
    hopEnd,
    slip,
    miss,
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
  for (let i = Math.ceil(runEnd * 60); i < release * 60; i++) {
    const { t, lift, crumb } = openingFrame(i / 60);
    const { along, depth } = deckPosition(t);
    if (t <= miss) expect(crumb).toEqual(boardPoint(lift, along, depth));
    if (t <= hopStart || t >= hopEnd + 1 / 60)
      expect(along).toBeLessThanOrEqual(last);
    else expect(along).toBeGreaterThanOrEqual(last);
    expect(depth).toBeGreaterThanOrEqual(0);
    if (t >= miss) {
      expect(along - 76).toBeGreaterThan(railEnds[0] + 5);
      expect(along + 70).toBeLessThan(railEnds[1] - 5);
    }
    last = along;
  }
  expect(deckPosition(release).depth).toBeCloseTo(0);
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

it("keeps both banks and the approach in the portrait strike", () => {
  const view = (t: number) => stageView(openingFrame(t), 0.75);
  const hit = view(clack);
  for (const t of [2, 3.45, 4.6, latch, 6.53, 7, 9, 10.25])
    expect(view(t)).toEqual(hit);
  expect(hit.x).toBeLessThan(290);
  expect(hit.x + hit.width).toBeGreaterThanOrEqual(1510);
});

it("matches the panoramic ledge shots and turns to the child before the question", () => {
  const view = (t: number) => stageView(openingFrame(t), 2560 / 1080);
  for (const t of [12, 12.99, 16, 17, 19.5])
    expect(view(t)).toEqual(view(10.32));
  expect(faceChild(15.3)).toBe(0);
  expect(faceChild(16)).toBeGreaterThan(0.9);
  expect(faceChild(16.1)).toBe(1);
});

it("cuts on two planted forefeet and hops toward Mom after braking", () => {
  for (const near of [false, true]) {
    for (const t of [cuts[1] - 1 / 30, cuts[1], cuts[1] + 1 / 30])
      expect(stride(t, true, near).planted).toBe(true);
  }
  expect(openingFrame(5.2).crumb.x).toBeLessThan(runStop);
  expect(openingFrame(runEnd).crumb.x).toBe(runStop);
  expect(openingFrame(hopStart).crumb.x).toBe(runStop);
  expect(openingFrame(clack).crumb.x).toBeGreaterThan(runStop + 20);
  expect(openingFrame(hopEnd).crumb.x).toBe(runStop + hopLength);
});

it("plants both front and both hind paws on eight staggered strides, then brakes", () => {
  for (let i = 0; i <= 7; i++)
    for (const front of [true, false])
      for (const near of [true, false]) {
        const at = footfall(i, front, near);
        const contact = stride(at, front, near);
        expect(contact.planted).toBe(true);
        expect(contact.toe >= boardPoint(0, 0, near ? 47 : 51).x).toBe(i >= 4);
        for (let j = 1; j <= 17; j++)
          expect(stride(at + j / 100, front, near)).toEqual(contact);
        if (i < 7)
          expect(stride(at + 0.34, front, near).height).toBeGreaterThan(10);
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

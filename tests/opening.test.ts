import { expect, it, vi } from "vitest";
import {
  boardPoint,
  clack,
  slip,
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
  expect(openingFrame(impact).crumb).toEqual(landing);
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
  let previous = torso(slip);
  let previousSpeed = 0;
  const vx = (torso(impact).x - torso(release).x) / (impact - release);
  for (let i = 1; i <= 60; i++) {
    const t = slip + ((impact - slip) * i) / 60;
    const current = torso(t);
    expect(current.x).toBeLessThanOrEqual(previous.x);
    expect(current.y).toBeGreaterThan(previous.y);
    expect(current.angle - previous.angle).toBeGreaterThanOrEqual(0);
    expect(current.angle - previous.angle).toBeLessThan(2);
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
    1.33,
    4.5,
    runEnd,
    7,
    9,
    slip,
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
    expect(crumb).toEqual(boardPoint(lift, along, depth));
    expect(along).toBeLessThanOrEqual(last);
    expect(depth).toBeGreaterThanOrEqual(0);
    if (depth < 27) {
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
      if (aspect < 1.25 && f.t > 3.55 && f.t < 6.53) {
        expect(x).toBeLessThan(700);
        expect(x + width).toBeGreaterThan(hinge.x + 45);
        expect(y).toBeLessThan(300);
        expect(y + height).toBeGreaterThan(hinge.y + 40);
        continue;
      }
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

it("holds the portrait strike at full size and returns to both banks before the lift", () => {
  const view = (t: number) => stageView(openingFrame(t), 0.75);
  // The painted ball has radius 39 at 0.35 world units per source pixel.
  const hit = view(clack);
  expect((78 * 0.35 * 768) / hit.width).toBeGreaterThanOrEqual(40);
  expect(hit).toEqual(view(clack - 0.1));
  expect(view(4.6).x).toBeLessThan(290);
  expect(view(6.53)).toEqual(view(7));
});

it("carries the bound across the cut and brakes only after the charge", () => {
  for (const front of [false, true])
    for (const near of [false, true]) {
      for (const t of [cuts[1] - 1 / 30, cuts[1], cuts[1] + 1 / 30])
        expect(stride(t, front, near).height).toBeGreaterThan(1);
    }
  expect(openingFrame(5.2).crumb.x).toBeLessThan(runStop);
  expect(openingFrame(runEnd).crumb.x).toBe(runStop);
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

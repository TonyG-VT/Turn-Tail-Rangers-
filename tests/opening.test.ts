import { expect, it, vi } from "vitest";
import {
  boardPoint,
  clack,
  cuts,
  end,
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
  expect(cuts).toEqual([0, 2, 4.5, 7, 9, 10, 13, 16]);
  expect(openingFrame(6).lever).toBe(0);
  expect(openingFrame(6.13).lever).toBeCloseTo(0.5);
  expect(openingFrame(clack)).toMatchObject({ lever: 1, lift: 0 });
  const heights = [];
  for (let i = 0; i <= 19 * 60; i++) {
    const t = i / 60,
      { lift, view, crumb } = openingFrame(t);
    expect(boardPoint(lift, 0)).toEqual(hinge);
    expect(
      view.x >= 0 &&
        view.y >= 0 &&
        view.x + view.width <= 1536 &&
        view.y + (view.width * 5) / 8 <= 1024,
    ).toBe(true);
    if (t < clack) expect(lift).toBe(0);
    else heights.push(boardPoint(lift, span).y);
    if (t >= 9 && t < 10) {
      expect(landing.y).toBeLessThan(view.y + (view.width * 5) / 8);
      expect(crumb.y).toBeLessThan(landing.y);
    }
  }
  expect(heights).toEqual([...heights].sort((a, b) => b - a));
  expect(openingFrame(9).lift).toBe(48);
  expect(openingFrame(9).crumb).toEqual(boardPoint(48, 125));
  const y = (t: number) => openingFrame(t).crumb.y;
  expect(y(9.5) - y(9)).toBeCloseTo((y(10) - y(9)) / 4);
  expect(openingFrame(10).crumb).toEqual(landing);
});

it("holds a single reduced-motion pose per beat and uses exactly the existing story", () => {
  for (const [i, at] of cuts.entries()) {
    const last = (cuts[i + 1] ?? end) - 0.001;
    expect(openingFrame(last, false)).toEqual(openingFrame(at, false));
    expect(openingFrame(at).caption).toBe(openingFrame(last, false).caption);
  }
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
  expect(time.advance(5.9)).toBeUndefined();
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

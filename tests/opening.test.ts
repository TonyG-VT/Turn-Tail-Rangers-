import { expect, it, vi } from "vitest";
import {
  boardPoint,
  clack,
  slip,
  skidEnd,
  yelp,
  liftStart,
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
import { drawPup, faceChild, strugglePaw } from "../src/openingDogs";
import { brackApproach, drawBrack } from "../src/openingBrack";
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

it("pushes the lever, takes up immediately and brakes only at the top", () => {
  const push = [0, 1, 2, 3].map((i) => openingFrame(clack + i / 30).lever);
  expect(push[0]).toBe(0);
  expect(push[3]).toBeGreaterThan(0.3);
  expect(push[3]).toBeLessThan(0.32);
  expect(openingFrame(liftStart).lift).toBe(0);
  expect(openingFrame(latch + 2 / 30).lift).toBeGreaterThan(0);
  expect(openingFrame(6.7).lift).toBeGreaterThan(3);
  const angles = Array.from(
    { length: 151 },
    (_, i) => openingFrame(liftStart + ((9 - liftStart) * i) / 150).lift,
  );
  const speeds = angles.slice(1).map((v, i) => v - angles[i]);
  for (const [i, speed] of speeds.entries()) {
    expect(speed).toBeGreaterThan(0);
    if (i > 0 && i < 90)
      expect(speed).toBeGreaterThanOrEqual(speeds[i - 1] - 1e-10);
    if (i >= 90) expect(speed).toBeLessThanOrEqual(speeds[i - 1] + 1e-10);
  }
  expect(speeds.at(-1)).toBeLessThan(0.01);
});

it("loses a seam under the heels, stretches on one fixed wrist and slips in bursts", () => {
  const foot = (t: number, front: boolean) =>
    deckPosition(t).along + strugglePaw(openingFrame(t), front, true).x;
  expect(openingFrame(slip).lift).toBeGreaterThan(20);
  expect(openingFrame(slip).lift).toBeLessThan(25);
  expect(foot(slip, false)).toBeGreaterThan((span * 8) / 14);
  expect(foot(7.76, false)).toBeLessThan((span * 8) / 14);
  expect(foot(7.9, true)).toBeCloseTo(foot(slip, true));
  expect(foot(8.13, true)).toBeLessThan(foot(7.9, true) - 20);
  const losses = [7.77, 8.22, 8.64, 9.04].map(
    (t) => deckPosition(t - 0.29).along - deckPosition(t).along,
  );
  for (let i = 1; i < losses.length; i++)
    expect(losses[i]).toBeGreaterThan(losses[i - 1]);
  expect(
    deckPosition(slip).along - deckPosition(release).along,
  ).toBeGreaterThan(90);
  for (let i = 0; i <= 42; i++) {
    const { t, lift } = openingFrame(slip + i / 30);
    expect(tilt(t, lift)).toBe(-lift);
  }
  const contacts = (t: number) =>
    [true, false].flatMap((front) =>
      [true, false].map(
        (near) => strugglePaw(openingFrame(t), front, near).onWood,
      ),
    );
  expect(contacts(9.1)).toEqual([true, true, false, false]);
  expect(contacts(yelp)).toEqual([true, true, false, false]);
  expect(contacts(yelp + 1 / 30)).toEqual([true, true, false, false]);
  expect(contacts(release)).toEqual([true, true, false, false]);
  expect(contacts(release + 0.001)).toEqual([false, false, false, false]);
});

// The painted torso is the visible root. The drawing origin also moves
// as the paws reach down and the body turns back toward level.
function torso(t: number) {
  const { crumb, lift } = openingFrame(t);
  const offset = chestOffset(t, tilt(t, lift));
  return { x: crumb.x + offset.x, y: crumb.y + offset.y };
}

// Spy on the artwork actually sent to canvas. Save/restore and the
// transforms matter here: the paws, face and scarf rotate independently.
function paintFrame(t: number, ram = false) {
  type MapPoint = (x: number, y: number) => { x: number; y: number };
  let point: MapPoint = (x, y) => ({ x, y });
  const stack: { point: MapPoint; alpha: number }[] = [];
  const draws: { src: string; left: number; point: MapPoint; alpha: number }[] =
    [];
  const gradient = () => ({ addColorStop() {} });
  const handler = {
    get: (target: object, key: PropertyKey) =>
      Reflect.get(target, key) ?? (() => {}),
  };
  const ctx = new Proxy(
    {
      canvas: { width: 768, height: 1024 },
      globalAlpha: 1,
      createLinearGradient: gradient,
      createRadialGradient: gradient,
      save() {
        stack.push({ point, alpha: this.globalAlpha });
      },
      restore() {
        const saved = stack.pop()!;
        point = saved.point;
        this.globalAlpha = saved.alpha;
      },
      translate(dx: number, dy: number) {
        const old = point;
        point = (x, y) => old(x + dx, y + dy);
      },
      scale(sx: number, sy: number) {
        const old = point;
        point = (x, y) => old(x * sx, y * sy);
      },
      rotate(angle: number) {
        const old = point,
          c = Math.cos(angle),
          s = Math.sin(angle);
        point = (x, y) => old(c * x - s * y, s * x + c * y);
      },
      drawImage(image: HTMLImageElement, left: number) {
        draws.push({ src: image.src, left, point, alpha: this.globalAlpha });
      },
    },
    handler,
  ) as unknown as CanvasRenderingContext2D;
  const art = (src: string) => ({ src }) as HTMLImageElement;
  vi.stubGlobal(
    "Path2D",
    class {
      constructor() {
        return new Proxy({}, handler);
      }
    },
  );
  try {
    if (ram) drawBrack(ctx, art, t, 0);
    else drawPup(ctx, art, openingFrame(t));
  } finally {
    vi.unstubAllGlobals();
  }
  return draws;
}

function pupParts(t: number) {
  const draws = paintFrame(t);
  const rig = draws.filter((d) => d.src === "opening/pupRig");
  const paws = rig.filter((d) => d.left === 894).map((d) => d.point(0, 0));
  const head = draws
    .find((d) => d.src === "opening/turn" && d.left === 0)!
    .point(224, 287);
  const scarf = rig.find((d) => d.left === 833)!;
  const body = rig.find((d) => d.left === 6)!.point;
  const centre = body(0, 0),
    nose = body(10, 0);
  const angle =
    (Math.atan2(nose.y - centre.y, nose.x - centre.x) * 180) / Math.PI;
  return { paws, head, scarf, centre, angle };
}

it("hooks both forepaws over the beam and shows the blue bib below the chin throughout the hang", () => {
  for (let i = 0; i <= 14; i++) {
    const t = release - i / 30;
    const { paws, scarf, head, centre } = pupParts(t);
    expect(paws).toHaveLength(4);
    for (const near of [true, false]) {
      const frame = openingFrame(t);
      const grip = strugglePaw(frame, true, near);
      expect(grip.onWood).toBe(true);
      expect(Math.abs(grip.bend)).toBeGreaterThan(1);
      const foot = paws[near ? 3 : 1];
      const along = (foot.x - hinge.x) / Math.cos((frame.lift * Math.PI) / 180);
      expect(foot.y).toBeCloseTo(boardPoint(frame.lift, along).y, 6);
      if (t >= 9.26) expect(along).toBeCloseTo(near ? 93 : 121, 6);
    }
    expect(scarf.alpha).toBe(1);
    // The cream sprig occupies the lower triangle of the blue cloth.
    const sprig = scarf.point(8, 9);
    expect(sprig.y).toBeGreaterThan(head.y + 10);
    expect(Math.abs(sprig.y - centre.y)).toBeLessThan(10);
    expect(Math.abs(sprig.x - centre.x)).toBeLessThan(20);
    expect(scarf.point(8, 18).y).toBeGreaterThan(sprig.y + 8);
    expect(Math.abs(paws[0].x - paws[2].x)).toBeGreaterThan(16);
  }
});

it("keeps the rump down, turns one way by at most five degrees per picture and releases clear of the head", () => {
  let previous = pupParts(release).angle;
  for (let i = 0; i <= 36; i++) {
    const t = release + i / 120;
    const { paws, head, angle } = pupParts(t);
    expect(angle).toBeGreaterThanOrEqual(previous - 1e-6);
    expect(angle - previous).toBeLessThanOrEqual(5 / 4);
    expect(angle).toBeLessThan(-45);
    previous = angle;
    expect(paws).toHaveLength(4);
    for (const paw of paws) {
      // Allow the paw's width on the ear side or its depth below the jaw.
      expect(
        paw.x + 10 < head.x - 30 || paw.y - 10 > head.y + 8,
        "clear at " + t,
      ).toBe(true);
      if (i < 36) expect(paw.y).toBeLessThan(landing.y);
    }
    if (i === 36) {
      expect(paws[3].y).toBeCloseTo(landing.y, 6);
      expect(paws[2].y).toBeCloseTo(landing.y, 6);
    }
  }
});

it("never swings back from the first swing of the hips to touchdown", () => {
  let last = torso(miss);
  for (let i = 1; i <= Math.ceil((impact - miss) * 120); i++) {
    const pt = torso(Math.min(impact, miss + i / 120));
    expect(pt.x).toBeLessThanOrEqual(last.x + 1e-8);
    last = pt;
  }
  expect(last.x).toBeLessThan(torso(miss).x);
});

it("accelerates straight down on every frame from last paw slip through touchdown", () => {
  const frames = Math.round((impact - release) * 30);
  expect(frames).toBeGreaterThanOrEqual(7);
  expect(frames).toBeLessThanOrEqual(10);
  expect(release + frames / 30).toBeCloseTo(impact, 8);
  const start = torso(release);
  expect(strugglePaw(openingFrame(release), true, true).onWood).toBe(true);
  let last = start;
  let dy = start.y - torso(release - 1 / 30).y;
  for (let i = 1; i <= frames; i++) {
    const pt = torso(release + i / 30);
    const frame = openingFrame(release + i / 30);
    for (const near of [true, false])
      for (const front of [true, false])
        expect(strugglePaw(frame, front, near).onWood).toBe(false);
    expect(pt.x).toBeCloseTo(start.x, 6);
    expect(pt.y - last.y).toBeGreaterThan(dy);
    dy = pt.y - last.y;
    last = pt;
  }
});

it("keeps the plant forceful when the camera samples just after impact", () => {
  // The live movie can include the first few milliseconds of squash.
  for (const delay of [0.004, 0.007, 0.01]) {
    const at = impact + delay;
    expect(pupParts(at).centre.x).toBeCloseTo(torso(release).x, 6);
    const before = torso(at - 1 / 30).y;
    expect(torso(at).y - before).toBeGreaterThan(before - torso(at - 2 / 30).y);
  }
});

it("sags through the hang and keeps accelerating to the original landing", () => {
  expect(tilt(release, 48)).toBeLessThan(-80);
  let last = torso(miss);
  for (let i = 1; i <= 60; i++) {
    const pos = torso(miss + ((release - miss) * i) / 60);
    expect(pos.y).toBeGreaterThan(last.y);
    last = pos;
  }
  let dy = 0;
  const start = torso(release),
    end = torso(impact);
  for (let i = 1; i <= 40; i++) {
    const pt = torso(release + ((impact - release) * i) / 40);
    expect(pt.x).toBeCloseTo(start.x + ((end.x - start.x) * i) / 40, 6);
    expect(pt.y - last.y).toBeGreaterThan(dy);
    dy = pt.y - last.y;
    last = pt;
  }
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
    skidEnd,
    yelp,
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
      if (f.shot >= 1 && f.shot <= 4 && aspect >= 1.25) {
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
        if (aspect >= 1.25 || f.shot === 6)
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

it("runs Brack in fully opaque across the portrait left edge", () => {
  let previous = -Infinity;
  for (let frame = 120; frame <= 175; frame++) {
    const t = (frame - 9) / 30;
    const view = stageView(openingFrame(t), 768 / 1024);
    const head = paintFrame(t, true).find((d) => d.src === "opening/drive")!;
    expect(head.alpha).toBe(1);
    const origin = head.point(225, 141),
      nose = head.point(341, 291);
    expect(Math.hypot(nose.x - origin.x, nose.y - origin.y)).toBeCloseTo(
      Math.hypot(116, 150) * 0.39,
      6,
    );
    const front = nose.x - view.x;
    if (frame === 120) expect(front).toBeLessThan(-200);
    else if (previous < 0) {
      // Include the nod of the head on top of the 475 units/s gallop.
      expect(front).toBeGreaterThan(previous);
      expect(front - previous).toBeLessThan(19);
      if (front >= 0) expect((front * 768) / view.width).toBeLessThan(14);
    }
    previous = front;
  }
  expect(previous).toBeGreaterThan(0);
});

it("eases into the portrait wide and holds both banks until the ledge cut", () => {
  const view = (t: number) => stageView(openingFrame(t), 0.75);
  expect(view(2)).toEqual(view(cuts[1]));
  expect(view(2).x).toBeLessThan(290);
  expect(view(2).x + view(2).width).toBeGreaterThan(1500);
  const held = view(narration);
  expect(view(3).width).toBeGreaterThan(held.width);
  expect(view(3.4)).toEqual(held);
  let prev = view(2);
  for (let i = 61; i < 310; i++) {
    const v = view(i / 30);
    expect(prev.width / v.width).toBeGreaterThanOrEqual(1 - 1e-10);
    expect(prev.width / v.width).toBeLessThan(1.017);
    expect(Math.abs(v.x - prev.x)).toBeLessThan(13);
    prev = v;
  }
  // Play precedes game time by nine film frames. Frame 319 is the cut.
  for (let frame = 111; frame < 319; frame++) {
    const t = (frame - 9) / 30;
    const v = view(t);
    expect(v).toEqual(held);
    const { crumb, lift } = openingFrame(t);
    const ram = brackApproach(t);
    // Painting bounds include Brack's trailing hoof and horn, Mom's
    // wagging tail, the whole lever swing, stone base and far bearing.
    const bounds = {
      Brack: [ram - 190, 195, ram + 210, 490],
      Mom: [1270, 390, 1500, 580],
      lever: [850, 330, 1010, 525],
      bridge: [935, boardPoint(lift, span, 94).y - 75, 1330, 650],
      Crumb: [crumb.x - 130, crumb.y - 160, crumb.x + 130, crumb.y + 130],
      ledge: [934, 590, 1200, 760],
    };
    for (const [name, [left, top, right, bottom]] of Object.entries(bounds)) {
      expect(
        (left > v.x || (name === "Brack" && frame < 168)) &&
          top > v.y &&
          right < v.x + v.width &&
          bottom < v.y + v.height,
        `${name} on frame ${frame}`,
      ).toBe(true);
    }
  }
  expect(view(cuts[5] - 0.001)).toEqual(held);
  expect(view(cuts[5])).not.toEqual(held);
  for (const t of [10.32, 12, 16, 18.9]) {
    expect(view(t).x).toBeLessThan(hinge.x - 28);
    expect(view(t).x + view(t).width).toBeGreaterThan(landing.x + 84);
  }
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

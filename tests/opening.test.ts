import { createHash } from "node:crypto";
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

it("loses a seam under the heels and slips down the deck in bursts", () => {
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
  expect(contacts(gameTime(289))).toEqual([true, true, false, false]);
  expect(contacts(gameTime(290))).toEqual([false, false, false, false]);
  expect(contacts(yelp)).toEqual([false, false, false, false]);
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
  const draws: {
    src: string;
    left: number;
    point: MapPoint;
    alpha: number;
    rect: number[];
  }[] = [];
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
      transform(
        a: number,
        b: number,
        c: number,
        d: number,
        e: number,
        f: number,
      ) {
        const old = point;
        point = (x, y) => old(a * x + c * y + e, b * x + d * y + f);
      },
      drawImage(image: HTMLImageElement, left: number, ...rect: number[]) {
        draws.push({
          src: image.src,
          left,
          rect,
          point,
          alpha: this.globalAlpha,
        });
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

// B2 (52144bf), sampled at equal game times with the film's nine-frame lead.
// Three non-collinear points capture translation, scale, shear and rotation.
// Round sub-pixel noise from platform trig before hashing each sequence.
const gameTime = (frame: number) => (frame - 9) / 30;
const digest = (first: number, last: number) => {
  const hash = createHash("sha256");
  for (let n = first; n <= last; n++) {
    const t = gameTime(n);
    const draws = paintFrame(t).map(({ src, left, rect, point, alpha }) => [
      src,
      left,
      rect,
      alpha,
      point(0, 0),
      point(1, 0),
      point(0, 1),
    ]);
    hash.update(
      JSON.stringify([openingFrame(t), draws], (_, v) =>
        typeof v === "number" ? Math.round(v * 1e6) : v,
      ),
    );
  }
  return hash.digest("hex");
};
// Measured on B3 (54b33b6) before changing Millbrook. Include the drop.
it("matches B3 state and Crumb draws at every opening film tick", () => {
  expect(digest(9, 602)).toBe("d83395c803a8c18fdf0254a92650f4ef2f83c1c6b080bc5a18d098c51dc5b168");
});
it("matches B2's draws on every frame outside the drop", () => {
  expect([digest(9, 289), digest(309, 602)]).toEqual([
    "1a01b1e068e5547ff1b9ecc58c588366aa7cfe5d9a538aa4c06ef0bdfef8a21c",
    "03f876ec7e155fec1a9c39d88c94c8d0e5a1c6ffdc1b60ea9bd3e6645fdba162",
  ]);
});

function pupParts(t: number) {
  const draws = paintFrame(t);
  const rig = draws.filter((d) => d.src === "opening/pupRig");
  // The first sleeve draw for each paw starts at the hip or shoulder.
  // A bent leg also draws a second sleeve from the elbow.
  let start = 0;
  const legs = rig.flatMap((draw, i) => {
    if (draw.left !== 894) return [];
    const joint = rig
      .slice(start, i)
      .find((d) => d.left === 424)!
      .point(0, 0);
    start = i + 1;
    return [{ joint, pad: draw.point(0, 0), top: draw.point(0, -10) }];
  });
  const nose = draws
    .find((d) => d.src === "opening/turn" && d.left === 0)!
    .point(383, 192);
  const centre = rig.find((d) => d.left === 6)!.point(0, 0);
  return { legs, nose, centre };
}

it("draws four paws down under Crumb from the yelp through the landing", () => {
  // Check the film frames and three intermediate game samples per frame.
  for (let tick = 290 * 4; tick <= 309 * 4; tick++) {
    const t = gameTime(tick / 4);
    const { legs, nose, centre } = pupParts(t);
    expect(legs).toHaveLength(4);
    const shoulder = legs[1].joint;
    for (const [i, { joint, pad, top }] of legs.entries()) {
      const front = i % 2 === 1;
      const near = i >= 2;
      expect(strugglePaw(openingFrame(t), front, near).onWood).toBe(false);
      expect(top.y).toBeGreaterThan(centre.y);
      expect(top.y).toBeGreaterThan(shoulder.y);
      expect(pad.x).toBeLessThan(nose.x);
      expect(pad.y).toBeGreaterThan(joint.y);
      const ground = landing.y - (near ? 0 : 4);
      if (t < impact) {
        expect(pad.y).toBeLessThan(ground);
        // The legs slope slightly outward, with more drop than reach.
        const reach = (pad.x - joint.x) * (front ? 1 : -1);
        expect(reach).toBeGreaterThan(0);
        expect(reach).toBeLessThan(pad.y - joint.y);
      } else {
        expect(pad.y).toBeCloseTo(ground, 6);
      }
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

it("leaves on yelp frame 290 and accelerates straight down to thump frame 309", () => {
  expect(Math.floor(yelp * 30) + 9).toBe(290);
  expect(release).toBe(gameTime(290));
  expect(impact).toBe(gameTime(309));
  const start = pupParts(release).centre;
  let last = start;
  let dy = start.y - pupParts(gameTime(289)).centre.y;
  expect(dy).toBeGreaterThan(0);
  for (let n = 291; n <= 309; n++) {
    const pt = pupParts(gameTime(n)).centre;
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

it("plants his feet and settles on the original landing mark", () => {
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

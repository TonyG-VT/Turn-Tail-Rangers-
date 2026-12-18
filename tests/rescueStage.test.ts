import { afterEach, expect, it, vi } from "vitest";
import { start } from "../src/battle";
import type { Run } from "../src/journey";
import { endingFrame } from "../src/ending";
import { EndingStage } from "../src/endingStage";
import {
  guardOpen,
  paintRescue,
  ramOnRamp,
  rampView,
  rebound,
  type RescueFrame,
} from "../src/rescueStage";

afterEach(() => vi.unstubAllGlobals());

// Like the ending tests, use the real painters and a stub for the canvas.
function picture(width: number, height: number) {
  vi.stubGlobal("devicePixelRatio", 1);
  vi.stubGlobal("Path2D", class {});
  const context = {
    drawImage: vi.fn(),
    translate: vi.fn(),
    rotate: vi.fn(),
    scale: vi.fn(),
    createRadialGradient: () => ({ addColorStop() {} }),
  };
  const canvas = {
    clientWidth: width,
    clientHeight: height,
    getContext: () =>
      new Proxy(context, {
        get: (o, k) => Reflect.get(o, k) ?? (() => {}),
      }),
  } as unknown as HTMLCanvasElement;
  const art = (key: string) =>
    ({ key, width: 100, height: 100 }) as unknown as HTMLImageElement;
  const draw = (frame: RescueFrame) => paintRescue(canvas, art, frame);
  const calls = () => ({
    images: context.drawImage.mock.calls.slice(),
    translations: context.translate.mock.calls.slice(),
    angles: context.rotate.mock.calls.slice(),
    scales: context.scale.mock.calls.slice(),
  });
  return { canvas, art, draw, calls };
}

const guard: RescueFrame = {
  skin: 1,
  starter: "turtle",
  active: "pup",
  beat: "guard",
  t: 39,
  u: 1,
  mirror: true,
};

it.each([
  [1280, 800],
  [768, 1024],
])(
  "continues the exact cast, props, camera and pose at the handover at %i × %i",
  (w, h) => {
    const { canvas, art, draw, calls } = picture(w, h);
    const fight = start(true, 0, "pup", true);
    fight.route = "mirror";
    const stage = new EndingStage(
      canvas,
      art,
      { skin: 1, starter: "turtle" } as Run,
      fight,
    );
    draw(guard);
    const last = calls();
    expect(last.images.map(([image]) => image.key)).toEqual(
      expect.arrayContaining([
        "a7",
        "turtle",
        "opening/smile",
        "opening/gallop",
        "ramp",
        "bell",
        "lever",
        "mirror",
        "basketlift",
        "wheel",
        "ending/landing",
      ]),
    );
    vi.clearAllMocks();
    stage.paint(endingFrame(0));
    expect(calls()).toEqual(last);

    // Both possible places for Crumb and the fallen bell remain on screen
    // through the win line, even if a starter is the active friend.
    const view = rampView((1200 * h) / w, 1, 2.68);
    expect(view.left).toBeLessThan(157 - 80 * view.k);
    expect(view.left + 1200 / view.zoom).toBeGreaterThan(913 + 116 * view.k);
    expect(view.floor + 100 * view.zoom * view.k).toBeLessThan(
      (0.85 * 1200 * h) / w,
    );
  },
);

it("keeps Guard practice in the panel and opens it only after contact in battle", () => {
  expect(guardOpen({ ...guard, u: 0.8 })).toBe(0);
  expect(guardOpen({ ...guard, u: 0.9 })).toBeCloseTo(0.5);
  expect(guardOpen(guard)).toBe(1);
  expect(guardOpen({ ...guard, demo: true })).toBe(0);
});

it("keeps Brack galloping between both arcs of the rebound", () => {
  const { canvas, art, calls } = picture(768, 1024);
  const stage = new EndingStage(canvas, art);
  // The first hop touches the hinge 0.65 seconds into the ending shot.
  for (const seconds of [0.5, 0.62, 0.65, 0.69, 0.8, 1.22]) {
    vi.clearAllMocks();
    stage.paint(endingFrame(seconds));
    const images = calls().images.map(([image]) => image.key);
    expect(images).toContain("opening/gallop");
    expect(images).not.toContain("opening/drive");
  }
});

it.each([1, 1.15])(
  "plants the hooves on the incline and rebounds before the end of Guard at scale %s",
  (k) => {
    const contact = rebound(k, 0);
    const heel = ramOnRamp(k, 724);
    const toe = ramOnRamp(k, 660);
    expect(heel.y).toBeLessThan(toe.y);
    expect(Math.tan(heel.tilt) / k).toBeCloseTo((heel.y - toe.y) / 64);
    const spread = 95 * k;
    const high = ramOnRamp(k, 799, spread);
    const rise = (Math.tan(high.tilt) * spread) / k;
    expect(high.y + rise).toBeCloseTo(ramOnRamp(k, 799 + spread).y);
    expect(high.y - rise).toBeCloseTo(ramOnRamp(k, 799 - spread).y);
    expect(contact.x - 141 * k).toBeCloseTo(438);
    const seam = rebound(k, 0.48);
    expect(seam.x).toBeGreaterThan(contact.x);
    expect(seam.height).toBeGreaterThan(90);
    const landed = rebound(k, 1.74);
    expect(landed.height).toBeCloseTo(0);
    expect(ramOnRamp(k, landed.x).tilt).toBeCloseTo(0);
  },
);

it("shows the Keeper after the road kick, with Brack facing back down", () => {
  const { canvas, art, calls } = picture(768, 1024);
  const stage = new EndingStage(canvas, art);
  stage.paint(endingFrame(3.88));
  expect(calls().images.map(([im]) => im.key)).not.toContain("f17");
  vi.clearAllMocks();
  stage.paint(endingFrame(5.16));
  expect(calls().images.map(([im]) => im.key)).toEqual(
    expect.arrayContaining(["f17", "opening/drive", "nell"]),
  );
});

it("leaves space between the caught puppy and the pulled handle in the close-up", () => {
  const { draw, calls } = picture(768, 532);
  draw({ ...guard, beat: "arms" });
  const moves = calls().translations;
  const [ranger] = moves.find(([, y]) => y === 32)!;
  const [post] = moves.find(([x, y]) => x > 500 && y === 0)!;
  const [grip] = moves.find(([x, y]) => x < 0 && y === -45)!;
  expect(ranger + 65 * 1.15).toBeLessThan(post + grip - 64);
});

it("keeps both feet of the bell stand clear of the wall and clamps a lunge before the hinge", () => {
  const { draw, calls } = picture(768, 532);
  draw({ ...guard, beat: "reply", u: 0.56, bell: true });
  const moves = calls().translations;
  const [wall] = moves.find(([, y]) => y === 22)!;
  const [bell] = moves.find(([, y]) => y === 53)!;
  const [brack] = moves.find(([x, y]) => x > 600 && y < 0 && y > -100)!;
  expect(wall + 63).toBeLessThan(bell - 56 * 1.15);
  expect(wall + 63).toBeLessThanOrEqual(brack - 141 * 1.15);
});

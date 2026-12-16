import lines from "./lines.json";

// All distances are in the 1536 × 1024 bridge painting, all times in seconds.
export const hinge = { x: 973, y: 606 };
export const span = 310;
export const landing = { x: 1070, y: 695 };
export const clack = 6.2;
export const latch = 6.47;
export const release = 9.36;
export const impact = 10;
export const narration = 13;
export const end = 19.8;
export const fadeStart = end - 0.62;
export const questionHold = fadeStart - 0.16;
export const cuts = [0, 1.33, 4.5, 7, 9, 10.32, narration, 16] as const;
const stills = [0.31, 3.9, 6.27, 8, 9.78, 10.62, 14.3, 17.9];
const subtitles = lines.story.split(/(?<=!) /);

export class OpeningClock {
  seconds = 0;
  advance(delta: number) {
    if (this.seconds >= end) return;
    this.seconds = Math.min(end, this.seconds + Math.max(0, delta));
    if (this.seconds === end) return "nextScene";
  }
  // Rewind picture, captions and sound together. There is no skip input.
  replay() {
    if (this.seconds < narration || this.seconds >= end) return false;
    this.seconds = narration;
    return true;
  }
}

export function progress(t: number, a: number, b: number) {
  return Math.max(0, Math.min(1, (t - a) / (b - a)));
}
export function ease(t: number, a: number, b: number) {
  const p = progress(t, a, b);
  return p * p * (3 - 2 * p);
}
export const radians = (degrees: number) => (degrees * Math.PI) / 180;

// Optical centre, minimum safe width, and minimum height for wide windows.
// The crossing, impact and fall share a camera. The cut to the shelf waits for the squash.
function camera(shot: number, t: number) {
  const move = ease(t, cuts[shot], cuts[shot + 1] ?? end);
  switch (shot) {
    case 0:
      return {
        cx: 632 + 22 * move,
        cy: 520,
        width: 268 - 18 * move,
        height: 154,
      };
    case 1:
    case 2:
    case 3:
    case 4:
      return { cx: 1020, cy: 480, width: 1000, height: 603 };
    case 5:
      return {
        cx: 1083 - 3 * move,
        cy: 639 - 9 * move,
        width: 263 + 15 * move,
        height: 167,
      };
    case 6:
      return {
        cx: 1027 - 7 * move,
        cy: 540 + 3 * move,
        width: 975 + 19 * move,
        height: 624,
      };
    default:
      return {
        cx: 1083 - 2 * move,
        cy: 646 - 1 * move,
        width: 282 - 21 * move,
        height: 178,
      };
  }
}

export function stageView({ shot, view, t }: OpeningFrame, aspect: number) {
  const close = [0, 5, 7].includes(shot);
  const tight = close ? 0.25 * ease(1.6 - aspect, 0, 0.85) : 0;
  // In portrait, look up the road, follow Brack in and hold on the
  // horn and handle. Pull back to both banks by the first moving board.
  // Blend in screen space so the projected motion eases at both ends.
  const portrait = ease(1.25 - aspect, 0, 0.5);
  if (portrait && t > 3.55 && t < 6.53) {
    const follow = ease(t, 4.74, 5.98);
    const road = portrait * (ease(t, 3.55, 4.56) - follow);
    const hit = portrait * (follow - ease(t, clack + 0.09, 6.53));
    const banks = 1 - road - hit;
    const runway = Math.max(1000, Math.min(1280, aspect * 2100));
    const width = 1 / (banks / 1000 + road / runway + hit / 513);
    const height = width / aspect;
    return {
      x: width * (banks * 0.52 + (road * 240) / runway + (hit * 551) / 513),
      y: Math.max(-580, 480 - height / 2),
      width,
      height,
    };
  }
  // On a panorama, leave height above the far rail and below the shelf.
  const wide = ease(aspect, 1.78, 2.32);
  const shelf = shot === 7;
  const headroom = shot === 6 || shelf ? 54 : 0;
  const width = Math.max(
    view.width * (1 - tight),
    (view.height + wide * headroom) * aspect,
  );
  const height = width / aspect;
  const cy = view.cy + wide * (shot === 6 ? -12 : shelf ? 23 : 0);
  return {
    x: view.cx - width / 2 - (shelf ? 22 * wide : 0),
    y: Math.max(-580, cy - height / 2),
    width,
    height,
  };
}

// Along is a distance on the tilted span. Its transverse axis stays fixed
// through the turn, projected 19 right and 94 up from the near bearing.
export function boardPoint(degrees: number, along: number, depth = 0) {
  const a = radians(degrees);
  return {
    x: hinge.x + Math.cos(a) * along + (depth * 19) / 94,
    y: hinge.y - Math.sin(a) * along - depth,
  };
}

export const slip = 9.12;
export const catches = [7.23, 7.85, 8.44, 8.89];
export const railEnds = [18, 280] as const;

// The last skid runs diagonally out through the gap on the river side.
// Keep travelling downhill, with no pivot, pause or change of direction.
export function deckPosition(t: number) {
  const slide =
    4 * ease(t, 6.56, 7.23) +
    5 * ease(t, 7.25, 7.85) +
    6 * ease(t, 7.87, 8.44) +
    7 * ease(t, 8.46, 8.89) +
    5 * ease(t, 8.91, release);
  const depth =
    47 - 34 * ease(t, 8.61, release) - 13 * progress(t, slip, release) ** 2;
  return { along: 203 - slide, depth };
}

// The rear feet skid off first. He rights himself once, by the slope
// of the deck, reaching down to take the weight before the belly lands.
export function tilt(t: number, lift: number) {
  return -lift * (1 - ease(t, release, impact - 0.04));
}
export function fallPose(t: number) {
  const spread = Math.sin(Math.PI * progress(t, release, impact));
  const extend = ease(t, 9.61, 9.98) - ease(t, impact, 10.095);
  const gather = ease(t, 10.39, 10.91);
  return { spread, extend, gather, breath: Math.sin(t * 4.51) };
}

// Track the middle of the actual torso between shoulder and hip. Drive
// this point ballistically so changing the limb pose cannot steer him.
export function chestOffset(t: number) {
  const { extend, breath } = fallPose(t);
  const x = -4;
  const y = -22.5 - 1.1 * breath - 12 * extend;
  const a = radians(tilt(t, 48));
  return {
    x: x * Math.cos(a) - y * Math.sin(a),
    y: x * Math.sin(a) + y * Math.cos(a),
  };
}
const runStart = 1.46;
export const runEnd = 5.46;
export const period = 0.525;
const pace = 132;
const startX = 696;
export const runStop = boardPoint(0, 203, 47).x;
const brake = 2 * (runStart + (runStop - startX) / pace) - runEnd;

export function footfall(i: number, front: boolean, near: boolean) {
  return runStart + (i + (front ? 0 : 0.5)) * period + (near ? 0 : 0.06);
}

// The first bound crosses the cut in mid-flight. Each pad touches its
// own mark for the whole stance, even while the chest brakes overhead.
export function stride(t: number, front: boolean, near: boolean) {
  const first = footfall(0, front, near);
  const cycle = Math.min(7, Math.floor((t - first + 1e-7) / period));
  const plant = first + cycle * period;
  const mark = (i: number) => {
    const base = startX + (footfall(i, front, true) - runStart) * pace;
    const x =
      i === 7 ? runStop + (front ? 18 : -32) : base + (front ? 30 : -21);
    return x + (near ? 0 : 16);
  };
  const rest = startX - 64 + (front ? 32 : -33) + (near ? 0 : 16);
  const launch = cycle < 0;
  const lift = (front ? 0.85 : 1.02) + (near ? 0 : 0.06);
  const swing = launch
    ? progress(t, lift, first)
    : cycle === 7
      ? 0
      : progress(t - plant, 0.172, period);
  const reach = ease(swing, 0, 1);
  const from = launch ? rest : mark(cycle);
  const arch = Math.sin(Math.PI * swing);
  // A little extra reach on the far side separates the two paws in
  // silhouette as the later foot catches up with its partner.
  const toe =
    from +
    (mark(launch ? 0 : cycle + 1) - from) * reach +
    (near ? -5 : 7) * arch ** 2;
  const height = (front ? (launch ? 18 : 14) : 11) * arch;
  const roll = arch * (front ? 0.68 - 1.12 * swing : 0.55 - 0.48 * swing);
  return { toe, height, roll, planted: height < 1e-5 };
}
export function crossing(t: number, lift: number) {
  if (t < runEnd) {
    const x =
      t < runStart
        ? startX - 64 + 64 * progress(t, 0.85, runStart) ** 1.35
        : t < brake
          ? startX + pace * (t - runStart)
          : runStop - (pace * (runEnd - t) ** 2) / (2 * (runEnd - brake));
    return { x, y: 559 };
  }
  const { along, depth } = deckPosition(t);
  const edge = boardPoint(lift, along, depth);
  if (t <= release) return edge;
  if (t >= impact) return landing;
  const f = progress(t, release, impact);
  const start = chestOffset(release);
  const finish = chestOffset(impact);
  const offset = chestOffset(t);
  const x = edge.x + start.x;
  const y = edge.y + start.y;
  const coast = ((impact - release) * 26) / (release - slip);
  return {
    x: x + (landing.x + finish.x - x) * f - offset.x,
    y: y + coast * f + (landing.y + finish.y - y - coast) * f * f - offset.y,
  };
}

export function openingFrame(seconds: number, motion = true) {
  const shot = cuts.filter((start) => seconds >= start).length - 1;
  const t = motion ? seconds : stills[shot];
  const lever = 1 - (1 - progress(t, clack, latch)) ** 2;
  const lift = 8 * ease(t, 6.53, 6.83) + 40 * ease(t, 6.83, 9);
  return {
    shot,
    t,
    lever,
    lift,
    view: camera(shot, t),
    crumb: crossing(t, lift),
    caption: seconds < narration ? "" : subtitles[shot - 6],
  };
}
export type OpeningFrame = ReturnType<typeof openingFrame>;

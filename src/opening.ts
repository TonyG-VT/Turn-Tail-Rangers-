import lines from "./lines.json";

// All distances are in the 1536 × 1024 bridge painting, all times in seconds.
export const hinge = { x: 973, y: 606 };
export const span = 310;
export const landing = { x: 1070, y: 695 };
export const clack = 6.2;
export const latch = 6.47;
export const release = 9.53;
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

export function stageView({ shot, view }: OpeningFrame, aspect: number) {
  const close = [0, 5, 7].includes(shot);
  const tight = close ? 0.25 * ease(1.6 - aspect, 0, 0.85) : 0;
  // Hold both banks through the drive. On a panorama, budget extra
  // height above the far rail and below the shelf for the caption.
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
    x: view.cx - width / 2,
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

export const grip = 9.26;
export const catches = [7.23, 7.85, 8.44, 8.89, grip];
// He scrabbles toward the open bay on the river side. The near paw
// catches the lip well out over the shelf, clear of both end posts.
export const lip = 159;
export const reach = 45;
export const railEnds = [18, 254] as const;
export function deckPosition(t: number) {
  const slide =
    8 * ease(t, 6.56, 7.23) +
    12 * ease(t, 7.25, 7.85) +
    16 * ease(t, 7.87, 8.44) +
    19 * ease(t, 8.46, 8.89) +
    (203 - 55 - lip + reach) * ease(t, 8.91, grip);
  return { along: 203 - slide, depth: 47 * (1 - ease(t, 8.61, grip)) };
}
// The paw carries the weight through the swing. After release the pose
// turns about the chest, so unfolding the legs cannot propel him.
export function tilt(t: number, lift: number) {
  return -lift - 57 * ease(t, grip, release) + 105 * ease(t, release, 9.97);
}
// These are the local shoulder and hip displacements used in the drawing.
// Track the middle of the painted torso, three units above their midpoint.
export function tuck(t: number) {
  const fly = Math.sin(Math.PI * progress(t, release, impact));
  const fold = ease(t, release - 0.04, 9.79);
  const breath = Math.sin(t * 4.51);
  return { fly, fold, breath };
}
export function chestOffset(t: number) {
  const { fly, fold, breath } = tuck(t);
  const x = (-26 + 11 * fold + 18 - 9 * fly) / 2;
  const y = (-20 - 19 - fly) / 2 - 3 - 1.1 * breath;
  const a = radians(tilt(t, 48));
  return {
    x: x * Math.cos(a) - y * Math.sin(a),
    y: x * Math.sin(a) + y * Math.cos(a),
  };
}
export function lastHold(t: number) {
  const a = radians(tilt(t, 48));
  const edge = boardPoint(48, lip);
  return { x: edge.x - reach * Math.cos(a), y: edge.y - reach * Math.sin(a) };
}
const runStart = 1.4;
const pace = 140;
const startX = 696;
export const runStop = boardPoint(0, 203, 47).x;

// The foreground and far feet have their own tracks. Each pair lands a
// quarter second apart. Interpolate only the airborne part of each stride.
export function stride(t: number, front: boolean, near: boolean) {
  const first = runStart + (front ? 0 : 0.25) + (near ? 0 : 0.05);
  const cycle = Math.min(7, Math.floor((t - first + 1e-7) * 2));
  const plant = first + cycle * 0.5;
  const from = (i: number) => {
    const base = startX + ((front ? 0 : 0.25) + i * 0.5) * pace;
    const x =
      i === 7 ? runStop + (front ? 18 : -32) : base + (front ? 31 : -26);
    return x + (near ? 0 : 16);
  };
  const rest = startX - 64 + (front ? 32 : -33) + (near ? 0 : 16);
  const dt = t - plant;
  const swing =
    cycle < 0
      ? ease(t, front ? 0.85 : 0.99, first)
      : cycle === 7
        ? 0
        : ease(dt, 0.172, 0.5);
  const height = (front ? 15 : 18) * Math.sin(Math.PI * swing);
  const toe =
    cycle < 0
      ? rest + (from(0) - rest) * swing
      : from(cycle) + (from(cycle + 1) - from(cycle)) * swing;
  return { toe, height, planted: height < 1e-5 };
}
export function crossing(t: number, lift: number) {
  if (t < 5.2) {
    const x =
      t < runStart
        ? startX - 64 + 64 * progress(t, 0.85, runStart) ** 1.35
        : t < 4.82
          ? startX + pace * (t - runStart)
          : runStop -
            (runStop - (startX + pace * (4.82 - runStart))) *
              (1 - progress(t, 4.82, 5.2)) ** 2;
    return { x, y: 559 };
  }
  const { along, depth } = deckPosition(t);
  if (t < grip) return boardPoint(lift, along, depth);
  const edge = lastHold(Math.min(t, release));
  if (t < release) return edge;
  if (t >= impact) return landing;
  const f = progress(t, release, impact);
  const start = chestOffset(release);
  const finish = chestOffset(impact);
  const offset = chestOffset(t);
  const x = edge.x + start.x;
  const y = edge.y + start.y;
  return {
    x: x + (landing.x + finish.x - x) * f - offset.x,
    y: y + (landing.y + finish.y - y) * f * f - offset.y,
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

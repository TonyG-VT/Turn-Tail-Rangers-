import lines from "./lines.json";

// All distances are in the 1536 × 1024 bridge painting, all times in seconds.
export const hinge = { x: 973, y: 606 };
export const span = 310;
export const landing = { x: 1070, y: 695 };
export const clack = 6.2;
export const latch = 6.47;
export const release = 9.46;
export const impact = 10;
export const narration = 13;
export const end = 19;
export const cuts = [0, 1.78, 4.5, 7, 9, 10.32, narration, 16] as const;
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
// Shots 3 & 4 share a camera. The cut to the shelf waits for the squash.
function camera(shot: number, t: number) {
  const move = ease(t, cuts[shot], cuts[shot + 1] ?? end);
  switch (shot) {
    case 0:
      return {
        cx: 726 + 10 * move,
        cy: 520,
        width: 268 - 18 * move,
        height: 154,
      };
    case 1:
      return {
        cx: 1047 + 43 * move,
        cy: 496,
        width: 934 - 56 * move,
        height: 525,
      };
    case 2:
      return {
        cx: 975 + 28 * move,
        cy: 431,
        width: 1090 - 77 * move,
        height: 482,
      };
    case 3:
    case 4: {
      const drift = ease(t, 7, 10.32);
      return {
        cx: 1020 + 13 * drift,
        cy: 473 + 15 * drift,
        width: 1000 - 35 * drift,
        height: 571,
      };
    }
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
        cy: 504 + 3 * move,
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
  const width = Math.max(view.width * (1 - tight), view.height * aspect);
  const height = width / aspect;
  return {
    x: view.cx - width / 2,
    y: Math.max(-580, view.cy - height / 2),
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

export const catches = [7.23, 7.85, 8.44, 8.89, 9.26];
// Each catch briefly slows the slide. The last boards pass under the
// belly as the hindquarters slip into the open bay beside the bearing.
export function deckPosition(t: number) {
  const slide =
    9 * ease(t, 6.54, 7.23) +
    15 * ease(t, 7.25, 7.85) +
    19 * ease(t, 7.87, 8.44) +
    24 * ease(t, 8.46, 8.89) +
    26 * ease(t, 8.91, 9.26) +
    18 * ease(t, 9.26, release);
  return { along: 203 - slide, depth: 47 * (1 - ease(t, 8.96, release)) };
}
const runStart = 1.9;
const pace = 140;
const startX = 766;
export const runStop = boardPoint(0, 203, 47).x;

// The foreground and far feet have their own tracks. Each pair lands a
// quarter second apart. Interpolate only the airborne part of each stride.
export function stride(t: number, front: boolean, near: boolean) {
  const first = runStart + (front ? 0 : 0.25);
  const cycle = Math.min(6, Math.floor((t - first + 1e-7) * 2));
  const plant = first + cycle * 0.5;
  const from = (i: number) => {
    const base = startX + (first - runStart + i * 0.5) * pace;
    const x =
      i === 6 ? runStop + (front ? 18 : -32) : base + (front ? 31 : -26);
    return x + (near ? 0 : 16);
  };
  const rest = startX - 40 + (front ? 32 : -33) + (near ? 0 : 16);
  const dt = t - plant;
  const swing =
    cycle < 0
      ? ease(t, front ? 1.6 : 1.74, first)
      : cycle === 6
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
      t < 1.9
        ? startX - 40 + 40 * progress(t, 1.4, 1.9) ** 1.75
        : t < 4.82
          ? startX + pace * (t - runStart)
          : runStop -
            (runStop - (startX + pace * 2.92)) *
              (1 - progress(t, 4.82, 5.2)) ** 2;
    return { x, y: 559 };
  }
  const { along, depth } = deckPosition(t);
  const edge = boardPoint(lift, along, depth);
  if (t < release) return edge;
  if (t >= impact) return landing;
  const f = progress(t, release, impact);
  return {
    x: edge.x + (landing.x - edge.x) * f,
    y: edge.y + (landing.y - edge.y) * f * f,
  };
}

export function openingFrame(seconds: number, motion = true) {
  const shot = cuts.filter((start) => seconds >= start).length - 1;
  const t = motion ? seconds : stills[shot];
  const lever = 1 - (1 - progress(t, clack, latch)) ** 2;
  const lift = 8 * ease(t, clack, 6.4) + 40 * ease(t, 6.4, 9);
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

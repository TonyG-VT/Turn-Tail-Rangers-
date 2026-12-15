import lines from "./lines.json";

// All distances are in the 1536 × 1024 bridge painting, all times in seconds.
export const hinge = { x: 973, y: 579 };
export const span = 310;
export const landing = { x: 1068, y: 689 };
export const clack = 6.2;
export const latch = 6.47;
export const release = 9.12;
export const impact = 10;
export const narration = 13;
export const end = 19;
export const cuts = [0, 1.78, 4.5, 7, 9, 10.32, narration, 16] as const;
const stills = [0.48, 3.9, 6.27, 8, 9.83, 10.62, 14.3, 17.9];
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

function camera(shot: number, t: number) {
  const move = ease(t, cuts[shot], cuts[shot + 1] ?? end);
  switch (shot) {
    case 0: {
      const push = 0.45 * progress(t, 0, cuts[1]) + 0.55 * move;
      return { x: 577 + 17 * push, y: 420 + 7 * push, width: 306 - 12 * push };
    }
    case 1:
      return {
        x: 648 + 59 * move,
        y: 273 + 30 * move,
        width: 846 - 55 * move,
      };
    case 2:
      // Two thirds of the deck and its far edge are already in sight
      // at impact. A slow pan keeps the lever legible through the hit.
      return { x: 567 + 14 * move, y: 207 - 10 * move, width: 681 + 17 * move };
    case 3:
    case 4: {
      const drift = ease(t, 7, 10.32);
      return {
        x: 566 + 22 * drift,
        y: 189 + 19 * drift,
        width: 922 - 44 * drift,
      };
    }
    case 5:
      return { x: 923 - 9 * move, y: 544 - 22 * move, width: 305 + 26 * move };
    case 6:
      return { x: 580 - 18 * move, y: 214 - 9 * move, width: 912 + 22 * move };
    default:
      return { x: 935 + 9 * move, y: 534 + 8 * move, width: 292 - 17 * move };
  }
}

// Use the original full-height village in tall windows, with close-ups
// composed separately. The same scale applies on both axes.
export function stageView({ shot, view, t }: OpeningFrame, aspect: number) {
  const tall = ease(1.6 - aspect, 0, 0.76);
  let x = view.x,
    width = view.width;
  if (shot === 0 || shot === 5 || shot === 7) {
    width *= 1 - 0.27 * tall;
    x += (view.width - width) / 2;
  } else if (shot === 3 || shot === 4 || shot === 6) {
    const pan = ease(t, 7, 10.32);
    x += (606 + 5 * pan - x) * tall;
    width += (836 - 4 * pan - width) * tall;
  }
  width = Math.min(width, 1024 * aspect);
  const height = width / aspect;
  const center = view.y + (view.width * 5) / 16;
  const y = Math.max(0, Math.min(1024 - height, center - height * 0.5));
  return { x, y, width, height };
}

// A point on the deck in side elevation. Depth runs toward the far rail.
// The dog follows the same moving board all the way to the near lip.
export function boardPoint(degrees: number, along: number, depth = 0) {
  const a = radians(degrees);
  return {
    x: hinge.x + Math.cos(a) * along,
    y: hinge.y - Math.sin(a) * along - depth,
  };
}

// Four short, increasingly unsuccessful catches. The hind feet are
// carried back down the boards. The near edge is open below the rail.
export function crossing(t: number, lift: number) {
  const slip =
    11 * ease(t, 7.14, 7.56) +
    14 * ease(t, 7.75, 8.16) +
    17 * ease(t, 8.34, 8.69) +
    21 * ease(t, 8.75, release);
  const edge = boardPoint(lift, 213 - slip, 25 * (1 - ease(t, 8, release)));
  if (t < release) return edge;
  const fall = progress(t, release, impact);
  return {
    x: edge.x + (landing.x - edge.x) * fall,
    y: edge.y + (landing.y - edge.y) * fall * fall,
  };
}

// Each pair bears weight on a fixed patch. Offsets are measured at
// the near toes in the canter drawings. Between plants the body flies
// in a short arc from the last hind toe to the next forepaw.
export function stride(t: number) {
  const beat = Math.floor((t - 2.2 + 1e-7) / 0.6);
  const dt = t - (2.2 + 0.6 * beat);
  const fore = 817 + 94 * beat;
  const hind = beat === -1 ? 676 : fore - 34;
  const floor = 567 - 13 * ease(beat, -1, 2);
  const phase = progress(dt, 0.38, 0.6);
  const air = 4 * phase * (1 - phase);
  const toe = dt < 0.22 ? fore : hind;
  const leg = dt < 0.22 ? "front" : dt < 0.38 ? "hind" : "air";
  return { beat, dt, fore, hind, floor, phase, air, toe, leg };
}

export function openingFrame(seconds: number, motion = true) {
  const shot = cuts.filter((start) => seconds >= start).length - 1;
  const t = motion ? seconds : stills[shot];
  const lever = 1 - (1 - progress(t, clack, latch)) ** 2;
  const lift =
    5 * ease(t, clack + 0.07, clack + 0.27) + 43 * ease(t, clack + 0.27, 9);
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

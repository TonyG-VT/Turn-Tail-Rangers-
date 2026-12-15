import lines from "./lines.json";

// All distances are in the 1536 × 1024 bridge painting, all times in seconds.
export const hinge = { x: 973, y: 579 };
export const span = 310;
export const landing = { x: 1083, y: 689 };
export const clack = 6.25;
export const narration = 13;
export const end = 19;
export const cuts = [0, 2, 4.5, 7, 9, 10, narration, 16] as const;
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
      const push = ease(t, 1.58, 2);
      return {
        x: 600 + 7 * move + 32 * push,
        y: 438 + 6 * move,
        width: 269 - 11 * move,
      };
    }
    case 1:
      return { x: 692 + 74 * move, y: 307 + 18 * move, width: 840 - 82 * move };
    case 2: {
      const inwards = ease(t, 4.5, 6.22),
        out = ease(t, 6.25, 7);
      return {
        x: 469 + 110 * inwards - 8 * out,
        y: 230 + 43 * inwards - 11 * out,
        width: 554 - 110 * inwards + 53 * out,
      };
    }
    case 3:
    case 4: {
      // Follow the slip without losing either the landing spot or Mom.
      const tilt = ease(t, 8.93, 10);
      return {
        x: 837 + 4 * ease(t, 7, 8.98) + 5 * tilt,
        y: 292 + 21 * ease(t, 7, 8.98) + 50 * tilt,
        width: 693 - 39 * ease(t, 7, 8.98) - 32 * tilt,
      };
    }
    case 5:
      return { x: 969 - 24 * move, y: 566 - 26 * move, width: 248 + 50 * move };
    case 6:
      return { x: 628 - 36 * move, y: 236 - 24 * move, width: 904 + 36 * move };
    default:
      return { x: 963 + 8 * move, y: 552 + 7 * move, width: 283 - 17 * move };
  }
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

function crossing(t: number, lift: number) {
  const slip = ease(t, 7.48, 9);
  const along = 161 - 36 * slip;
  const edge = boardPoint(lift, along, 29 * (1 - slip));
  if (t < 9) return edge;
  const fall = progress(t, 9, 10);
  return {
    x: edge.x + (landing.x - edge.x) * fall,
    y: edge.y + (landing.y - edge.y) * fall * fall,
  };
}

export function openingFrame(seconds: number, motion = true) {
  const shot = cuts.filter((start) => seconds >= start).length - 1;
  const t = motion ? seconds : stills[shot];
  const lever = ease(t, 6.01, clack);
  const lift = 48 * ease(t, clack, 9);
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

import lines from "./lines.json";

// All distances are in the 1536 × 1024 bridge painting, all times in seconds.
export const hinge = { x: 973, y: 606 };
export const span = 310;
export const landing = { x: 1070, y: 695 };
export const clack = 6.2;
export const latch = 6.47;
export const release = 9.2;
export const impact = 10;
export const dropStart = impact - 11 / 30;
export const narration = 13;
export const end = 19.8;
export const fadeStart = end - 0.62;
export const questionHold = fadeStart - 0.16;
export const cuts = [0, 1.57, 4.5, 7, 9, 10.32, narration, 16] as const;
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
  const portrait = ease(1.25 - aspect, 0, 0.5);
  // Hold both banks first. Follow the charge into a locked composition
  // for the shove, then move right to catch Mom's call and the ledge.
  // Interpolate screen scale and offset so the picture eases at both ends.
  if (portrait && shot >= 1 && shot <= 4) {
    const road = Math.max(0, Math.min(240, aspect * 2100 - view.width));
    const wideWidth = view.width + portrait * road;
    const charge = portrait * ease(t, 3.92, 5.77);
    const follow = portrait * ease(t, 6.61, 8.39);
    const scale =
      (1 - charge) / wideWidth + (charge - follow) / 770 + follow / 597;
    const width = 1 / scale;
    const left =
      ((1 - charge) * (1520 - wideWidth)) / wideWidth +
      ((charge - follow) * 530) / 770 +
      (follow * 907) / 597;
    const height = width / aspect;
    return {
      x: left * width,
      y: Math.max(-580, view.cy + 24 * follow - height / 2),
      width,
      height,
    };
  }
  // Give both panoramic close-ups the same shelf and caption margins.
  // Keep Mom's toes outside the upper right corner of each one.
  const wide = ease(aspect, 1.78, 2.32);
  const shelf = shot === 5 || shot === 7;
  const headroom = shelf ? 222 - view.height : shot === 6 ? 78 : 0;
  const width = Math.max(
    view.width * (1 - tight),
    shelf ? 238 * portrait : 0,
    (view.height + wide * headroom) * aspect,
  );
  const height = width / aspect;
  // On a narrow screen follow the bound until both front paws land.
  const follow = shot === 0 ? 132 * tight * ease(t, 0.8, cuts[1]) : 0;
  const cx = view.cx + (shelf ? (1060 - view.cx) * wide : follow);
  const cy = view.cy + (shelf ? (676 - view.cy) * wide : 0);
  return {
    x: shelf
      ? cx - width / 2 + portrait * (937 - cx + width / 2)
      : cx - width / 2,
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

export const slip = 7.4;
export const miss = 8.84;
export const hopStart = 5.9;
export const hopEnd = 6.29;
export const hopLength = 32;
export const catches = [7.55, 8.05, 8.5, 8.89, 9.18];
export const railEnds = [18, 280] as const;

// The first skid belongs to the hind feet. The chest follows, briefly
// checking at each catch. Keep some downhill travel between the bursts.
export function deckPosition(t: number) {
  const hop = hopLength * ease(t, hopStart, hopEnd);
  const slide =
    12 * ease(t, slip + 0.08, 7.77) +
    14 * ease(t, 7.94, 8.22) +
    17 * ease(t, 8.36, 8.64) +
    21 * ease(t, 8.75, 9.04) +
    16 * ease(t, 9, release) +
    12 * progress(t, slip + 0.08, release);
  const depth =
    47 -
    7 * ease(t, 7.9, 8.3) -
    13 * ease(t, 8.35, 8.76) -
    27 * ease(t, 8.77, 9.09);
  return { along: 203 + hop - slide, depth };
}

// Roll chest first over the near beam. The hind pads skid on its top
// until the last one gives way. Right himself just before touchdown.
export function tilt(t: number, lift: number) {
  return (
    -lift + 81 * ease(t, miss, 9.57) - 33 * progress(t, 9.76, impact) ** 1.58
  );
}
const extension = 12;
export function fallPose(t: number) {
  const spread = Math.sin(Math.PI * progress(t, release, impact));
  const extend = ease(t, 9.8, impact) - ease(t, impact, 10.095);
  const gather = ease(t, 10.39, 10.91);
  return { spread, extend, gather, breath: Math.sin(t * 4.51) };
}

// Track the middle of the actual torso between shoulder and hip. Drive
// this point ballistically so changing the limb pose cannot steer him.
export function chestOffset(t: number, angle = tilt(t, 48)) {
  const { extend, breath } = fallPose(t);
  const x = -4;
  const y = -22.5 - 1.1 * breath - extension * extend;
  const a = radians(angle);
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

// The cut follows the second forepaw contact. Each pad touches its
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
  const kick = launch && !front ? ease(t, lift, 1.17) - ease(t, 1.27, 1.54) : 0;
  const height =
    (front ? (launch ? 18 : 14) : 11) * arch + (near ? 6 : -3) * kick;
  const roll = arch * (front ? 0.68 - 1.12 * swing : 0.55 - 0.48 * swing);
  return {
    toe: toe + (near ? -5 : 3) * kick,
    height,
    roll: roll + (near ? -0.3 : 0.28) * kick,
    planted: height < 1e-5,
  };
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
  if (t <= miss) return edge;
  if (t >= impact) return landing;
  // Pivot about the hind pads as the near forepaw misses. Advance
  // across the top face before starting the free arc.
  const roll = progress(t, miss, release);
  const centre = chestOffset(t, -lift);
  const normal = radians(lift);
  const reach = 57 * roll ** 2 * (1.45 - 0.45 * roll);
  const offset = chestOffset(t, tilt(t, lift));
  // Brake the outward swing while the last hind paw is still on the beam.
  const pivotTime = progress(t, 9.05, release);
  const pivot =
    9 * ease(pivotTime, 0, 1) + 26 * pivotTime ** 2 * (1 - pivotTime);
  if (t <= release)
    return {
      x: edge.x + centre.x + reach * Math.sin(normal) + pivot - offset.x,
      y: edge.y + centre.y + reach * Math.cos(normal) - offset.y,
    };

  // The hips follow over the lip. Ease into the sideways drift toward
  // the shelf, keeping that velocity all the way through free fall.
  const start = chestOffset(release, -48);
  const finish = chestOffset(impact);
  const x = edge.x + start.x + reach * Math.sin(normal) + pivot;
  const y = edge.y + start.y + reach * Math.cos(normal);
  const turn = dropStart - release;
  const duration = impact - dropStart;
  const p = progress(t, release, dropStart);
  const fall = Math.max(0, t - dropStart);
  // Blend the two velocities by p³. Its integral gives a quarter of
  // the roll time at exit speed.
  const carry = (turn * p ** 4) / 4;
  const vx = (landing.x + finish.x - x) / (turn / 4 + duration);
  const vy = 26;
  const rollY = 132 * (turn * p - carry) + vy * carry;
  // Let gravity carry him down. Save the length of the paw extension
  // for the last three frames so the torso drives into the plant even
  // when the first grounded picture already includes a little squash.
  const plunge = progress(t, impact - 0.1, impact);
  const drop = landing.y + finish.y - y - rollY - vy * duration - extension;
  return {
    x: x + vx * (carry + fall) - offset.x,
    y:
      y +
      rollY +
      vy * fall +
      drop * (fall / duration) ** 2 +
      extension * plunge ** 4 -
      offset.y,
  };
}

// Integrate the hoist speed. The cable takes up in two frames, then
// pulls steadily until the brake slows the span into the top stop.
export const liftStart = latch + 0.04;
export function bridgeAngle(t: number) {
  const ramp = 0.08,
    brake = 0.96;
  const duration = 9 - liftStart;
  const elapsed = Math.max(0, Math.min(duration, t - liftStart));
  const travel = duration - (ramp + brake) / 2;
  if (elapsed < ramp) return (48 * elapsed ** 2) / (2 * ramp * travel);
  if (elapsed > duration - brake)
    return 48 - (48 * (duration - elapsed) ** 2) / (2 * brake * travel);
  return (48 * (elapsed - ramp / 2)) / travel;
}

export function openingFrame(seconds: number, motion = true) {
  const shot = cuts.filter((start) => seconds >= start).length - 1;
  const t = motion ? seconds : stills[shot];
  const lever = ease(t, clack, latch);
  const lift = bridgeAngle(t);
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

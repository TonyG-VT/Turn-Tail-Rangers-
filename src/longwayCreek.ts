import { ease, progress } from "./opening";
import type { Starter } from "./longway";

type Art = (key: string) => HTMLImageElement;
type Brush = CanvasRenderingContext2D;
type CreekFrame = {
  skin: number;
  starter: Starter;
  grown: boolean;
  t: number;
  unfold: number;
  walk: number;
  hint: "friend" | "";
  motion: boolean;
};
type Point = [number, number];

// Use the painted flame as a second articulated tail. Clip away the legs
// and face, then fan it out behind the nearer tail, pivoting at the hip.
export function farTail(
  c: Brush,
  pic: HTMLImageElement,
  width: number,
  height: number,
  t: number,
) {
  c.save();
  c.translate(-width * 0.5, -height);
  c.scale(width, height);
  // Anchor the second flame low on the haunch. Its tip must clear
  // the front flame even at the top of the swing on the far bank.
  c.translate(0.33, 0.7);
  c.rotate(-1.31 + 0.045 * Math.sin(4.4 * t));
  c.scale(0.6, 1.02);
  c.translate(-0.414, -0.594);
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(0.47, 0);
  c.lineTo(0.47, 0.56);
  c.lineTo(0.32, 0.745);
  c.lineTo(0, 0.745);
  c.clip();
  c.drawImage(pic, 0, 0, 1, 1);
  c.restore();
}

// The same 1248 × 780 action area in both shots. The tall shot opens up
// the valley above and meadow below, with no sideways pan during a tap.
function framing(w: number, h: number) {
  const sx = w / 1248;
  const sy = Math.min(h / 758, Math.max(sx, h / 1664));
  return { sx, sy, y: h / 2 - 390 * sy };
}

export function creekTargets(canvas: HTMLCanvasElement) {
  const { sx, sy, y } = framing(canvas.clientWidth, canvas.clientHeight);
  return {
    friend: { x: 633 * sx, y: y + 529 * sy },
  };
}

const plank: Point[] = [
  [105, 424],
  [222, 417],
  [314, 411],
  [962, 370],
  [1032, 360],
  [1098, 340],
];
const bank: Point[] = [
  // Friend and Crumb on the planks, Ranger already on the path.
  // Detour left of the rope post before turning toward the bank.
  [286, 405],
  [168, 430],
  [64, 438],
  [62, 514],
  [85, 572],
  [166, 613],
  [302, 661],
  [478, 699],
  [615, 723],
  [740, 716],
  [900, 673],
  [1030, 624],
  [1121, 566],
  [1171, 503],
  [1184, 447],
  [1170, 389],
  [1098, 340],
];

// Followers use the same path a few steps back. Distance drives the
// walk cycle even as the group accelerates or slows at the gate.
function walkPath(path: Point[]) {
  const marks = [0];
  for (let i = 1; i < path.length; i++) {
    const [x, y] = path[i],
      [a, b] = path[i - 1];
    marks.push(marks[i - 1] + Math.hypot(x - a, y - b));
  }
  return (u: number, start: number, gap: number) => {
    const speed = 1 / 0.92;
    const coast = (n: number) => (n * n * speed) / 0.16;
    const step =
      u < 0.08 ? coast(u) : u > 0.92 ? 1 - coast(1 - u) : (u - 0.04) * speed;
    const d = marks[start] + step * (marks.at(-1)! - gap - marks[start]);
    let i = 1;
    while (i < marks.length - 1 && marks[i] < d) ++i;
    const p = progress(d, marks[i - 1], marks[i]);
    const [a, b] = path[i - 1],
      [x, y] = path[i];
    const dx = x - a,
      dy = y - b;
    return {
      x: a + p * dx,
      y: b + p * dy,
      left: dx < 0,
      facing: Math.abs(dx) * 1.12 > Math.abs(dy) ? 4 : dy < 0 ? 8 : 0,
      distance: d - marks[start],
    };
  };
}
const onPlank = walkPath(plank),
  onBank = walkPath(bank);

function pool(c: Brush, t: number) {
  c.save();
  c.strokeStyle = "#e2ffff";
  for (let i = 0; i < 38; i++) {
    const p = (i * 0.718 + t * 0.47) % 1;
    const x = 330 + ((i * 173) % 472);
    const y = 198 + ((i * 93) % 130);
    c.globalAlpha = 0.56 * Math.sin(p * Math.PI);
    c.lineWidth = i % 3 === 0 ? 2 : 1;
    c.beginPath();
    c.ellipse(x + 6 * p, y + 12 * p, 4 + p * 14, 1 + p * 3, 0, 0.22, 2.48);
    c.stroke();
  }
  for (let i = 0; i < 3; i++) {
    const p = (i / 3 + t * 0.49) % 1;
    c.globalAlpha = 0.7 * (1 - p);
    c.lineWidth = 2;
    c.beginPath();
    c.ellipse(625, 620, 133 + 84 * p, 45 + 10 * p, 0, 0.13, 1.26);
    c.stroke();
    c.beginPath();
    c.ellipse(625, 620, 133 + 84 * p, 45 + 10 * p, 0, 2.12, 3.21);
    c.stroke();
  }
  c.restore();
}

function shade(c: Brush, x: number, y: number, width: number) {
  c.save();
  c.translate(x, y);
  c.scale(width, width * 0.21);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
  g.addColorStop(0, "#2f1410ad");
  g.addColorStop(1, "#2f141000");
  c.fillStyle = g;
  c.fillRect(-1, -1, 2, 2);
  c.restore();
}

// fittings.webp holds the plank followed by two separate painted leaves.
// Each shell leaf opens around its own brass hinge. It tips up the last
// few degrees to meet the underside of the board as the rocking stops.
function bridge(c: Brush, art: Art, f: CreekFrame, brace: boolean) {
  const parts = art("longway-creek/fittings");
  const kx = parts.width / 728,
    ky = parts.height / 270;
  if (brace) {
    shade(c, 618, 611, 126);
    for (const left of [true, false]) {
      const x = left ? 577 : 721,
        y = left ? 525 : 514;
      const p = f.motion
        ? ease(f.unfold, left ? 0 : 0.07, 0.94)
        : Number(f.unfold > 0.5);
      if (p <= 0.01) continue;
      const angle = ((1 - p) * Math.PI) / 2;
      c.save();
      c.translate(x, y);
      c.rotate((left ? -1 : 1) * (1 - p) * 0.48);
      c.scale(Math.cos(angle), 1);
      const origin = left ? 284 : 674,
        width = left ? 390 : 338;
      c.drawImage(
        parts,
        (origin - 284) * kx,
        118 * ky,
        width * kx,
        152 * ky,
        origin - x,
        406 - y,
        width,
        152,
      );
      c.restore();
    }
    const h = 192;
    const body = art("longway/turtle");
    const width = (h * body.width) / body.height;
    c.drawImage(body, 618 - width / 2, 627 - h, width, h);
  }
  const wobble = f.motion
    ? Math.sin(f.t * 5.4) * (1 - ease(f.unfold, 0.32, 0.86))
    : 0;
  c.save();
  c.translate(643, 399 - Math.abs(wobble) * 8);
  c.rotate(wobble * 0.032);
  c.drawImage(
    parts,
    0,
    0,
    parts.width,
    117 * ky,
    284 - 643,
    350 - 399,
    728,
    117,
  );
  c.restore();
}

export function cue(c: Brush, x: number, y: number, r: number, t: number) {
  c.save();
  c.translate(x, y);
  c.scale(1, 0.8);
  c.beginPath();
  c.arc(0, 0, r + 4 * Math.sin(t * 4), 0, 2 * Math.PI);
  c.strokeStyle = "#75411e";
  c.lineWidth = 9;
  c.stroke();
  c.lineWidth = 6;
  c.strokeStyle = "#ffdf61";
  c.stroke();
  c.lineWidth = 2;
  c.strokeStyle = "#fffedf";
  c.stroke();
  c.restore();
}

export function paintCreek(canvas: HTMLCanvasElement, art: Art, f: CreekFrame) {
  const w = canvas.clientWidth,
    h = canvas.clientHeight;
  if (!w || !h) return;
  const ratio = Math.min(devicePixelRatio, 2, 2048 / Math.max(w, h));
  if (canvas.width !== Math.round(w * ratio))
    canvas.width = Math.round(w * ratio);
  if (canvas.height !== Math.round(h * ratio))
    canvas.height = Math.round(h * ratio);
  const c = canvas.getContext("2d", { alpha: false })!;
  const frame = framing(canvas.width, canvas.height);
  const brace = f.starter === "turtle" && f.grown;
  const t = f.motion ? f.t : 0,
    moving = f.walk > 0 && f.walk < 1,
    path = brace ? onPlank : onBank;
  c.save();
  c.translate(0, frame.y);
  c.scale(frame.sx, frame.sy);
  c.imageSmoothingQuality = "high";
  c.drawImage(art("longway-creek/stream"), 0, -442, 1248, 1664);
  if (f.motion) pool(c, t);
  bridge(c, art, f, brace);
  if (f.hint === "friend") cue(c, 633, 529, 125, t);

  function actor(
    id: string,
    p: ReturnType<typeof path>,
    height: number,
    bounce: number,
    flip = false,
    lean = 0,
  ) {
    const pic = art(id);
    const width = (height * pic.width) / pic.height;
    shade(c, p.x, p.y, height * 0.58);
    c.save();
    c.translate(p.x, p.y - bounce);
    c.rotate(lean);
    if (flip) c.scale(-1, 1);
    if (id === "longway/fox") farTail(c, pic, width, height, t);
    c.drawImage(pic, -width / 2, -height, width, height);
    c.restore();
  }

  const cast: Parameters<typeof actor>[] = [];
  const hero = path(f.walk, brace ? 1 : 4, 0);
  const dog = path(f.walk, brace ? 0 : 1, 115);
  const stride = moving ? hero.distance / 139 : 0;
  const step = moving ? [1, 2, 3, 0][Math.floor(stride * 4) % 4] : 0;
  const dir = f.walk === 1 ? 8 : f.walk === 0 ? 4 : hero.facing;
  const size = 165 + progress(hero.y, 340, 710) * 48;
  const bob = f.motion ? Math.abs(Math.sin(stride * Math.PI * 2)) * 4 : 0;
  cast.push([
    ("hab"[f.skin] || "h") + (dir + step),
    hero,
    size,
    bob,
    dir === 4 && hero.left && moving,
  ]);

  const run = moving ? dog.distance / 136 : 0;
  const cel = ["contact", "pass", "coil", "extend"][Math.floor(run * 4) % 4];
  const leap = f.motion ? Math.max(0, -Math.sin(run * Math.PI * 2)) * 14 : 0;
  const height = moving
    ? cel === "extend"
      ? 77
      : cel === "coil"
        ? 84
        : 80
    : 84;
  cast.push([
    "opening/" + (moving ? cel : "smile"),
    dog,
    height,
    leap,
    moving && dog.left,
  ]);

  if (!brace) {
    const pet = onBank(f.walk, 0, 236);
    const fly = f.starter === "bat";
    const gait = f.motion && moving ? Math.sin(pet.distance / 18) : 0;
    const key = f.grown
      ? "longway/"
      : !moving
        ? ""
        : pet.facing === 8
          ? "back"
          : gait > 0.1
            ? "run"
            : "";
    const bounce = fly ? 70 + Math.sin(t * 4) * 8 : Math.abs(gait) * 11;
    cast.push([
      key + f.starter,
      pet,
      f.grown ? 127 : 91,
      bounce,
      moving && pet.left,
      gait * 0.055,
    ]);
  }
  cast.sort((a, b) => a[1].y - b[1].y);
  for (const member of cast) actor(...member);
  c.restore();
}

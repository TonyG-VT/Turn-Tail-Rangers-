import { clack, ease, progress } from "./opening";

export const brackCels = ["gallop", "drive", "strike"] as const;
type Canvas = CanvasRenderingContext2D;
type Art = (name: string) => HTMLImageElement;

// The playable bridge uses a 48-unit lever at 1.3 scale. The pivot and
// red ball centre are (91,152) and (137,41) on the original 180×278 art.
const metal = (48 * 1.3) / 278;
const pivotX = 930,
  pivotY = 432 - 126 * metal;
const swing = Math.atan2(46, 111);
const armLength = Math.hypot(46, 111) * metal;
function knob(lever: number) {
  const theta = swing * (2 * lever - 1);
  return {
    x: pivotX + Math.sin(theta) * armLength,
    y: pivotY - Math.cos(theta) * armLength,
  };
}
const size = 0.39; // painting units per pixel on the ram sheets
const arc = (t: number, a: number, b: number) =>
  Math.sin(Math.PI * progress(t, a, b));

function shade(c: Canvas, x: number, y: number, w: number, h: number) {
  c.save();
  c.translate(x, y);
  c.scale(w, h);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
  g.addColorStop(0, "#381325b8");
  g.addColorStop(1, "#52201800");
  c.fillStyle = g;
  c.fillRect(-1, -1, 2, 2);
  c.restore();
}

// Work in the original cel's coordinates. All pieces have just a rigid
// transform, so neither the engraved scrolls nor the joints change shape.
function piece(
  c: Canvas,
  image: HTMLImageElement,
  path: string,
  x: number,
  y: number,
  u: number,
  v: number,
  angle: number,
) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.scale(-size, size);
  c.translate(-u, -v);
  c.clip(new Path2D(path));
  c.drawImage(image, 0, 0);
  c.restore();
}

function drawLever(c: Canvas, art: Art, lever: number) {
  shade(c, pivotX, 437, 37, 8);
  c.save();
  c.translate(pivotX, pivotY);
  // Same painted capstone as the support below the bridge.
  c.drawImage(
    art("opening/ledge"),
    0,
    0,
    418,
    107,
    -26,
    19,
    52,
    (52 * 107) / 418,
  );
  c.scale(metal, metal);
  c.translate(-91, -152);
  const plate = art("lever");
  // Preserve the four screws, wheat, raised slot and barrel. Complete the
  // top rim hidden under the original arm with the opposite side of the rim.
  c.drawImage(plate, 0, 101, 180, 177, 0, 101, 180, 177);
  c.save();
  c.clip(new Path2D("M88 100 H132 L116 137 L102 147 L95 154 H78 Z"));
  c.translate(180, 0);
  c.scale(-1, 1);
  c.drawImage(plate, 0, 101, 90, 34, 0, 101, 90, 34);
  c.restore();
  c.fillStyle = "#321910";
  c.fill(new Path2D("M85 133 Q103 133 114 137 L103 152 Q91 157 77 152 Z"));
  c.translate(91, 152);
  c.rotate(2 * swing * (lever - 1));
  c.translate(-91, -152);
  // Some interior pixels of the source ball have 251/255 alpha.
  // Back the enamel with solid red before painting its original highlights.
  c.fillStyle = "#982617";
  c.beginPath();
  c.arc(137, 41, 39, 0, 2 * Math.PI);
  c.fill();
  c.clip(
    new Path2D(
      "M88 0 H180 V90 L139 94 L105 153 Q92 158 77 152 L102 84 L88 70 Z",
    ),
  );
  c.drawImage(plate, 0, 0);
  c.restore();
}

// Two alternating diagonal pairs trot in. Each toe stays on one stone
// between swings, then all four stay there through the drive and recovery.
function step(t: number, front: boolean, near: boolean) {
  const [start, middle, end] = front
    ? near
      ? [617, 705, 787]
      : [669, 777, 848]
    : near
      ? [525, 620, 678]
      : [552, 644, 730];
  const first = front === near ? 4.7 : 4.91,
    last = front === near ? 5.15 : 5.34;
  const lift = arc(t, first - 0.26, first) + arc(t, last - 0.25, last);
  return {
    x:
      start +
      (middle - start) * ease(t, first - 0.26, first) +
      (end - middle) * ease(t, last - 0.25, last),
    y: near ? 470 : 452,
    lift,
  };
}

// The knee bends as the shoulder travels past the planted hoof. The
// cuff covers the two sliding ends of the armored links.
function leg(
  c: Canvas,
  art: Art,
  t: number,
  front: boolean,
  near: boolean,
  x: number,
  y: number,
) {
  const toe = step(t, front, near);
  const ankle = toe.y - 17 - toe.lift * 22;
  const dx = toe.x - x,
    dy = ankle - y;
  const flex =
    (front ? 1 : -1) *
    Math.sqrt(Math.max(0, 31 ** 2 - (dx * dx + dy * dy) * 0.25)) *
    0.62;
  const kx = x + dx * 0.5 + flex,
    ky = y + dy * 0.5;
  const armor = art("opening/strike");

  const lower = Math.atan2(kx - toe.x, ankle - ky);
  shade(c, toe.x, toe.y, 25, 6);
  // Sliding metal links run behind the painted knee and foot. Varying
  // their exposed length lets Brack take his weight without moving a hoof.
  function link(ax: number, ay: number, bx: number, by: number) {
    c.save();
    c.translate(ax, ay);
    c.rotate(Math.atan2(ax - bx, by - ay));
    const length = Math.hypot(ax - bx, by - ay);
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(0, length);
    c.lineWidth = 20;
    c.strokeStyle = "#281717";
    c.stroke();
    c.beginPath();
    c.roundRect(-8.7, -6, 17.4, length + 12, 8);
    c.clip();
    // Sample the same hand-painted ivory greave under each gold cuff.
    for (let i = -1; i * 14 < length + 6; i++) {
      c.save();
      c.translate(0, i * 14);
      if (i % 2) {
        c.translate(0, 14);
        c.scale(1, -1);
      }
      c.drawImage(armor, 480, 406, 44, 36, -8.8, 0, 17.6, 14.4);
      c.restore();
    }
    c.restore();
  }
  link(x, y, kx, ky);
  link(kx, ky, toe.x, ankle);
  piece(
    c,
    armor,
    "M459 448 L491 425 Q505 414 531 431 L557 449 V510 H453 Z",
    toe.x,
    ankle,
    507,
    465,
    toe.lift * 0.4,
  );
  piece(
    c,
    armor,
    "M449 372 Q470 388 482 363 Q501 341 526 365 Q537 374 521 405 Q510 402 502 404 Q495 418 476 407 Q445 399 449 372 Z",
    kx,
    ky,
    492,
    386,
    lower,
  );
}

function drawRam(c: Canvas, art: Art, t: number, lever: number) {
  const load = arc(t, 5.37, 6.1);
  const push = ease(t, 5.93, 6.24) - ease(t, 6.24, 6.94);
  const plant =
    arc(t, 4.7, 4.91) +
    arc(t, 4.91, 5.15) +
    arc(t, 5.15, 5.34) +
    arc(t, 5.34, 5.55);
  const idle = Math.sin((t - 7) * 2.9) * ease(t, 6.9, 7.4);
  // Coast into the last two plants, then load up over the hind legs.
  const travel = Math.min(t - 4.5, 0.93) - 0.12 * progress(t, 5.19, 5.43) ** 2;
  const x = 637 + 173 * travel - 9 * load + 14 * push;
  const y = 395 + 7 * plant ** 2 - 3 * load + 14 * push + 1.3 * idle;
  shade(c, x - 21, 459, 134, 24);
  leg(c, art, t, false, false, x - 47, y - 9);
  leg(c, art, t, true, false, x + 46, y - 8);
  const pitch = 0.16 * push - 0.1 * load;
  c.fillStyle = "#33201d";
  c.beginPath();
  c.ellipse(x - 23, y - 6, 49, 16, pitch, 0, 2 * Math.PI);
  c.fill();
  const hipY = y - 5 - 78 * Math.sin(pitch);
  c.beginPath();
  c.ellipse(x - 78, hipY, 13, 12, pitch, 0, 2 * Math.PI);
  c.fill();
  c.beginPath();
  c.ellipse(x + 3, y + 3, 15, 14, pitch, 0, 2 * Math.PI);
  c.fill();
  leg(c, art, t, false, true, x - 78, hipY);
  leg(c, art, t, true, true, x, y);
  piece(
    c,
    art("opening/gallop"),
    "M60 174 H265 L352 190 H565 V289 L492 292 L478 293 Q466 306 480 323 L477 335 Q434 347 409 325 Q388 325 375 311 Q332 349 282 346 Q292 314 256 300 Q222 299 208 340 Q166 342 131 314 L111 294 L82 281 Z",
    x,
    y,
    250,
    301,
    pitch,
  );
  // The outer horn's leftmost opaque pixel in drive.webp is (11,156).
  // Place it tangent to the ball at the clack. The handle outruns the
  // follow-through. Brack lifts his gaze to follow the bridge afterwards.
  const aim = progress(t, 5.87, clack) ** 1.75 - ease(t, 6.33, 6.9);
  // Push the first 30% of the swing (~44 ms) against the ball.
  const ball = knob(Math.min(lever, 0.3) * (1 - ease(t, 6.27, 6.49)));
  // Contact begins at the outline. Let the brass tuck just behind the
  // opaque red paint as he presses, even on a downsampled portrait view.
  const press = 2 * arc(t, clack, clack + 0.06);
  const hx = ball.x - 40.5 * metal - (225 - 11) * size + press;
  const hy = ball.y - (156 - 141) * size;
  const watch = 0.1 * ease(t, 6.9, 8.9) - 0.08 * ease(t, 9, 10);
  piece(
    c,
    art("opening/drive"),
    "M0 0 H473 V126 L427 130 L445 143 Q399 140 379 174 L346 194 Q327 245 274 254 Q278 292 276 320 L256 311 L233 364 Q221 363 207 349 L209 355 L185 340 L182 347 Q149 329 151 316 Q124 322 107 307 L0 323 Z",
    (x + 24) * (1 - aim) + hx * aim - 8 * arc(t, 5.94, clack),
    (y - 61 - 9 * load) * (1 - aim) + hy * aim,
    225,
    141,
    -(0.85 + 0.21 * load + 0.018 * idle + watch) * (1 - aim),
  );
}

export function drawBrack(c: Canvas, art: Art, t: number, lever: number) {
  if (t >= 4.5) drawRam(c, art, t, lever);
  drawLever(c, art, lever);
}

import { clack, latch, ease, progress } from "./opening";

export const brackCels = ["gallop", "drive", "strike"] as const;
type Canvas = CanvasRenderingContext2D;
type Art = (name: string) => HTMLImageElement | HTMLCanvasElement;

// Match lever.webp's pivot (91,152) and enamel centre (137,41).
// Give the mechanism more space in this view so the strike reads in portrait.
const metal = 0.35;
const pivotX = 939,
  pivotY = 402;
const swing = Math.atan2(46, 111);
// Cock the handle farther toward the road so the ram can drive it
// through the first third of the arc without reaching the post.
const stroke = swing + 0.82;
const armLength = Math.hypot(46, 111) * metal;
// A wider field of view in portrait needs a larger enamel target. Keep
// the ball centered on the shaft, and aim the horn and spark at its rim.
function knobScale(c: Canvas) {
  return 1 + 0.4 * ease(1 - c.canvas.width / c.canvas.height, 0, 0.25);
}
function knob(lever: number) {
  const theta = swing + stroke * (lever - 1);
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
  image: HTMLImageElement | HTMLCanvasElement,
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

// The rod runs from the lever to the far bearing on the moving span.
// A highlight follows the stroke down to the pin on release.
function linkage(c: Canvas, art: Art, t: number) {
  c.save();
  const p = progress(t, clack + 0.13, latch + 0.06);
  // Run the elbow high on the stone so the raised back rail clears
  // its fitting. The lower end stays pinned to the far bearing.
  const rod = new Path2D("M958 421 L987 429 Q992 431 992 438 V512");
  c.lineCap = "round";
  for (const [width, color] of [
    [11, "#411e13"],
    [8, "#a04d20"],
    [5, "#de8839"],
    [2, "#ffe990"],
  ] as const) {
    c.lineWidth = width;
    c.strokeStyle = color;
    c.stroke(rod);
    c.translate(-0.43, 0);
  }
  c.restore();
  for (const y of [434, 485, 507]) {
    c.save();
    c.translate(992, y);
    c.beginPath();
    c.arc(0, 0, 8.7, 0, Math.PI * 2);
    c.clip();
    c.drawImage(art("wheel"), 94, 97, 84, 84, -9, -9, 18, 18);
    c.restore();
  }
  if (p > 0 && p < 1) flare(c, 992, 431 + 80 * p, 16, Math.sin(p * Math.PI));
  // Set back the capstone and base behind the brass, leaving room for
  // the horn above the plate and the beard below it.
  shade(c, pivotX - 4, 461, 81, 19);
  c.save();
  c.translate(pivotX, 0);
  c.save();
  c.translate(-26, 348);
  c.scale(82 / 420, 82 / 420);
  c.clip(
    new Path2D(
      "M0 0 H420 V365 L376 368 L369 434 Q278 518 149 506 L33 501 L8 450 Z",
    ),
  );
  c.drawImage(art("opening/ledge"), 0, 0);
  c.restore();
  c.save();
  c.translate(-40, 433);
  c.scale(0.218, 0.218);
  // Follow the lower lip of the cut stone rather than leaving a straight crop.
  c.clip(new Path2D("M0 0 H420 V104 L236 134 L0 132 Z"));
  c.drawImage(art("opening/ledge"), 0, 0);
  c.restore();
  c.restore();
}

function drawLever(c: Canvas, art: Art, lever: number) {
  c.save();
  c.translate(pivotX, pivotY);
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
  c.rotate(stroke * (lever - 1));
  c.translate(-91, -152);
  // Some interior pixels of the source ball have 251/255 alpha.
  // Back the enamel with solid red before painting its original highlights.
  c.fillStyle = "#982617";
  c.beginPath();
  c.arc(137, 41, 39, 0, 2 * Math.PI);
  c.fill();
  c.save();
  c.clip(
    new Path2D(
      "M88 0 H180 V90 L139 94 L105 153 Q92 158 77 152 L102 84 L88 70 Z",
    ),
  );
  c.drawImage(plate, 0, 0);
  c.restore();
  const scale = knobScale(c);
  if (scale > 1) {
    c.translate(137, 41);
    c.scale(scale, scale);
    c.beginPath();
    c.arc(0, 0, 41, 0, 2 * Math.PI);
    c.fill();
    c.clip();
    c.drawImage(plate, -137, -41);
  }
  c.restore();
}

// The charge starts off the left of even the widest shot. Ease the
// shoulder to rest over the last two hoof plants.
function approach(t: number) {
  const brake = progress(t, 5.15, 5.43);
  return 751 + 475 * (Math.min(t, 5.43) - 5.29 - 0.14 * brake ** 2);
}

// In portrait the road to the left is outside the picture. Project the
// same gallop down the road below the cottage, meeting the original
// shoulder and ground line at the end of the brake.
export function portraitApproach(t: number) {
  const distance = 1 - ease(t, 4.24, 5.43);
  return {
    x: 751 - 127 * distance,
    y: 470 - 136 * distance,
    scale: 1 - 0.64 * distance,
    alpha: ease(t, 4.24, 4.39),
  };
}

// The far hooves follow the near pair by just under a frame. The
// shoulder keeps moving after each contact, but the hoof stays on its stone.
function step(t: number, front: boolean, near: boolean) {
  const strideTime = t - (near ? 0 : 0.029);
  const first = front ? 4.7 : 4.91;
  const last = front ? 5.15 : 5.34;
  const reach = front ? (near ? 49 : 100) : near ? -68 : -20;
  const rest = front ? (near ? 736 : 794) : near ? 644 : 688;
  const y = near ? 470 : 452;
  if (strideTime < last) {
    const cycle = Math.min(0, Math.floor((strideTime - first) / 0.445));
    const plant = first + cycle * 0.445;
    const land = cycle === 0 ? last : plant + 0.445;
    const toe = approach(plant) + reach;
    const next = cycle === 0 ? rest : approach(land) + reach;
    const u = progress(strideTime, plant + 0.092, land);
    return {
      x: toe + (next - toe) * ease(u, 0, 1),
      y,
      lift: Math.sin(Math.PI * u) * (near ? 0.9 : 1.14),
    };
  }
  let x = rest,
    lift = 0;
  const move = (from: number, to: number, mark: number, height: number) => {
    x += (mark - x) * ease(t, from, to);
    lift += height * arc(t, from, to);
  };
  // Step back in two diagonal pairs. The near forehoof moves first,
  // leaving time for the beard to lift clear of the far forehoof.
  const transfer = 6.68;
  if (front && near) {
    move(5.35, 5.55, 773, 0.9);
    move(5.55, 5.86, 740, 0);
    move(5.98, clack, 798, 1.24);
    move(latch, transfer, 765, 1.05);
    move(8.13, 8.52, 797, 1.48);
    move(8.52, 8.83, 748, 0);
    move(13.68, 14.2, 774, 1.86);
  } else if (front) {
    move(5.95, 6.14, 852, 0.78);
    move(transfer, 6.91, 814, 1.05);
  } else if (near) {
    move(5.76, 5.95, 660, 0.68);
    move(transfer, 6.91, 649, 0.82);
  } else {
    move(5.7, 5.94, 704, 0.56);
    move(latch, transfer, 701, 0.72);
  }
  return { x, y, lift };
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
    0.54;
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
    "M470 383 Q480 380 488 366 Q505 342 524 369 Q536 389 521 400 Q501 404 491 408 Q467 407 470 383 Z",
    kx,
    ky,
    499,
    383,
    lower,
  );
}

function flare(c: Canvas, x: number, y: number, r: number, amount: number) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, "#fffbcb");
  g.addColorStop(0.45, "#ffbb4596");
  g.addColorStop(1, "#ffca3500");
  c.save();
  c.globalAlpha = amount;
  c.fillStyle = g;
  c.fillRect(x - r, y - r, 2 * r, 2 * r);
  c.restore();
}

function impactLight(c: Canvas, t: number, lever: number) {
  const p = progress(t, clack, clack + 0.26);
  if (t < clack || p >= 1) return;
  const ball = knob(lever);
  c.save();
  c.translate(ball.x - 40 * metal * knobScale(c), ball.y - 21 - 12 * p);
  flare(c, 0, 0, 10, 1 - p);
  c.globalAlpha = 1 - p * p;
  for (let i = 0; i < 7; i++) {
    const length = 12 + 5 * (i % 3);
    const tip = 3 + length * (1.0 + p);
    const inner = p * tip;
    c.save();
    c.rotate(Math.PI + (i - 3) * 0.43);
    c.fillStyle = "#fff9bd";
    c.strokeStyle = "#de751a";
    c.lineWidth = 0.8;
    c.beginPath();
    c.moveTo(0, inner);
    c.lineTo(2.6, inner + (tip - inner) * 0.26);
    c.lineTo(0, tip);
    c.lineTo(-2.6, inner + (tip - inner) * 0.26);
    c.closePath();
    c.stroke();
    c.fill();
    c.restore();
  }
  c.restore();
}

// A short puff for the scrape and lighter breath from the nostrils.
// Particle ages come from the scene clock, including after replay.
function puff(c: Canvas, t: number, x: number, y: number, breath = false) {
  if (t < 0 || t > 0.52) return;
  c.save();
  c.translate(x, y);
  for (let i = 0; i < 12; i++) {
    const p = progress(t, i * 0.013, 0.32 + i * 0.017);
    if (p <= 0 || p >= 1) continue;
    const r = ((i % 4) + 3) * (0.65 + 2.4 * p) * (breath ? 1.6 : 1.15);
    const dx = breath
      ? p * (48 + 7 * (i % 4))
      : -i * 1.6 - p * (20 + 8 * (i % 5));
    const dy =
      p * (breath ? 18 - 12 * ((i % 3) - 1) - 21 * p : -8 - 7 * (i % 4));
    const g = c.createRadialGradient(dx, dy, 0, dx, dy, r);
    g.addColorStop(0, breath ? "#fffef4" : "#ffe1a3");
    g.addColorStop(0.6, breath ? "#ffeec3ac" : "#efad5acd");
    g.addColorStop(1, "#ffe1a300");
    c.globalAlpha = Math.sin(Math.PI * p) * (1 - 0.7 * p);
    c.fillStyle = g;
    c.fillRect(dx - r, dy - r, r * 2, r * 2);
  }
  c.restore();
}

function drawRam(c: Canvas, art: Art, t: number, lever: number) {
  const dip = ease(t, 5.46, 5.93) - ease(t, latch, 6.89);
  const lunge = progress(t, 5.94, clack - 0.025) ** 1.72;
  const load = ease(t, 5.34, 5.89) * (1 - lunge);
  const recoil = ease(t, latch, 6.89);
  const drive = lunge - recoil;
  const toss = arc(t, 6.74, 7.45) + arc(t, 13.25, 14.04);
  const stamp = ease(t, 13.92, 14.24) - ease(t, 14.24, 14.54);
  const glare = ease(t, 13.78, 14.17) - ease(t, 14.64, 15.71);
  const push = ease(t, 5.95, clack) - recoil;
  const leap = arc(t, 5.95, 6.17);
  const catchWeight = arc(t, 6.13, 6.41);
  const strut = arc(t, 8.1, 8.81);
  const plant =
    Math.sin((Math.PI * (t - 4.73)) / 0.22) * (1 - ease(t, 5.3, 5.47));
  const breathe = Math.sin((t - 7) * 3.8) * ease(t, 6.9, 7.4);
  const sway = Math.sin((t - 7) * 2.8) * ease(t, 6.9, 7.5);
  const snort = arc(t, 7.48, 7.98);
  const lean = ease(t, 8.95, 10) - ease(t, 13.12, 13.85);
  // The outer horn (11,156 in drive.webp) stays on the enamel as the
  // handle starts up. The handle then outruns the ram's neck.
  const ball = knob(Math.min(lever, 0.32));
  const release = ease(t, clack + 0.11, latch) * (1 - recoil);
  const contactX = ball.x - 40 * metal * knobScale(c) - (225 - 11) * size;
  const contactY = ball.y - (156 - 141) * size;
  const rest = approach(t) + 8 * ease(t, 6.91, 7.35);
  const x =
    rest * (1 - drive) +
    (contactX - 62) * drive -
    40 * load +
    5 * sway -
    10 * strut +
    10 * lean -
    6 * toss +
    7 * glare;
  // Fold the shoulders over the planted forehooves. The neck takes
  // up the difference during recoil.
  const y =
    394 -
    9 * plant ** 2 +
    11 * load +
    6 * push -
    8 * toss +
    4 * breathe -
    13 * leap +
    16 * catchWeight ** 2 -
    6 * strut +
    5 * lean +
    9 * stamp;
  shade(c, x - 21, 459, 134, 24);
  leg(c, art, t, false, false, x - 47, y - 9);
  leg(c, art, t, true, false, x + 46, y - 8);
  const pitch =
    0.09 * push +
    0.08 * load -
    0.085 * toss +
    0.035 * breathe -
    0.11 * leap +
    0.17 * catchWeight ** 2 -
    0.08 * strut +
    0.06 * lean +
    0.09 * stamp;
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
  // Swing the white plume around its buried root behind the hip.
  c.save();
  c.translate(x, y);
  c.rotate(pitch);
  piece(
    c,
    art("opening/gallop"),
    "M407 214 Q419 255 474 285 L493 288 H554 V177 H415 Z",
    -194 * size,
    -66 * size,
    449,
    235,
    -0.13 * Math.sin(t * 5.7) - 0.23 * load + 0.19 * push,
  );
  c.restore();
  piece(
    c,
    art("opening/gallop"),
    "M60 174 H265 L352 190 H413 L415 214 Q462 237 480 287 L478 293 Q466 306 480 323 L477 335 Q434 347 409 325 Q388 325 375 311 Q332 349 282 346 Q292 314 256 300 Q222 299 208 340 Q166 342 131 314 L111 294 L82 281 Z",
    x,
    y,
    250,
    301,
    pitch,
  );
  // The forward knee passes in front of the chest at full compression.
  // Its upper end stays behind the blue shoulder plate.
  leg(c, art, t, true, true, x, y);
  const watch =
    0.24 * ease(t, 7.95, 8.95) -
    0.64 * ease(t, 9, 10.15) +
    0.46 * ease(t, 13.1, 14) -
    0.23 * ease(t, 14.58, 15.68) -
    0.46 * glare;
  const headAngle =
    -(0.84 + 0.31 * toss + 0.095 * sway + watch - 0.29 * snort + 0.04 * plant) *
    (1 - dip);
  // The shoulder travels independently of the last few units of neck
  // extension. The leading brass tip overlaps the rim of the enamel.
  const hx = x + 43 + 10 * dip + 12 * drive - 5 * release;
  const hy =
    (y - 67 + 23 * dip - 8 * toss + 11 * snort + 7 * lean) * (1 - drive) +
    contactY * drive -
    5 * release;
  piece(
    c,
    art("opening/drive"),
    "M0 0 H473 V126 L427 130 L445 143 Q399 140 379 174 L346 194 Q327 245 274 254 Q278 292 276 320 L256 311 L233 364 Q221 363 207 349 L209 355 L185 340 L182 347 Q149 329 151 316 Q124 322 107 307 L0 323 Z",
    hx,
    hy,
    225,
    141,
    headAngle,
  );
  // A narrowing visor as the head tips down and up.
  const narrow =
    arc(t, 5.43, 5.65) +
    arc(t, 6.13, 6.29) +
    arc(t, 8.06, 8.23) +
    arc(t, 13.81, 13.96) +
    arc(t, 15.37, 15.52);
  c.save();
  c.translate(hx, hy);
  c.rotate(headAngle);
  c.scale(-size, size);
  c.translate(-225, -141);
  c.clip(
    new Path2D("M130 265 Q140 245 161 227 Q180 247 153 265 Q135 274 130 265Z"),
  );
  const rim = c.createLinearGradient(132, 263, 165, 230);
  rim.addColorStop(0, "#101417");
  rim.addColorStop(0.8, "#36464a");
  rim.addColorStop(1, "#131617");
  c.fillStyle = rim;
  c.beginPath();
  c.moveTo(111, 260);
  c.lineTo(158, 209);
  c.lineTo(163 + 24 * narrow, 215 + 18 * narrow);
  c.lineTo(115 + 23 * narrow, 264 + 17 * narrow);
  c.closePath();
  c.fill();
  if (glare > 0) {
    c.globalCompositeOperation = "screen";
    const glint = c.createRadialGradient(148, 252, 1, 148, 252, 20);
    glint.addColorStop(0, "#ecffff");
    glint.addColorStop(0.45, "#23ffffc0");
    glint.addColorStop(1, "#09bdff00");
    c.fillStyle = glint;
    c.globalAlpha = glare;
    c.fillRect(128, 232, 40, 40);
  }
  c.restore();
  // Keep the near pauldron on top of the mane, using its own gold
  // piping as the cut line. The shoulder follows the weight shift.
  piece(
    c,
    art("opening/gallop"),
    "M199 295 Q204 265 222 249 Q252 198 295 201 Q332 216 333 256 L337 273 Q329 299 309 313 Q266 275 216 308 L205 301 Z",
    x,
    y,
    250,
    301,
    pitch,
  );
  puff(c, t - 5.54, 764, 472);
  puff(c, t - 6.05, 660, 468);
  puff(c, t - clack, 797, 467);
  puff(c, t - 8.52, 782, 471);
  puff(c, t - 14.2, 787, 471);
  const muzzleX = 116 * size,
    muzzleY = 150 * size;
  const noseX =
    hx + muzzleX * Math.cos(headAngle) - muzzleY * Math.sin(headAngle);
  const noseY =
    hy + muzzleX * Math.sin(headAngle) + muzzleY * Math.cos(headAngle);
  puff(c, t - clack, noseX, noseY, true);
  puff(c, t - 7.64, noseX, noseY, true);
  puff(c, (t - 13.9) * 0.7, noseX, noseY, true);
}

export function drawBrack(c: Canvas, art: Art, t: number, lever: number) {
  // Rattle the post, never the camera or the planted hooves. Paint
  // the enamel first so the tip of the outer horn stays in front of it.
  const ring = progress(t, clack + 0.13, latch);
  const kick = 3.1 * Math.sin(ring * Math.PI * 3) * (1 - ring);
  c.save();
  c.translate(kick, Math.abs(kick) * 0.45);
  linkage(c, art, t);
  drawLever(c, art, lever);
  c.restore();
  if (c.canvas.width < c.canvas.height && t < 5.43) {
    const entry = portraitApproach(t);
    if (entry.alpha > 0) {
      c.save();
      c.translate(entry.x, entry.y);
      c.scale(entry.scale, entry.scale);
      c.translate(-approach(t), -470);
      c.globalAlpha = entry.alpha;
      drawRam(c, art, t, lever);
      c.restore();
    }
  } else if (t >= 3.45) drawRam(c, art, t, lever);
  impactLight(c, t, lever);
}

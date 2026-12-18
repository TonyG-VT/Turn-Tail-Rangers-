// Nell's page is always 800 by 600. Painting, taps and tracing all use the
// same smooth path, in page coordinates, even on a rotated tablet.
type Point = { x: number; y: number };
type Ink = CanvasRenderingContext2D;
type Art = (name: string) => HTMLImageElement;
import labels from "./longwayScreen.json" with { type: "json" };
export const mapMarks: Point[] = [
  [205, 462],
  [119, 457],
  [79, 382],
  [126, 295],
  [104, 215],
  [134, 137],
  [227, 107],
  [315, 73],
  [402, 91],
  [492, 118],
  [512, 201],
  [439, 243],
  [358, 251],
  [282, 232],
].map(([x, y]) => ({ x, y }));

const last = mapMarks.length - 1;
const clamp = (x: number) => Math.max(0, Math.min(x, 1));
export function mapPoint(progress: number): Point {
  const n = clamp(progress) * last;
  const i = Math.min(last - 1, Math.floor(n));
  const u = n - i;
  const component = (key: keyof Point) => {
    const a = mapMarks[Math.max(0, i - 1)][key],
      b = mapMarks[i][key],
      c = mapMarks[i + 1][key],
      d = mapMarks[Math.min(last, i + 2)][key];
    return b + 0.5 * u * (c - a + u * (2 * a - 5 * b + 4 * c - d + u * (3 * (b - c) + d - a)));
  };
  return { x: component("x"), y: component("y") };
}

const divisions = 24;
const end = last * divisions;
const path = Array.from({ length: end + 1 }, (_, i) => mapPoint(i / end));
const nextMark = (progress: number) => Math.floor(progress * last + 1e-6) + 1;

export function traceMap(progress: number, x: number, y: number, tap: boolean) {
  if (progress >= 1) return 1;
  const distance = (p: Point) => Math.hypot(p.x - x, p.y - y);
  const next = nextMark(progress);
  if (tap && next <= last && distance(mapMarks[next]) <= 39) return next / last;
  // Look just ahead of the pen. A stray finger can't erase work or
  // jump to the Hall across the middle of the hill.
  const start = Math.round(progress * end);
  let best = distance(path[start]),
    point = start;
  for (let i = start + 1; i <= Math.min(end, start + divisions); i++) {
    const d = distance(path[i]);
    if (d < best) {
      best = d;
      point = i;
    }
  }
  if (best > 32 || point <= start) return progress;
  if (point > end - 9 && distance(path[end]) <= 32) return 1;
  return point / end;
}

function stroke(c: Ink, p: Path2D, ink: string, width: number) {
  c.strokeStyle = ink;
  c.lineWidth = width;
  c.stroke(p);
}

function shape(c: Ink, d: string, paint: string | CanvasGradient, edge?: string, width = 2) {
  const p = new Path2D(d);
  c.fillStyle = paint;
  c.fill(p);
  if (edge) stroke(c, p, edge, width);
}

function oval(c: Ink, x: number, y: number, w: number, h: number, color: string) {
  c.beginPath();
  c.ellipse(x, y, w, h, 0, 0, 2 * Math.PI);
  c.fillStyle = color;
  c.fill();
}

function line(progress: number) {
  const p = new Path2D();
  for (let i = 0; i <= progress * end; i++) p.lineTo(path[i].x, path[i].y);
  const tip = mapPoint(progress);
  p.lineTo(tip.x, tip.y);
  return p;
}

function label(c: Ink, word: string, x: number, y: number, size = 23) {
  c.save();
  c.translate(x, y);
  c.font = size + "px Ranger, sans-serif";
  c.textAlign = "center";
  c.textBaseline = "middle";
  const w = Math.ceil(c.measureText(word).width / 2) + 12,
    h = size * 0.69;
  for (const side of [-1, 1]) {
    c.save();
    c.scale(side, 1);
    c.translate(w, 0);
    shape(c, "M-8 -9 L16 -9 L11 3 L17 15 L-8 16Z", "#eb9d42", "#753c1d");
    c.restore();
  }
  shape(
    c,
    `M${-w} ${-h + 2} Q0 ${-h - 5} ${w} ${-h + 2} v${h * 2} Q0 ${h - 5} ${-w} ${h + 2}Z`,
    "#fff1bd",
    "#803f1a",
    2.3,
  );
  c.fillStyle = "#452617";
  c.fillText(word, 0, 0);
  c.restore();
}

// Clip the game's paintings to the silhouettes of the real landmarks,
// so Nell's sketch has the bakery sign, Hall clock and mill wheel.
function landmark(
  c: Ink,
  img: HTMLImageElement,
  x: number,
  y: number,
  width: number,
  sx: number,
  sy: number,
  sw: number,
  sh: number,
  silhouette: string,
) {
  c.save();
  c.translate(x, y);
  c.scale(width / sw, width / sw);
  const p = new Path2D(silhouette);
  stroke(c, p, "#66361b", (5 * sw) / width);
  c.clip(p);
  c.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
  c.restore();
}

function pine(c: Ink, x: number, y: number, size: number) {
  c.save();
  c.translate(x, y);
  c.scale(size, size);
  oval(c, 3, -1, 18, 5, "#5c642147");
  shape(c, "M-2 0 L-3 -15 H3 L2 0 Z", "#92572e", "#58381c");
  shape(
    c,
    "M0 -47 L-11 -29 L-6 -30 L-15 -16 L-9 -17 L-18 -6 Q0 0 18 -6 L9 -18 L15 -16 L6 -30 L11 -29Z",
    "#31755b",
    "#355937",
  );
  shape(
    c,
    "M0 -46 L-10 -30 L-4 -33 L-13 -18 L-6 -21 L-16 -7 L-2 -11 L1 -21 L-3 -21 L3 -34 Z",
    "#8ab943",
  );
  shape(c, "M-1 -43 L-8 -32 L-2 -34 L-10 -21 L-4 -26 L1 -36 Z", "#dbd958");
  c.restore();
}

function landscape(c: Ink, art: Art) {
  // A fixed wash and dry-brush grain, painted once, never new noise each frame.
  let seed = 61;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const field = c.createRadialGradient(361, 299, 73, 395, 302, 416);
  field.addColorStop(0, "#aacd56");
  field.addColorStop(0.8, "#f4d98b");
  field.addColorStop(1, "#e5ac61");
  c.fillStyle = field;
  c.fillRect(0, 0, 800, 600);
  for (let i = 0; i < 150; i++) {
    const x = rand() * 800,
      y = rand() * 600,
      r = 35 + rand() * 85;
    const wash = c.createRadialGradient(x, y, 0, x, y, r);
    wash.addColorStop(0, ["#789a35a6", "#bbcf4fad", "#ffeaa292", "#82b861aa"][i % 4]);
    wash.addColorStop(1, "#9cbf5500");
    c.fillStyle = wash;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  for (let i = 0; i < 230; i++) {
    c.save();
    c.translate(rand() * 800, rand() * 600);
    const s = 0.4 + rand();
    c.scale(s, s);
    shape(c, "M-5 -5 L-2 1 M2 0 L5 -6 M1 -4 L0 -8", "transparent", "#70803580", 1.5);
    if (i % 3 === 0) oval(c, -5, -6, 2.5, 2.5, i % 2 ? "#fffce3" : "#e77749");
    c.restore();
  }
  const river = new Path2D(
    "M562 -40 C521 116 667 114 618 260 C582 400 679 398 603 512 Q572 554 594 640",
  );
  stroke(c, river, "#828542", 109);
  stroke(c, river, "#fff0bc", 103);
  stroke(c, river, "#237e83", 90);
  stroke(c, river, "#4ec3bf", 78);
  stroke(c, river, "#369bab", 58);
  c.save();
  c.setLineDash([17, 5, 6, 30]);
  stroke(c, river, "#248296", 42);
  stroke(c, river, "#a0ede6", 3);
  c.restore();
  for (let offset of [-21, 14, 37]) {
    c.save();
    c.translate(offset, 0);
    c.setLineDash([20, 28, 6, 32]);
    stroke(c, river, "#d0fff4bd", 3);
    c.restore();
  }
  // The hill wraps around the street. Its cutaway opens on the right.
  const hill = c.createLinearGradient(0, 127, 0, 337);
  hill.addColorStop(0, "#fff090");
  hill.addColorStop(0.4, "#a1c84a");
  hill.addColorStop(1, "#5d9038");
  shape(
    c,
    "M154 291 C176 201 195 142 301 144 Q418 130 468 228 Q465 305 412 334 Q259 382 154 291Z",
    hill,
    "#7f8c37",
    3,
  );
  shape(
    c,
    "M207 222 Q282 204 373 216 L411 234 L403 293 L357 320 L284 302 L253 313 L177 283Z",
    "#9d7842",
    "#6a5630",
    3,
  );
  shape(
    c,
    "M210 230 L251 230 L232 278 L246 300 L182 278 Z M264 219 L333 218 L305 283 L312 305 L259 292Z M360 222 L404 235 L399 288 L323 312 L348 284Z",
    "#cfab63",
  );
  shape(
    c,
    "M222 237 L204 269 L229 282 M273 246 L270 279 L289 289 M395 266 L367 296 L380 268",
    "#f4cf82",
  );
  shape(c, "M192 223 Q262 207 384 213 L383 234 Q322 226 251 241 L197 238Z", "#a6bb3c", "#746228", 2);
  shape(c, "M381 266 L383 233 Q405 194 428 234 L426 255Z", "#594026", "#edcd94", 8);
  const rail = new Path2D("M435 452 Q362 374 296 374 L213 374 C160 374 166 311 150 299");
  c.save();
  c.setLineDash([6, 7]);
  stroke(c, rail, "#834c27", 26);
  c.restore();
  stroke(c, rail, "#423420", 17);
  stroke(c, rail, "#d2c2a0", 13);
  stroke(c, rail, "#714422", 8);
  c.save();
  c.translate(286, 297);
  c.scale(-1, 1);
  c.drawImage(art("ending/train"), 0, 0, 126, 85);
  c.restore();
  for (const [x, y, n] of [
    [77, 119, 6],
    [63, 255, 4],
    [179, 184, 6],
    [435, 179, 4],
    [705, 172, 7],
    [712, 457, 13],
    [660, 531, 7],
    [86, 512, 8],
    [224, 306, 8],
    [493, 538, 5],
    [158, 358, 3],
  ]) {
    for (let i = 0; i < n; i++) pine(c, x + rand() * 65 - 30, y + 7 * i, 0.57 + rand() * 0.57);
  }
  // Both blocked approaches, the lever and the lifted bridge, on the
  // same bank as the tracks. Mom waits on the grassy bank beyond them.
  const oldRoad = new Path2D("M360 232 L440 319 L548 343 M448 436 L520 366");
  stroke(c, oldRoad, "#b68a53", 14);
  stroke(c, oldRoad, "#f6da92", 10);
  const boards = art("ending/boards");
  for (const [x, y, angle, len] of [
    [437, 322, -1.81, 64],
    [495, 393, -1.29, 42],
    [565, 349, -1.48, 87],
  ]) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.drawImage(boards, -2, -10, len, 20);
    c.restore();
    oval(c, x, y, 7, 7, "#59391e");
    oval(c, x, y, 4, 4, "#ffcf60");
  }
  shape(c, "M516 349 H543 V341 H516Z", "#80562e", "#482716");
  shape(c, "M530 342 L512 304", "transparent", "#522d22", 10);
  shape(c, "M530 342 L512 304", "transparent", "#ef6644", 5);
  oval(c, 512, 304, 14, 14, "#772119");
  oval(c, 512, 303, 11, 11, "#f32e25");
  oval(c, 508, 298, 5, 3, "#ffb88a");
  oval(c, 706, 341, 49, 10, "#7f67265c");
  c.drawImage(art("opening/watch"), 676, 258, 67, 84);
  const cliff = art("ending/cliff");
  landmark(
    c,
    cliff,
    170,
    143,
    218,
    957,
    0,
    540,
    285,
    "M34 245 L70 211 L63 196 L113 152 L116 123 L123 105 L136 124 L136 145 L151 134 L192 134 L210 110 L225 110 L247 80 L279 110 L320 109 L314 67 L346 14 L378 67 L370 110 L422 110 L439 129 L482 129 L491 110 L498 141 L523 171 L518 221 L475 251 L127 256Z",
  );
  landmark(
    c,
    cliff,
    393,
    366,
    106,
    0,
    145,
    280,
    440,
    "M0 62 L13 65 L14 44 L34 19 L61 55 L52 74 L124 74 L175 175 L158 179 L158 207 L208 234 L178 238 L209 259 L235 337 L266 372 L219 411 L103 397 L93 374 L0 381Z",
  );
  landmark(
    c,
    art("village"),
    230,
    363,
    131,
    130,
    65,
    440,
    430,
    "M36 356 L36 288 L18 274 L50 229 L51 191 Q2 194 26 161 L23 149 L95 96 L95 54 L87 46 L86 32 L151 24 L153 48 L145 60 L145 79 Q216 -2 373 127 L367 145 L341 155 L412 149 L420 175 L404 187 Q460 231 393 254 L410 369 L380 388 L126 409Z",
  );
  const road = line(1);
  stroke(c, road, "#755333", 33);
  stroke(c, road, "#fcdf93", 29);
  stroke(c, road, "#efb661", 22);
  stroke(c, road, "#ffe7a4", 16);
  c.save();
  c.setLineDash([6, 9]);
  stroke(c, road, "#a95024", 4);
  c.restore();
  label(c, labels.hall, 277, 154);
  label(c, labels.mom, 710, 365);
  label(c, labels.bakery, 299, 499);
  label(c, labels.town, 286, 543, 30);
}

function compass(c: Ink) {
  c.save();
  c.translate(695, 117);
  c.rotate(0.12);
  oval(c, 0, 0, 37, 37, "#895128");
  oval(c, 0, 0, 34, 34, "#ffe6a9");
  oval(c, 0, 0, 28, 28, "#e4ac54");
  for (let i = 0; i < 8; i++) {
    const len = i % 2 === 0 ? 47 : 32;
    shape(c, `M-9 -7 L0 -${len} L9 -7 L0 0Z`, i % 2 ? "#bd773a" : "#196168", "#784023", 1.6);
    shape(c, `M0 -${len - 3} L8 -8 L0 -1Z`, "#fff1b5");
    c.rotate(Math.PI / 4);
  }
  oval(c, 0, 0, 7, 7, "#895128");
  oval(c, 0, 0, 5, 5, "#fff7b6");
  c.restore();
}

function page(art: Art) {
  const sheet = document.createElement("canvas");
  sheet.width = 1600;
  sheet.height = 1200;
  const c = sheet.getContext("2d")!;
  c.scale(2, 2);
  c.lineCap = c.lineJoin = "round";
  c.imageSmoothingQuality = "high";
  const edge =
    "M23 12 L186 18 L207 10 L410 17 L575 11 L597 16 L769 9 Q792 10 785 46 L781 150 L789 180 L783 333 L789 466 L780 496 L788 575 Q784 597 748 584 L603 580 L580 589 L401 582 L224 588 L194 582 L39 590 Q7 594 13 558 L18 413 L11 390 L17 209 L10 187 L16 56 Q7 26 23 12 Z";
  const gold = c.createLinearGradient(0, 0, 0, 600);
  gold.addColorStop(0, "#efac59");
  gold.addColorStop(0.08, "#fff3b9");
  gold.addColorStop(0.86, "#ffe9a8");
  gold.addColorStop(1, "#df8a40");
  shape(c, edge, gold, "#562d18", 5);
  const margin = new Path2D(
    "M33 31 L209 27 L404 33 L587 28 L766 31 L771 189 L764 379 L769 566 L581 572 L402 566 L202 572 L33 567 L28 390 L34 194 Z",
  );
  c.save();
  c.clip(margin);
  landscape(c, art);
  compass(c);
  c.restore();
  c.save();
  c.clip(new Path2D(edge));
  for (const x of [201, 403, 591]) {
    const fold = c.createLinearGradient(x - 55, 0, x + 48, 0);
    fold.addColorStop(0, "#68311100");
    fold.addColorStop(0.5, "#68311123");
    fold.addColorStop(0.51, "#ffebb723");
    fold.addColorStop(1, "#ffebb700");
    c.fillStyle = fold;
    c.fillRect(x - 55, 0, 103, 600);
  }
  // A fine tooth of parchment softens both the painted and inked areas.
  const tile = document.createElement("canvas");
  tile.width = 131;
  tile.height = 127;
  const texture = tile.getContext("2d")!;
  const paper = texture.createImageData(tile.width, tile.height);
  let grain = 1201;
  for (let i = 0; i < paper.data.length; i += 4) {
    grain = (Math.imul(grain, 1664525) + 1013904223) >>> 0;
    const tone = grain >>> 31 ? 255 : 0;
    paper.data[i] = paper.data[i + 1] = paper.data[i + 2] = tone;
    paper.data[i + 3] = grain >>> 27;
  }
  texture.putImageData(paper, 0, 0);
  c.scale(0.5, 0.5);
  c.globalAlpha = 0.5;
  c.fillStyle = c.createPattern(tile, "repeat")!;
  c.fillRect(0, 0, sheet.width, sheet.height);
  c.restore();
  stroke(c, margin, "#b47833", 3);
  c.setLineDash([3, 6]);
  stroke(c, margin, "#f8d774", 1.8);
  return sheet;
}

function paw(c: Ink, p: Point) {
  c.save();
  c.translate(p.x, p.y);
  oval(c, 0, 2, 23, 23, "#773b20");
  oval(c, 0, -1, 21, 21, "#ffca44");
  oval(c, 0, -2, 18, 18, "#fff4c7");
  shape(c, "M-10 6 Q-10 3 -5 -1 Q0 -6 5 -1 Q12 4 9 8 C7 13 3 9 0 9 C-4 9 -9 12 -10 6Z", "#29574f");
  for (const s of [-1, 1]) {
    oval(c, s * 4, -10, 3.3, 4.4, "#29574f");
    oval(c, s * 11, -5, 3, 4, "#29574f");
  }
  c.restore();
}

// One static page. The only moving ink is Nell's example or the child's
// own unbroken line. The example never advances the child's progress.
let painted: HTMLCanvasElement | undefined;
export function drawMap(
  c: Ink,
  progress: number,
  time: number,
  phase: "road" | "trace" | "train" | "bakery",
  art: Art,
) {
  c.save();
  c.drawImage((painted ??= page(art)), 0, 0, 800, 600);
  c.lineCap = c.lineJoin = "round";
  const sample = time < 4400 ? 10 * clamp(time / 4400) : 10 + 3 * clamp((time - 4400) / 3100);
  const amount = phase === "road" ? sample / last : phase === "trace" ? progress : 1;
  if (amount > 0) {
    const route = line(amount);
    stroke(c, route, "#fff1a8", 17);
    stroke(c, route, "#154846", 13);
    stroke(c, route, "#279675", 7);
  }
  if (phase === "trace") {
    const next = nextMark(progress);
    for (let i = next; i <= last; i++) {
      const { x, y } = mapMarks[i];
      if (i === next) {
        const r = 24 + Math.sin(time / 260) * 3;
        oval(c, x, y, r, r, "#fff389c7");
        oval(c, x, y, 19, 19, "#ffbd34");
      }
      oval(c, x, y, 13, 13, "#74331f");
      oval(c, x, y, 10, 10, "#fffbdb");
      oval(c, x, y, 6, 6, i === next ? "#db4b19" : "#b26637");
    }
  }
  // Circle the departure landmark as Nell names it.
  if (phase === "bakery" || (phase === "train" && time > 2750)) {
    const shop = phase === "bakery";
    const x = shop ? 297 : 224,
      y = shop ? 410 : 346;
    c.beginPath();
    c.ellipse(x, y, shop ? 78 : 72, shop ? 50 : 43, -0.12, 0, Math.PI * 2);
    c.lineWidth = 8;
    c.strokeStyle = "#78451a";
    c.stroke();
    c.lineWidth = 5;
    c.strokeStyle = "#ffe76d";
    c.stroke();
  }
  paw(c, mapPoint(amount));
  c.restore();
}

// The train ends beside mark 1. Only the next bend belongs to this
// chapter. Keep the rest of the road, Mom and the raised lever in view.
export function eastMapProgress(elapsed: number, motion: boolean) {
  const t = motion ? clamp(elapsed / 1600) : 1;
  return (1 + t * t * (3 - 2 * t)) / last;
}

export function drawEastMap(c: Ink, elapsed: number, motion: boolean, art: Art) {
  const progress = eastMapProgress(elapsed, motion);
  drawMap(c, progress, progress * last * 440, "road", art);
  // Leave smaller prints behind the moving paw.
  for (let i = 0; i <= 4; i++) {
    const mark = (1 + i / 5) / last;
    if (mark + 0.17 / last > progress) continue;
    const p = mapPoint(mark);
    c.save();
    c.translate(p.x + (i % 2 ? 5 : -5), p.y);
    c.scale(0.37, 0.37);
    paw(c, { x: 0, y: 0 });
    c.restore();
  }
}

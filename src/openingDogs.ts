import {
  catches,
  chestOffset,
  slip,
  deckPosition,
  ease,
  impact,
  levelAt,
  miss,
  boardPoint,
  skidEnd,
  yelp,
  hopStart,
  hopEnd,
  hopLength,
  tilt,
  fallPose,
  progress,
  radians,
  release,
  stride,
  footfall,
  period,
  runEnd,
  type OpeningFrame,
} from "./opening";

type Ctx = CanvasRenderingContext2D;
type Art = (name: string) => HTMLImageElement | HTMLCanvasElement;
type Point = {
  x: number;
  y: number;
  roll?: number;
  bend?: number;
  round?: boolean;
};
type Rect = [number, number, number, number];
const sin = Math.sin;

function arc(t: number, a: number, b: number) {
  return sin(Math.PI * progress(t, a, b));
}
function hold(t: number, a: number, b: number, c: number, d: number) {
  return ease(t, a, b) - ease(t, c, d);
}
function blink(t: number, ...times: number[]) {
  return times.reduce(
    (v, at) => v + hold(t, at - 0.072, at, at + 0.028, at + 0.147),
    0,
  );
}
function oval(
  c: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string | CanvasGradient,
) {
  c.beginPath();
  c.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
  c.fillStyle = fill;
  c.fill();
}
// Atlas rectangles use the original pixel coordinates. All joint positions
// below are measured in the animal's own frame, relative to the floor.
const body: Rect = [6, 453, 517, 348],
  tail: Rect = [526, 430, 293, 373],
  scarf: Rect = [833, 480, 412, 306],
  thigh: Rect = [33, 834, 356, 382],
  paw: Rect = [894, 910, 294, 238],
  arm: Rect = [424, 815, 404, 402];
function part(
  c: Ctx,
  im: HTMLImageElement | HTMLCanvasElement,
  [sx, sy, sw, sh]: Rect,
  x: number,
  y: number,
  w: number,
  angle = 0,
  ax = 0.5,
  ay = 0.5,
) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  const h = (w * sh) / sw;
  c.drawImage(im, sx, sy, sw, sh, -ax * w, -ay * h, w, h);
  c.restore();
}

function leg(
  c: Ctx,
  im: HTMLImageElement | HTMLCanvasElement,
  root: Point,
  toe: Point,
  front: boolean,
  near: boolean,
) {
  // Keep the painted toe level on its stone or board. Rotate the painted
  // leg about the shoulder, fitting the wrist to the toe's moving socket.
  const { roll = 0, bend = 0 } = toe;
  // In the bound, bend the elbow and hock back and carry the wrist
  // seam with the lower section of fur. Outside it retain the slide pose.
  const elbow = (front ? -68 : -56) * bend;
  const shift = 0.104 * elbow * (45 / 134);
  const scale = near ? 1 : 0.92;
  const ax = toe.x - 4 * Math.cos(roll) + 7 * Math.sin(roll);
  const ay = toe.y - 8 * Math.cos(roll) - 4 * Math.sin(roll);
  const dx = ax - root.x,
    dy = ay - root.y;
  const reach = Math.hypot(dx, dy);
  const a = Math.atan2(-dx, dy);
  // Connect the two painted ink contours even when the foot points
  // away from the limb. The join lives behind the wrist tufts.
  const socket = (x: number, y: number) => ({
    x: root.x + (dx * y) / 222 + x * scale * Math.cos(a),
    y: root.y + (dy * y) / 222 + x * scale * Math.sin(a),
  });
  const toePoint = (x: number, y: number) => ({
    x: toe.x + scale * (x * Math.cos(roll) - y * Math.sin(roll)),
    y: toe.y + scale * (x * Math.sin(roll) + y * Math.cos(roll)),
  });
  const outer = socket(5.25 + shift, 177),
    inner = socket(-6.9 + shift, 177);
  const knuckle = toePoint(2.6, -9.35),
    heel = toePoint(-9.45, -7.65);
  const left = socket(-6.6, 222),
    right = socket(5.1, 222);
  c.save();
  const wrist = new Path2D();
  wrist.moveTo(outer.x, outer.y);
  wrist.quadraticCurveTo(right.x, right.y, knuckle.x, knuckle.y);
  wrist.lineTo(heel.x, heel.y);
  wrist.quadraticCurveTo(left.x, left.y, inner.x, inner.y);
  const shade = c.createLinearGradient(inner.x, inner.y, outer.x, outer.y);
  shade.addColorStop(0, "#c79679");
  shade.addColorStop(0.45, "#f3d4bd");
  shade.addColorStop(1, "#fae2cd");
  c.fillStyle = shade;
  c.fill(wrist);
  c.strokeStyle = "#482318";
  c.lineWidth = 0.79 * scale;
  c.stroke(wrist);
  c.restore();
  c.save();
  c.translate(root.x, root.y);
  c.rotate(a);
  c.scale(0.104 * scale, Math.max(7, reach) / 222);
  // The cuff runs along (523,924)–(630,1119) in the painting.
  // Keep the cream tufts at the wrist and clip before the painted toes.
  c.clip(
    new Path2D(
      "M-164 -86 H164 V184 L55 184 L43 198 L41 191 L30 207 L17 198 L10 211 L-3 204 L-14 214 L-18 201 L-29 211 L-34 204 L-41 209 L-58 185 L-164 184 Z",
    ),
  );
  // Flex the painted limb around the elbow, preserving the fur at the
  // joint. Both halves meet at y=88 and the wrist stays at its socket.
  if (front && near && toe.round) {
    // Round the leading shoulder into the cuff just under the scarf.
    c.clip(
      new Path2D(
        "M-133 90 Q-134 12 -54 -41 Q27 -90 75 -43 Q118 -20 164 85 V222 H-122Z",
      ),
    );
  }
  const sleeve = () => {
    c.rotate(0.502);
    part(c, im, arm, 0, 0, 404, 0, 99 / 404, 109 / 402);
  };
  if (bend !== 0) {
    c.save();
    c.clip(new Path2D("M-164 -86 H164 V89 H-164Z"));
    c.transform(1, 0, elbow / 88, 1, 0, 0);
    sleeve();
    c.restore();
    c.clip(new Path2D("M-164 87 H164 V222 H-164Z"));
    c.transform(1, 0, -elbow / 134, 1, (222 * elbow) / 134, 0);
  }
  sleeve();
  c.restore();
  c.save();
  c.translate(toe.x, toe.y);
  c.rotate(roll);
  c.clip(
    new Path2D(
      "M-16 -8 Q-12 -9 -8 -10 L-6 -11 L-6 -10 L-3 -11 L-2 -10 L0 -10 L2 -10 H16 V4 H-16Z",
    ),
  );
  part(c, im, paw, 0, 0, (front ? 22 : 21) * scale, 0, 0.51, 0.95);
  c.restore();
  if (!front)
    part(
      c,
      im,
      thigh,
      root.x,
      root.y + Math.min(3, -root.y - 17) - 3 * (toe.bend ?? 0),
      30 * scale,
      a * 0.37,
      0.49,
      0.43,
    );
}

// Eyelids move over a fixed outline. The irises use the original pigment,
// with a corneal reflection and a smaller highlight on the shaded side.
function eye(
  c: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  gx: number,
  gy: number,
  lid: number,
  flip = false,
) {
  c.save();
  c.translate(x, y);
  c.rotate(flip ? -0.16 : 0.15);
  const fill = c.createLinearGradient(0, -h, 0, h);
  fill.addColorStop(0, "#b35c26");
  fill.addColorStop(0.6, "#d98440");
  fill.addColorStop(1, "#efab63");
  if (lid > 0) oval(c, 0, 0, w + 2, h + 2, fill);
  const top = -h + lid * 1.46 * h,
    bottom = h - lid * 0.54 * h;
  const eyePath = new Path2D();
  eyePath.moveTo(-w, 0);
  eyePath.bezierCurveTo(-w * 0.9, top * 1.42, w * 0.78, top * 1.42, w, 0);
  eyePath.bezierCurveTo(
    w * 0.95,
    bottom * 1.35,
    -w * 0.93,
    bottom * 1.35,
    -w,
    0,
  );
  c.fillStyle = "#fff7e9";
  c.fill(eyePath);
  c.lineWidth = 4;
  c.strokeStyle = "#411a12";
  c.stroke(eyePath);
  c.clip(eyePath);
  const r = Math.min(w, h) * 0.75;
  const iris = c.createLinearGradient(0, -r, 0, r);
  iris.addColorStop(0, "#1d0c09");
  iris.addColorStop(0.55, "#6c2c12");
  iris.addColorStop(1, "#e38b36");
  c.translate(gx * w, gy * h);
  oval(c, 0, 0, r, r * 1.14, iris);
  c.lineWidth = 3;
  c.strokeStyle = "#3b160c";
  c.stroke();
  oval(c, 0, -r * 0.17, r * 0.64, r * 0.76, "#220f10");
  oval(c, -r * 0.3, -r * 0.48, r * 0.25, r * 0.25, "#fff");
  oval(c, r * 0.37, r * 0.33, r * 0.095, r * 0.095, "#ffecbc");
  c.restore();
}
function mouth(c: Ctx, x: number, y: number, open: number) {
  if (open < 0.01) return;
  c.save();
  c.translate(x, y);
  c.scale(1, open);
  const lips = new Path2D(
    "M-39 -7 Q-7 7 24 -20 Q35 -24 30 1 Q13 68 -21 59 Q-49 46 -45 -2Z",
  );
  c.fillStyle = "#591c1c";
  c.fill(lips);
  c.lineWidth = 6;
  c.strokeStyle = "#2e1411";
  c.stroke(lips);
  c.clip(lips);
  oval(c, -3, 49, 32, 19, "#ed8066");
  c.restore();
}

// Close the lids over the painted eyes themselves. Retain the original iris
// size and glints from the first frame of the turn to the last.
function lids(
  c: Ctx,
  pup: ReturnType<Art>,
  x: number,
  y: number,
  w: number,
  h: number,
  lid: number,
) {
  if (lid <= 0) return;
  c.save();
  c.translate(x, y);
  c.scale(w, h);
  // The upper lid sweeps over the iris. Continue the ear's brush marks
  // across both lids, with a few wisps extending into the surrounding coat.
  const edge = -1.3 + 1.6 * lid;
  c.clip(
    new Path2D(
      "M-1.1 0 Q-1.08 -.9 -.49 -1.08 L-.55 -1 L-.11 -1.19 L-.16 -1.1 Q.82 -1.32 1.05 -.35 L1.17 -.49 L1.08 .04 L1.18 -.06 Q1.04 .91 .5 .98 L.65 .81 Q.11 1.24 -.35 1.11 L-.18 1 Q-.97 .94 -1.1 .2 L-1.21 .28 Z",
    ),
  );
  const arc = new Path2D();
  arc.moveTo(-1.12, edge - 0.24);
  arc.quadraticCurveTo(-0.14, edge + 0.53, 1.09, edge - 0.15);
  const cover = new Path2D(arc);
  cover.lineTo(1.3, -1.35);
  cover.lineTo(-1.3, -1.35);
  cover.closePath();
  cover.rect(1.3, 1.24 - lid * 1.21, -2.6, 1.3);
  c.save();
  c.clip(cover);
  c.drawImage(pup, 92, 177, 72, 74, -1.3, -1.3, 2.6, 2.6);
  const fur = c.createLinearGradient(0, -1, 0, 1);
  fur.addColorStop(0, "#83341555");
  fur.addColorStop(0.49, "#ffaf5c42");
  fur.addColorStop(0.7, "#ad491d40");
  fur.addColorStop(1, "#ffbd7c88");
  c.fillStyle = fur;
  c.fillRect(-1.3, -1.3, 2.6, 2.6);
  c.restore();
  arc.quadraticCurveTo(-0.1, edge + 0.86, -1.12, edge - 0.24);
  c.fillStyle = "#42170e";
  c.fill(arc);
  c.restore();
}
// Keep the painted profile throughout the climb, slip and recovery. Swing
// the ear from its root a few frames behind the head, leaving the cheek,
// white blaze and cream brow tufts registered to the skull.
function shake(t: number) {
  const p = progress(t, 10.42, 10.99);
  return sin(Math.PI * p) * sin(4 * Math.PI * p);
}
function profile(c: Ctx, atlas: ReturnType<Art>, t: number) {
  c.save();
  c.translate(-224, -287);
  const draw = () => c.drawImage(atlas, 0, 0, 448, 368, 0, 0, 448, 368);
  let motion = 0;
  for (const at of catches) motion += arc(t, at - 0.03, at + 0.22);
  const sweep =
    0.26 * hold(t, 6.63, 6.97, 7.03, 7.32) +
    0.16 * motion +
    0.83 * hold(t, 9.73, 9.93, 9.96, 10.12) -
    0.12 * arc(t, 10.11, 10.29) -
    0.27 * shake(t - 0.06);
  if (Math.abs(sweep) < 0.002) draw();
  else {
    c.save();
    c.clip(
      new Path2D(
        "M0 0 H448 V368 H188 L188 321 L176 325 L180 316 L164 320 L167 311 Q132 295 112 253 L125 254 L104 223 L118 225 Q108 200 0 189Z",
      ),
    );
    draw();
    // Continue the coat beneath the swinging ear. Otherwise the fixed
    // crease in the profile shows as a second outline when the ear lifts.
    if (sweep > 0) {
      c.clip(
        new Path2D(
          "M158 151 L169 141 L169 149 L178 144 Q184 178 194 191 L190 182 Q231 212 225 264 L223 256 Q221 291 206 305 L211 291 L193 309 L197 302 L167 311 L155 284Z",
        ),
      );
      c.globalAlpha = 0.83 * ease(sweep, 0, 0.08);
      c.drawImage(atlas, 95, 141, 67, 169, 155, 141, 77, 170);
    }
    c.restore();
    c.save();
    c.translate(170, 113);
    c.rotate(sweep);
    c.translate(-170, -113);
    c.clip(
      new Path2D(
        "M0 97 Q54 110 80 81 L85 87 L120 73 L119 79 L174 70 C155 182 215 182 219 248 Q218 301 191 319 V368 H0Z",
      ),
    );
    draw();
    c.restore();
  }
  // Follow the ledge with the original painted eyes. Slide the irises and
  // glints together inside the stationary rims.
  const down = hold(t, 8.63, 9.08, 9.88, 10.32);
  const mom = hold(t, 7.18, 7.62, 8.62, 9.08);
  if (down + mom > 0) {
    for (const [shape, dx, dy] of [
      [
        "M236 194 C238 170 257 150 273 153 C289 153 300 190 289 204 C270 227 233 216 236 194Z",
        -14,
        20,
      ],
      ["M329 147 Q328 111 354 154 Q365 181 340 166 Q334 162 329 147Z", -1, 4],
    ] as const) {
      c.save();
      c.clip(new Path2D(shape));
      c.fillStyle = "#fff6ee";
      c.fillRect(225, 113, 143, 115);
      c.translate(dx * down - dx * mom * 0.7, dy * (down + 0.52 * mom));
      c.clip(new Path2D(shape));
      draw();
      c.restore();
    }
  }
  // Mom calls first. Keep the yelp on the held grip.
  const gasp = hold(t, 9.14, 9.28, yelp + 0.14, 9.67);
  if (gasp > 0) {
    c.save();
    const lips = new Path2D();
    lips.moveTo(340, 251);
    lips.quadraticCurveTo(374, 220, 383, 233);
    lips.bezierCurveTo(377, 221 + 38 * gasp, 352, 239 + 47 * gasp, 340, 251);
    const inside = c.createLinearGradient(350, 230, 368, 273);
    inside.addColorStop(0, "#311317");
    inside.addColorStop(1, "#8e3328");
    c.fillStyle = inside;
    c.fill(lips);
    c.strokeStyle = "#411a13";
    c.lineWidth = 4;
    c.stroke(lips);
    c.clip(lips);
    oval(c, 361, 269, 13, 10, "#df795d");
    c.restore();
  }

  c.restore();
}
// Interpolate landmarks between the three painted angles in opening-turn.
function turnLandmarks(index: number) {
  const mid = Math.min(index, 12) / 12;
  const end = Math.max(0, index - 12) / 12;
  return (a: number, b: number, d: number) => a + (b - a) * mid + (d - b) * end;
}
// Two warm cream ovals over the brown coat. The soft fringe lets the
// brush marks show through. Follow the same three angles as the turn
// sheet, retaining the narrow worried crease below each marking.
function browSpots(c: Ctx, index: number) {
  const spot = (x: number, y: number, angle: number, w: number, h: number) => {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.scale(w, h);
    const cream = c.createLinearGradient(0, -1, 0, 1);
    cream.addColorStop(0, "#ffecc2ec");
    cream.addColorStop(0.58, "#ffdfa9ed");
    cream.addColorStop(1, "#f0b976d4");
    c.fillStyle = cream;
    c.fill(
      new Path2D(
        "M-1 .1 Q-.98 -.93 -.18 -.98 L-.26 -1.07 L.08 -.97 C.56 -1 .91 -.54 .99 .01 L.93 -.06 L1 .24 Q.96 .82 .27 .96 L.37 .89 Q-.12 1.09 -.54 .91 L-.47 .88 Q-.83 .84 -1 .16 L-.91 .22Z",
      ),
    );
    c.restore();
  };
  if (index < 0) {
    spot(232, 161, -0.42, 21, 13);
    spot(314, 124, 0.36, 15, 10);
    return;
  }
  const blend = turnLandmarks(index);
  spot(
    blend(234, 200, 166),
    blend(126, 126, 103),
    blend(-0.78, -0.75, -0.48),
    27,
    16,
  );
  spot(
    blend(318, 297, 281),
    blend(98, 101, 103),
    blend(0.51, 0.41, 0.51),
    blend(18, 24, 27),
    blend(11, 14, 16),
  );
}
// Finish turning just as "Can you" begins. The muzzle, eyes and head
// all use the same clock, including the end of the wide shot.
export function faceChild(t: number) {
  return ease(t, 15.36, 16.1);
}

function pupHead(c: Ctx, art: Art, t: number) {
  const pup = art("opening/pupRig");
  const bark = hold(t, 0.234, 0.274, 0.397, 0.445);
  const lid =
    blink(t, 0.68, 4.76, 7.87, 11.53, 13.48, 15.65, 17.56, 18.84) +
    hold(t, 9.9, 9.99, 10.34, 10.61) +
    hold(t, 10.62, 10.7, 10.74, 10.93);
  c.save();
  c.scale(0.169, 0.169);
  if (t < 4.76) {
    const [sx, sy, w, h] = [7, 50, 394, 315];
    c.translate(-202, -320);
    const [ex, ey, ux, uy, lx, ly] = [135, 204, 168, 165, 171, 284];
    const flap =
      0.05 * sin(6.8 * t) +
      0.21 * arc(t, 0.86, 1.43) +
      hold(t, 1.22, 1.4, 4.61, 4.76) *
        (0.12 + 0.22 * sin((2 * Math.PI * (t - 1.78)) / period));
    const ear = new Path2D();
    ear.moveTo(sx, uy - 26);
    ear.lineTo(ux, uy);
    ear.quadraticCurveTo(ex, ey, lx, ly);
    ear.lineTo(lx + 6, sy + h);
    ear.lineTo(sx, sy + h);
    ear.closePath();
    const draw = () => c.drawImage(pup, sx, sy, w, h, sx, sy, w, h);
    c.save();
    const rest = new Path2D();
    rest.moveTo(sx, uy + 16);
    rest.lineTo(ux - 36, uy + 16);
    rest.quadraticCurveTo(ex - 37, ey, lx - 42, ly + 10);
    rest.lineTo(lx - 36, sy + h);
    rest.lineTo(sx, sy + h);
    rest.closePath();
    rest.rect(sx, sy, w, h);
    c.clip(rest, "evenodd");
    draw();
    c.restore();
    c.save();
    c.translate(ex, ey);
    c.rotate(flap);
    c.translate(-ex, -ey);
    ear.moveTo(ex + 42, ey);
    ear.ellipse(ex - 8, ey, 50, 65, 0, 0, Math.PI * 2);
    c.clip(ear);
    draw();
    c.restore();
    lids(c, pup, 254, 217, 31, 28, lid);
    lids(c, pup, 334, 176, 17, 22, lid);
    browSpots(c, -1);
    mouth(c, 329, 262, bark);
  } else {
    // The eyes return to Mom just before he springs.
    const back = hold(t, 4.76, 5.27, 5.56, 5.98);
    const player = faceChild(t);
    const yaw = 1 - 2 * back - player;
    const index = Math.round(24 * (1 - Math.abs(yaw)));
    c.scale(yaw < 0 ? -1 : 1, 1);
    if (index === 0 && t > 6.58 && t < 11.71)
      profile(c, art("opening/turn"), t);
    else
      c.drawImage(
        art("opening/turn"),
        (index % 5) * 448,
        Math.floor(index / 5) * 368,
        448,
        368,
        -224,
        -287,
        448,
        368,
      );
    c.save();
    c.translate(-224, -287);
    browSpots(c, index);
    c.restore();
    if (index === 24) {
      lids(c, pup, -57, -121, 33, 33, lid);
      lids(c, pup, 63, -121, 33, 33, lid);
      const whine =
        hold(t, 17.918, 17.984, 18.26, 18.365) * (0.82 + 0.17 * sin(30 * t));
      if (whine > 0) {
        c.save();
        c.translate(13, -48);
        const lips = new Path2D();
        lips.moveTo(-28, 14);
        lips.quadraticCurveTo(0, -14, 28, 14);
        lips.bezierCurveTo(
          9.33,
          -4.67 + 48 * whine,
          -9.33,
          -4.67 + 48 * whine,
          -28,
          14,
        );
        const inside = c.createLinearGradient(0, 0, 0, 35);
        inside.addColorStop(0, "#311317");
        inside.addColorStop(1, "#8e3328");
        c.fillStyle = inside;
        c.fill(lips);
        c.strokeStyle = "#3e1810";
        c.lineWidth = 4;
        c.stroke(lips);
        c.clip(lips);
        oval(c, 1, 31, 19, 9, "#df795d");
        c.restore();
      }
    } else if (index === 0) {
      lids(c, pup, 40, -99, 33, 33, lid);
      lids(c, pup, 116, -133, 18, 24, lid);
    } else if (player > 0 && lid > 0) {
      // The blink before the question now falls inside the head turn.
      const blend = turnLandmarks(index);
      lids(c, pup, blend(40, -12, -57), blend(-99, -99, -121), 34, 34, lid);
      lids(
        c,
        pup,
        blend(116, 97, 63),
        blend(-133, -134, -121),
        blend(18, 26, 33),
        blend(24, 27, 33),
        lid,
      );
    }
  }
  c.restore();
}

// The lowered hips carry the weight below the beam until the last slip.
function hanging(t: number) {
  return hold(t, miss, 9.32, release, 9.92);
}

// Pose against gravity, relative to the painted middle of the torso.
// Invert the turn so the scarf hangs down and the paws can find the rock.
function relativeToChest(t: number, pitch: number, x: number, y: number) {
  const centre = chestOffset(t, 0);
  return {
    x: centre.x + x * Math.cos(pitch) + y * sin(pitch),
    y: centre.y + y * Math.cos(pitch) - x * sin(pitch),
  };
}

function puppyPose(t: number) {
  const turn = ease(t, release, impact);
  const pitch = radians(tilt(t, 48));
  const weight = hold(t, 9.12, 9.28, impact, levelAt);
  const head = relativeToChest(
    t,
    pitch,
    20 + 19 * ease(t, 9.58, 9.78) - 5 * turn,
    -23 + 12 * ease(t, 9.62, 9.78) - 6 * turn,
  );
  const bib = relativeToChest(t, pitch, 5 + 12 * turn, -8 + 2 * turn);
  return { weight, pitch, head, bib, turn };
}

// Each foot has its own contact, wrist and elbow. Coordinates are in
// Crumb's local frame. A grip keeps a pad on the moving plank even as
// the shoulder passes over the edge.
export function strugglePaw(
  { crumb, lift, t }: OpeningFrame,
  front: boolean,
  near: boolean,
) {
  const floor = near ? 0 : -4;
  const skid = ease(t, slip + (near ? 0 : 0.055), 7.69);
  const splay = ease(t, 6.55, slip);
  const reach = near ? 26 : 41;
  let x = front
    ? 18 + (near ? 0 : 16) + (reach - (near ? 18 : 34)) * splay
    : (near ? -32 : -16) - (near ? 4 : 37) * splay - 13 * skid;
  let y = floor,
    roll = 0,
    bend = 0;
  // Claws hook on a seam while the hindquarters skid out. The wrist
  // extends against the moving chest until it pulls free.
  if (front && near)
    x += (235 - deckPosition(t).along) * (1 - ease(t, 7.93, 8.14));
  const strokes = front
    ? near
      ? [8.13, 8.56]
      : [7.7, 8.21, 8.64]
    : near
      ? [7.78, 8.27, 8.67]
      : [7.94, 8.37, 8.75];
  for (const at of strokes) {
    const flex = arc(t, at, at + 0.19);
    const stretch = hold(t, at, at + 0.16, at + 0.2, at + 0.32);
    x += (front ? 12 : 14) * stretch - (front ? 8 : 0) * flex;
    y -= (front ? 9 : 7) * flex;
    roll += (front ? 0.6 : -0.38) * flex;
    bend += 0.8 * flex;
  }
  const touching = Math.abs(y - floor) < 0.01;
  if (t <= miss) return { x, y, roll, bend, onWood: touching };

  const pitch = radians(tilt(t, lift));
  const brace = ease(t, 9.12, 9.26);
  if (front) {
    // The last few inches of slide bring both pads to the top edge.
    // Opposite the shoulder turn, fold each elbow out from the chest.
    const grip = ease(t, miss, 8.98);
    const along =
      (near ? 139 : 161) +
      58 * (1 - ease(t, miss, 9.26)) -
      (near ? 46 : 40) * brace;
    const pad = boardPoint(lift, along);
    const dx = pad.x - crumb.x,
      dy = pad.y - crumb.y;
    x += (dx * Math.cos(pitch) + dy * sin(pitch) - x) * grip;
    y += (dy * Math.cos(pitch) - dx * sin(pitch) - y) * grip;
    roll = (-radians(lift) - pitch) * grip;
    bend = 0.56 * grip - (near ? 3.06 : 2.21) * brace;
    if (t > release) {
      // Slide down the timber first, then open the forelegs below the
      // jaw. The far pad leads the reach out from behind the chest.
      const down = ease(t, release, 9.773);
      const forward = near ? ease(t, 9.79, 9.96) : ease(t, 9.752, 9.842);
      const centre = chestOffset(t);
      const toe = relativeToChest(
        t,
        pitch,
        (dx - centre.x) * (1 - down) +
          (near ? -10 : -9) * down +
          (near ? 30 : 52) * forward,
        (dy - centre.y) * (1 - down) + (near ? 13 : 9) * down + 17 * forward,
      );
      x = toe.x;
      y = toe.y;
      roll += radians(lift) * down;
      bend += (0.6 - bend) * down;
    }
  } else {
    // Keep the skid. Separate the hind paws as the elbows fold, then
    // let the feet bicycle on opposite beats below the edge.
    const kick = ease(t, miss, 9.16);
    const beat = sin((t - miss) * 24) * (near ? 1 : -1);
    x += ((near ? -56 : -61 - 5 * brace) + (8 - 2 * brace) * beat - x) * kick;
    y +=
      ((near ? -1 + 5 * brace : -22 - 12 * brace) +
        (6 - 2 * brace) * beat -
        y) *
      kick;
    roll += (1.05 + 0.44 * beat - roll) * kick;
    bend += (0.58 - 0.34 * beat - bend) * kick;
    const fold = ease(t, release, 9.87);
    const toe = relativeToChest(t, pitch, near ? 2 : -31, near ? 54 : 52);
    x += (toe.x - x) * fold;
    y += (toe.y - y) * fold;
  }
  // Plant all four toes in their original places and hold them there
  // while the torso finishes turning and the belly takes the weight.
  const plantX = front ? (near ? 35 : 51) : near ? -40 : -59;
  const open = ease(t, 9.82, impact);
  const centre = chestOffset(t, 0);
  const target = relativeToChest(t, pitch, plantX - centre.x, floor - centre.y);
  return {
    x: x + (target.x - x) * open,
    y: y + (target.y - y) * open,
    roll: roll - (roll + pitch) * open,
    bend: bend * (1 - open),
    onWood: front && t <= release,
  };
}

export function drawPup(c: Ctx, art: Art, frame: OpeningFrame) {
  const { crumb, lift, t } = frame;
  const pup = art("opening/pupRig"),
    family = art("opening/familyRig");
  const bow = 1 - ease(t, 0.72, 1.09);
  const woof = arc(t, 0.19, 0.49);
  const running = hold(t, 1.16, 1.45, 5.04, runEnd);
  const cycle = ((t - footfall(0, true, true)) * 2 * Math.PI) / period;
  const airborne = running * (0.5 + 0.5 * Math.cos(cycle + 1.35));
  const braced = hold(t, 5.04, runEnd, 6.25, 6.68);
  const low = ease(t, 6.38, 7.48);
  const drop = progress(t, skidEnd, impact);
  const roll = ease(drop, 0, 0.92);
  const { spread: fly, extend, gather, breath: breathing } = fallPose(t);

  const flatten = hold(t, impact, 10.065, 10.095, 10.24);
  const settle = arc(t, 10.17, 10.39);
  const up = ease(t, 10.29, 11.42),
    sit = ease(t, 10.92, 11.93);
  const breath =
    breathing + 1.7 * arc(t, 10.49, 10.99) - 1.1 * arc(t, 10.99, 11.33);
  const turn = hold(t, 4.71, 5.25, 5.58, 5.99);
  const lean = hold(t, 13.85, 14.45, 15.14, 15.68);
  const offer = ease(t, 16.85, 17.46);
  const whine = arc(t, 17.89, 18.38);
  const pitch = tilt(t, lift);
  c.save();
  c.translate(crumb.x, crumb.y);
  const pose = puppyPose(t);
  const mix = (from: number, to: number) => from + (to - from) * pose.weight;
  if (t > release && t < levelAt) {
    const offset = chestOffset(t);
    const centre = chestOffset(t, 0);
    c.translate(offset.x, offset.y);
    c.rotate(radians(pitch));
    c.translate(-centre.x, -centre.y);
  } else c.rotate(radians(pitch));
  // The front and rear of the body ride separate suspension arcs.
  let pull = 0;
  for (const at of catches.slice(0, 3)) pull += arc(t, at - 0.11, at + 0.14);
  const load =
    arc(t, 0.55, 0.89) +
    arc(t, 5.12, 5.59) +
    1.4 * arc(t, 5.69, hopStart) +
    1.4 * arc(t, 6.25, 6.51);
  const bound = arc(t, 0.91, 1.45);
  const bob =
    8 * airborne +
    10 * bound +
    breath * 1.1 +
    (4 - 3 * ease(t, 8.6, 8.78)) * pull -
    4 * load +
    18 * arc(t, hopStart, hopEnd);
  // Each end takes the weight in turn. Compress just after contact and
  // extend at push-off without taking the planted toes along.
  const frontLoad = running * Math.max(0, Math.cos(cycle - 1)) ** 2;
  const rearLoad = running * Math.max(0, -Math.cos(cycle - 1)) ** 2;
  const swing = shake(t);
  const tuck = 5 * hold(t, 9.91, impact, 10.07, 10.14);
  const hip = {
    x: tuck - 21 - 5 * low + 11 * gather - 3 * rearLoad,
    y:
      -35 +
      15 * low +
      3 * arc(t, slip, 7.77) -
      5 * bow -
      bob +
      5 * rearLoad -
      12 * extend +
      3 * flatten -
      2 * settle +
      2 * sit,
  };
  const shoulder = {
    x:
      14 -
      tuck +
      4 * low +
      4 * sit +
      5 * lean -
      4 * turn +
      2 * swing +
      3 * frontLoad,
    y:
      -34 +
      11 * bow -
      6 * woof +
      6 * braced +
      15 * low -
      bob -
      12 * extend +
      5 * frontLoad +
      4 * flatten -
      30 * up -
      3 * settle,
  };
  const foot = (front: boolean, near: boolean): Point => {
    const d = near ? 0 : 16;
    const floor = near ? 0 : -4;
    if (t < runEnd) {
      const { toe, height, roll } = stride(t, front, near);
      const reach = hold(t, 0.8, 1.07, 1.26, 1.52);
      const load = front ? frontLoad : rearLoad;
      const bend = Math.min(
        front && near ? 1 - 0.4 * reach : 1,
        (front ? 0.76 : 0.27) * reach +
          0.21 * running +
          0.4 * load +
          height / 20,
      );
      const scuff = front && near ? arc(t, 0.64, 0.79) : 0;
      return {
        round: t > 0.84 && t < 1.55,
        x: toe - crumb.x - 7 * scuff,
        y: floor - height * (near ? 1 : front ? 0.81 : 0.59) - 2 * scuff,
        roll,
        bend,
      };
    }
    if (t >= hopStart - 0.07 && t < hopEnd + 0.09) {
      // Front feet lead and hind feet push off last. Each pair has
      // separate lift and contact times with both ends planted in world space.
      const delay = (near ? 0 : 0.04) + (front ? -0.07 : 0.05);
      const phase = progress(t, hopStart + delay, hopEnd + delay);
      const arch = sin(Math.PI * phase);
      return {
        x:
          (front ? 18 + 17 * low : -32 - (near ? 16 : 49) * low) +
          d +
          hopLength * (ease(phase, 0, 1) - ease(t, hopStart, hopEnd)),
        y: floor - (front ? 16 : 13) * arch,
        bend: 0.72 * arch,
        roll: (0.5 - 0.7 * phase) * arch,
      };
    }
    if (t < 6.38) return { x: (front ? 18 : -32) + d, y: floor };
    if (t < levelAt) return strugglePaw(frame, front, near);
    if (!front) {
      const toe = near ? -40 : -59;
      const step = near ? gather : ease(t, 10.32, 10.77);
      return {
        x: toe + ((near ? -5 : -11) - toe) * step,
        y: floor - (near ? 0 : 4 * step) - 6 * sin(Math.PI * step),
      };
    }
    if (near) return { x: 35, y: floor };
    const plead = hold(t, 17.42, 17.87, 17.94, 18.33);
    const curl = hold(t, 17.93, 18.28, 18.38, 18.85);
    const tremble = offer * sin(30 * t) * (0.52 + 0.4 * whine);
    return {
      x: 51 + 14 * lean + 9 * offer + 3 * plead - 5 * curl + tremble,
      y:
        floor -
        27 * lean -
        22 * offer -
        7 * plead +
        5 * curl +
        tremble -
        offer * 1.8 * sin(6 * t),
      roll:
        -0.31 * (lean + offer) - 0.17 * plead + 0.53 * curl + 0.08 * tremble,
      bend: 0.45 * curl,
    };
  };
  const farFore = foot(true, false),
    nearFore = foot(true, true);
  const nearHind = foot(false, true),
    farHind = foot(false, false);
  leg(c, pup, hip, farHind, false, false);
  leg(c, pup, shoulder, farFore, true, false);
  const wag =
    sin(t * 7) * (0.25 + 0.39 * bow) + 0.25 * running * sin(cycle - 0.6);
  part(
    c,
    pup,
    tail,
    hip.x - 4 + (1 + 6 * pose.turn) * pose.weight,
    hip.y - 1 - 4 * pose.weight,
    34,
    mix(
      0.06 +
        wag -
        0.73 * low +
        0.53 * sit +
        0.47 * fly +
        0.58 * hanging(t) +
        0.36 * hold(t, 8.92, 9.27, 10.18, 10.51) +
        0.24 * shake(t - 0.08),
      -0.77 + 0.68 * ease(t, 9.77, 9.97) - pose.pitch,
    ),
    0.88,
    0.81,
  );
  const length = Math.hypot(shoulder.x - hip.x, shoulder.y - hip.y);
  const heading = Math.atan2(shoulder.y - hip.y, shoulder.x - hip.x);
  // Round the back of the neck into the lowered head. The sharp white
  // corner of the profile painting would otherwise stick up at the beam.
  c.save();
  c.translate((hip.x + shoulder.x) / 2, (hip.y + shoulder.y) / 2 - 3);
  c.rotate(heading);
  if (pose.weight) {
    const back = 56 - 28 * pose.weight;
    c.beginPath();
    c.moveTo(-60, -60);
    c.lineTo(back - 60, -60);
    c.lineTo(back + 50, 50);
    c.lineTo(-60, 50);
    c.clip();
  }
  part(c, pup, body, 0, 0, Math.max(62, length + 27), 0, 0.5, 0.49);
  c.restore();
  leg(c, pup, hip, nearHind, false, true);
  const brace = hold(t, 9.12, 9.26, release, 9.8);
  const socket = relativeToChest(t, pose.pitch, -6, -12);
  leg(
    c,
    pup,
    {
      x: shoulder.x + (socket.x - shoulder.x) * brace,
      y: shoulder.y + (socket.y - shoulder.y) * brace,
    },
    nearFore,
    true,
    true,
  );
  const scarfAngle =
    0.07 +
    0.16 * running * sin(cycle - 0.3) +
    0.1 * shake(t - 0.04) -
    0.15 * sit -
    0.13 * fly +
    0.05 * breath;
  // A tufted bib under the jaw fills the neck on the high notes.
  c.save();
  const neck = relativeToChest(
    t,
    pose.pitch,
    13 + 10 * pose.turn,
    -16 - 3 * pose.turn,
  );
  c.translate(mix(shoulder.x + 4, neck.x), mix(shoulder.y - 10, neck.y));
  c.rotate(mix(scarfAngle, -pose.pitch));
  c.clip(
    new Path2D(
      "M-13 4 L-12 -1 L-13 -4 L-10 -3 L-10 -6 L-8 -5 Q-1 -10 4 -8 L8 -9 L7 -6 L11 -6 L10 -4 L14 -1 V11 H-13Z",
    ),
  );
  part(c, family, [71, 257, 192, 138], 0, 0, 28 + 4 * pose.weight);
  c.restore();
  part(
    c,
    pup,
    scarf,
    mix(shoulder.x, pose.bib.x),
    mix(shoulder.y - 6, pose.bib.y),
    42,
    mix(scarfAngle, 0.08 - pose.pitch),
    0.49,
    0.28,
  );
  const chin = arc(t, 10.29, 10.93) * 5 + 3 * arc(t, 10.81, 11.25);
  const follow = 2 * hold(t, 10.02, 10.08, 10.13, 10.34);
  const dip =
    3 * arc(t, 15.4, 16.08) +
    3 * arc(t, 5.19, 5.66) -
    3 * hold(t, 9.17, 9.44, 9.51, 9.74);
  const headX =
    shoulder.x +
    10 -
    20 * hanging(t) +
    4 * bow -
    14 * turn +
    9 * low -
    12 * hold(t, 8.12, 8.5, 8.83, 9.12) -
    11 * up -
    6 * faceChild(t) -
    5 * fly +
    4 * swing;
  const headY =
    shoulder.y -
    11 +
    3 * bow +
    34 * hanging(t) +
    6 * low -
    5 * hold(t, 8.08, 8.47, 8.94, 9.21) +
    2 * flatten -
    11 * up -
    6 * fly +
    follow -
    chin +
    dip -
    4 * woof -
    2.5 * whine +
    1.55 * sin(t * 4) -
    2 * lean +
    2 * running * sin(cycle - 1.16);
  c.save();
  c.translate(mix(headX, pose.head.x), mix(headY, pose.head.y));
  c.rotate(
    mix(
      radians(
        -9 * woof +
          4 * sin(t * 3.8) +
          6 * running * sin(cycle - 0.69) +
          18 * swing -
          2 * turn +
          18 * ease(t, 7.4, 9.28) +
          47 * hold(t, 6.88, 8.31, 8.94, 9.38) +
          111 * hanging(t) +
          6 * fly -
          11 * roll -
          11 * up +
          24 * hold(t, 8.68, 9.04, 9.12, 9.34) +
          8 * faceChild(t) +
          12 * offer -
          6 * whine -
          9 * arc(t, 10.9, 11.93),
      ),
      radians(16 + dip - 10 * pose.turn) - pose.pitch,
    ),
  );
  const squash = hold(t, impact, 10.045, 10.1, 10.24);
  c.scale(1 + 0.055 * squash, 1 - 0.11 * squash);
  pupHead(c, art, t);
  c.restore();
  c.restore();
}

export function drawMom(c: Ctx, art: Art, t: number) {
  const family = art("opening/familyRig"),
    pup = art("opening/pupRig");
  const call = hold(t, 8.46, 8.58, 8.77, 8.94);
  const surprise = arc(t, 6.2, 6.86);
  // She spots the charge before the horn lands. The eyes dart first,
  // then the wag dies out. Save the flinch and step for contact.
  const alarm = ease(t, 4.58, 4.92);
  const glance = hold(t, 4.53, 4.61, 6.22, 6.7);
  const rise = ease(t, 6.36, 7.26);
  const track = hold(t, 7.12, 8.2, 8.65, 9.8);
  const fall = ease(t, 8.77, 10.06);
  const lunge = hold(t, 7.43, 8.72, 9.92, 10.29);
  const relief = ease(t, 11.16, 12.63);
  const exhale = arc(t, 13, 14.24);
  const watch = arc(t, 13.94, 15.82);
  const sway = sin(3.7 * t);
  const lid = blink(t, 3.05, 3.91, 6.32, 8.08, 10.16, 13.21, 15.38);
  c.save();
  c.translate(1394, 561);
  c.scale(-1.3, 1.3);
  const hip = { x: -15 - 7 * rise, y: -20 - 21 * rise + 2 * sway };
  const chest = {
    x: 10 + 4 * rise - 6 * surprise + 3 * watch + 9 * lunge - 3 * relief,
    y:
      -53 +
      21 * rise +
      1.6 * sway -
      8 * surprise -
      4 * call +
      2 * exhale -
      13 * relief +
      5 * lunge,
  };
  const rear = { x: 3 - 40 * rise, y: -4 - 9 * arc(t, 6.36, 7.26) };
  const front = {
    x:
      33 +
      9 * ease(t, 6.2, 6.58) +
      11 * ease(t, 7.65, 8.15) -
      18 * ease(t, 11.55, 12.12),
    y:
      -6 -
      8 * arc(t, 6.2, 6.58) -
      8 * arc(t, 7.65, 8.15) -
      6 * arc(t, 11.55, 12.12),
  };
  leg(c, pup, hip, rear, false, false);
  leg(c, pup, chest, front, true, false);
  const wag =
    0.39 * sin(t * 5.32) * (1 - alarm + relief) -
    0.9 * (1 - rise) +
    0.3 * alarm -
    0.33 * fall;
  c.save();
  c.scale(-1, 1);
  part(
    c,
    family,
    [410, 411, 309, 393],
    -hip.x + 3,
    hip.y,
    41,
    -wag,
    0.18,
    0.82,
  );
  c.restore();
  c.save();
  c.translate((hip.x + chest.x) / 2, (hip.y + chest.y) / 2 - 1);
  c.rotate(Math.atan2(chest.y - hip.y, chest.x - hip.x));
  c.scale(-1, 1);
  part(c, family, [720, 412, 534, 395], 0, 0, 66);
  c.restore();
  leg(
    c,
    pup,
    hip,
    { x: -15 - 10 * ease(t, 6.45, 6.94), y: -7 * arc(t, 6.45, 6.94) },
    false,
    true,
  );
  leg(
    c,
    pup,
    chest,
    { x: 16 + 6 * ease(t, 6.93, 7.26), y: -6 * arc(t, 6.93, 7.26) },
    true,
    true,
  );
  c.translate(chest.x, chest.y);
  c.scale(-1, 1);
  // Continue the painted ruff behind the moving chin. Fasten the same
  // bow above the ear in every pose so its medal never gets buried.
  const collar = -0.12 + 0.06 * sway;
  const bow = () =>
    part(c, family, [0, 422, 405, 361], 1, -4, 54, collar, 0.5, 0.28);
  c.save();
  c.clip(
    new Path2D(
      "M-24 -12 Q-18 -24 -8 -27 L-9 -25 Q-2 -26 0 -22 L2 -23 Q3 -20 7 -18 L6 -17 L14 -8 L5 5 H-18Z",
    ),
  );
  part(c, family, [71, 254, 193, 139], -6, -12, 38);
  c.restore();
  bow();
  c.save();
  c.translate(
    -7 - 10 * rise + 6 * surprise,
    -10 - 2 * call - 3 * track + 7 * fall + 1.4 * sin(t * 4.12),
  );
  c.rotate(
    radians(
      -2 +
        8 * surprise +
        11 * track -
        25 * fall +
        7 * call +
        3.6 * sway -
        5 * exhale +
        4 * watch,
    ),
  );
  const open = call > 0.28;
  const worried = alarm > 0.36;
  const left = open ? 829 : worried ? 416 : 0;
  c.scale(0.155, 0.155);
  c.translate(-192, -274);
  c.drawImage(family, left, 0, 414, 401, 0, 0, 414, 401);
  const gx = -0.39 - 0.23 * glance - 0.08 * alarm + 0.09 * watch,
    gy = 0.01 - 0.24 * glance - 0.36 * track + 0.41 * fall;
  if (open) {
    eye(c, 190, 129, 29, 28, gx, gy, 0);
    eye(c, 125, 107, 13, 20, gx, gy, 0, true);
  } else {
    eye(c, worried ? 178 : 185, worried ? 148 : 143, 29, 28, gx, gy, lid);
    eye(c, 112, 126, 13, 20, gx, gy, lid, true);
  }
  c.restore();
  c.save();
  c.beginPath();
  c.arc(8, -3.5 + 6.73 * collar, 5.07, 0, Math.PI * 2);
  c.clip();
  bow();
  c.restore();
  c.restore();
}

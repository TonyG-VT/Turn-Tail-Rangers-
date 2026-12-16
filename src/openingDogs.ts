import {
  catches,
  ease,
  impact,
  grip,
  reach,
  tilt,
  progress,
  radians,
  release,
  stride,
  type OpeningFrame,
} from "./opening";

type Ctx = CanvasRenderingContext2D;
type Art = (name: string) => HTMLImageElement | HTMLCanvasElement;
type Point = { x: number; y: number };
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
  roll = 0,
) {
  // Keep the painted toe level on its stone or board. Rotate the painted
  // leg about the shoulder, fitting the wrist to the toe's moving socket.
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
  const outer = socket(5.25, 177),
    inner = socket(-6.9, 177);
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
      "M-105 -86 H108 V184 L55 184 L43 198 L41 191 L30 207 L17 198 L10 211 L-3 204 L-14 214 L-18 201 L-29 211 L-34 204 L-41 209 L-58 185 L-105 184 Z",
    ),
  );
  c.rotate(0.502);
  part(c, im, arm, 0, 0, 404, 0, 99 / 404, 109 / 402);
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
      root.y + Math.min(3, -root.y - 17),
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
function pupHead(c: Ctx, art: Art, t: number) {
  const pup = art("opening/pupRig");
  const yelp = hold(t, 0.234, 0.274, 0.397, 0.445);
  const lid =
    blink(t, 1.04, 4.76, 11.53, 13.48, 15.65, 17.56) +
    hold(t, 9.9, 9.99, 10.53, 10.91) +
    0.53 * hold(t, 10.94, 11.04, 11.09, 11.29);
  c.save();
  c.scale(0.169, 0.169);
  const alarm = t >= 6.58 && t < 9.96;
  if (t < 4.76 || alarm) {
    const rect: Rect = alarm ? [402, 40, 408, 325] : [7, 50, 394, 315];
    const [sx, sy, w, h] = rect;
    c.translate(alarm ? -632 : -202, alarm ? -321 : -320);
    const [ex, ey, ux, uy, lx, ly] = alarm
      ? [558, 198, 565, 152, 606, 239]
      : [135, 204, 168, 165, 171, 284];
    const flap =
      0.05 * sin(6.8 * t) +
      0.135 * hold(t, 1.6, 1.9, 4.61, 4.76) * sin(4 * Math.PI * t) +
      0.19 * arc(t, 9.32, 9.95);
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
    if (alarm) {
      const down = ease(t, 8.37, 9.25);
      eye(
        c,
        653,
        201,
        32,
        33,
        0.38 - 0.78 * down,
        -0.18 + 0.6 * down,
        lid,
        true,
      );
      eye(c, 740, 169, 17, 22, 0.38 - 0.78 * down, -0.18 + 0.6 * down, lid);
    } else {
      lids(c, pup, 254, 217, 31, 28, lid);
      lids(c, pup, 334, 176, 17, 22, lid);
      mouth(c, 329, 262, yelp);
    }
  } else {
    // Follow the charge all the way over the shoulder. Pass through front
    // view on the return, once the red handle has reached the stop.
    const back = hold(t, 4.76, 5.27, 6.09, 6.58);
    const player = ease(t, 16.14, 16.91);
    const yaw = 1 - 2 * back - player;
    const index = Math.round(24 * (1 - Math.abs(yaw)));
    c.scale(yaw < 0 ? -1 : 1, 1);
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
    }
  }
  c.restore();
}

export function drawPup(c: Ctx, art: Art, { crumb, lift, t }: OpeningFrame) {
  const pup = art("opening/pupRig"),
    family = art("opening/familyRig");
  const bow = 1 - ease(t, 1.04, 1.63);
  const woof = arc(t, 0.19, 0.49);
  const running = hold(t, 1.55, 1.9, 4.82, 5.24);
  const cycle = (t - 1.9) * 4 * Math.PI;
  const airborne = running * (0.5 + 0.5 * Math.cos(cycle + 1.35));
  const braced = hold(t, 4.86, 5.24, 6.25, 6.68);
  const low = ease(t, 6.24, 7.48);
  const drop = progress(t, release, impact);
  const roll = ease(drop, 0, 0.92);
  const fly = arc(t, release, impact);
  const hang = hold(t, 9.12, grip, release, 9.72);
  const flatten = ease(t, 9.92, impact);
  const settle = arc(t, 10, 10.19);
  const up = ease(t, 10.67, 11.77),
    sit = ease(t, 11.18, 12.33);
  const breath =
    sin(t * 4.51) + 1.7 * arc(t, 10.49, 10.99) - 1.1 * arc(t, 10.99, 11.33);
  const turn = hold(t, 4.71, 5.25, 6.09, 6.58);
  const lean = hold(t, 13.85, 14.45, 15.14, 15.68);
  const offer = ease(t, 16.85, 17.46);
  const whine = arc(t, 17.89, 18.38);
  const pitch = tilt(t, lift);
  c.save();
  c.translate(crumb.x, crumb.y);
  c.rotate(radians(pitch));
  // The front and rear of the body ride separate suspension arcs.
  let pull = 0;
  for (const at of catches)
    pull += arc(t, at - 0.11, at === grip ? grip : at + 0.14);
  const load = arc(t, 0.83, 1.44) + arc(t, 4.87, 5.35);
  const bob = 10 * airborne + breath * 1.1 + 4 * pull - 4 * load;
  const hip = {
    x: -21 - 5 * low + 27 * sit,
    y: -35 + 15 * low - 5 * bow - bob - 11 * fly + 3 * settle - 1 * sit,
  };
  const shoulder = {
    x: 14 + 4 * low + 7 * sit + 5 * lean - 4 * turn,
    y:
      -34 +
      11 * bow -
      6 * woof +
      6 * braced +
      15 * low -
      bob -
      4 * fly +
      5 * flatten -
      35 * up +
      2 * settle,
  };
  const foot = (front: boolean, near: boolean): Point => {
    const d = near ? 0 : 16;
    const floor = near ? 0 : -4;
    if (t < 5.2) {
      const { toe, height } = stride(t, front, near);
      const scuff = front && near ? arc(t, 1.12, 1.3) + arc(t, 1.39, 1.56) : 0;
      return {
        x: toe - crumb.x - 7 * scuff,
        y: floor - height * (near ? 1 : front ? 0.65 : 0.32) - 2 * scuff,
      };
    }
    const claw = near
      ? pull
      : catches.reduce((a, at) => a + arc(t, at + 0.04, at + 0.27), 0);
    if (!front) {
      return {
        x:
          -32 +
          d -
          (near ? 16 : 49) * low +
          7 * claw +
          (near ? 9 : 12) * fly +
          (near ? 58 : 41) * sit,
        y:
          floor -
          5 * claw +
          (near ? 18 : 5) * fly +
          (near ? 8 : 4) * arc(t, grip, 9.69) -
          (near ? 1 : 7) * arc(t, 11.25, 12.25),
      };
    }
    const lifted = near ? 0 : lean + offer;
    const slip = near ? 0 : hold(t, 9.18, 9.37, release, 9.73);
    return {
      x:
        18 +
        d +
        low * 17 +
        12 * claw * (1 - slip) -
        (near ? 19 : 9) * fly +
        (near ? (reach - 35) * hang : -33 * slip) +
        (near ? 0 : 14 * lean + 9 * offer + 1.4 * whine),
      y:
        floor -
        7 * claw +
        (near ? 16 : 8) * fly +
        26 * slip -
        lifted * 22 -
        (near ? 0 : 5 * lean + 2 * whine + 1.4 * offer * sin(6 * t)),
    };
  };
  const farFore = foot(true, false),
    nearFore = foot(true, true);
  const nearHind = foot(false, true),
    farHind = foot(false, false);
  const raised = lean + offer;
  leg(c, pup, hip, farHind, false, false, 0.38 * fly);
  leg(c, pup, shoulder, farFore, true, false, 0.51 * fly - raised * 0.31);
  const wag =
    sin(t * 7) * (0.25 + 0.39 * bow) + 0.25 * running * sin(cycle - 0.6);
  part(
    c,
    pup,
    tail,
    hip.x - 4,
    hip.y - 1,
    34,
    0.06 + wag - 0.73 * low + 0.53 * sit + 0.47 * fly,
    0.88,
    0.81,
  );
  const length = Math.hypot(shoulder.x - hip.x, shoulder.y - hip.y);
  const heading = Math.atan2(shoulder.y - hip.y, shoulder.x - hip.x);
  part(
    c,
    pup,
    body,
    (hip.x + shoulder.x) / 2,
    (hip.y + shoulder.y) / 2 - 3,
    Math.max(62, length + 27),
    heading,
    0.5,
    0.49,
  );
  leg(c, pup, hip, nearHind, false, true, -0.33 * fly);
  leg(c, pup, shoulder, nearFore, true, true, 0.67 * fly);
  const scarfAngle =
    0.07 +
    0.1 * running * sin(cycle - 0.3) -
    0.15 * sit -
    0.13 * fly +
    0.05 * breath;
  // A tufted bib under the jaw fills the neck on the high notes.
  part(
    c,
    family,
    [71, 257, 192, 138],
    shoulder.x + 4,
    shoulder.y - 10,
    28,
    scarfAngle,
  );
  part(c, pup, scarf, shoulder.x, shoulder.y - 6, 42, scarfAngle, 0.49, 0.28);
  const chin = arc(t, 10.29, 10.93) * 5 + 3 * arc(t, 10.81, 11.25);
  const follow = 4 * hold(t, 9.98, 10.06, 10.13, 10.34);
  const dip = 3 * arc(t, 16.2, 16.8) + 3 * arc(t, 5.19, 5.66);
  const headX =
    shoulder.x +
    10 +
    4 * bow -
    14 * turn +
    9 * low -
    11 * up -
    6 * ease(t, 16.24, 16.9) -
    7 * hang;
  const headY =
    shoulder.y -
    11 +
    3 * bow +
    6 * low +
    2 * flatten -
    11 * up -
    5 * hang +
    follow -
    chin +
    dip -
    4 * woof -
    2.5 * whine +
    1.55 * sin(t * 4) -
    2 * lean;
  c.save();
  c.translate(headX, headY);
  c.rotate(
    radians(
      -9 * woof +
        4 * sin(t * 3.8) +
        5 * running * sin(cycle - 0.69) -
        2 * turn +
        18 * ease(t, 7.4, 9.28) +
        33 * hold(t, grip, release, release, 9.96) -
        11 * roll -
        11 * up +
        8 * ease(t, 16.38, 16.98) +
        12 * offer -
        6 * whine -
        9 * arc(t, 10.9, 11.93),
    ),
  );
  const squash = hold(t, 9.95, 10.035, 10.12, 10.37);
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
  const alarm = ease(t, 6.2, 6.45);
  const rise = ease(t, 6.36, 7.26);
  const track = hold(t, 7.12, 8.2, 8.65, 9.8);
  const fall = ease(t, 8.77, 10.06);
  const lunge = hold(t, 7.43, 8.72, 9.92, 10.29) + 0.62 * arc(t, 13, 15.92);
  const exhale = arc(t, 12.91, 13.94);
  const watch = arc(t, 13.94, 15.82);
  const sway = sin(3.7 * t);
  const lid = blink(t, 3.05, 3.91, 6.32, 8.08, 10.16, 13.21, 15.38);
  c.save();
  c.translate(1394, 561);
  c.scale(-1.3, 1.3);
  const hip = { x: -15 - 7 * rise, y: -20 - 21 * rise + 2 * sway };
  const chest = {
    x: 10 + 4 * rise - 6 * surprise + 3 * watch + 9 * lunge,
    y:
      -53 +
      21 * rise +
      1.6 * sway -
      8 * surprise -
      4 * call +
      4 * exhale +
      5 * lunge,
  };
  const rear = { x: 3 - 40 * rise, y: -4 - 9 * arc(t, 6.36, 7.26) };
  const front = {
    x: 33 + 9 * ease(t, 6.56, 6.92) + 11 * ease(t, 7.65, 8.15),
    y: -6 - 8 * arc(t, 6.56, 6.92) - 8 * arc(t, 7.65, 8.15),
  };
  leg(c, pup, hip, rear, false, false);
  leg(c, pup, chest, front, true, false);
  const wag =
    0.39 * sin(t * 5.32) - 0.9 * (1 - rise) + 0.3 * alarm - 0.33 * fall;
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
  const gx = -0.47 + 0.09 * watch,
    gy = 0.01 - 0.36 * track + 0.41 * fall;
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

import {
  catches,
  ease,
  impact,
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
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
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
  omitPaw = false,
) {
  const scale = near ? 1 : 0.92;
  // Project the upper and lower links separately, hiding their seam
  // under a fur cuff. The toe retains its own angle on the landing.
  const ax = toe.x - 4 * Math.cos(roll) + 7 * Math.sin(roll);
  const ay = toe.y - 8.3 * Math.cos(roll) - 4 * Math.sin(roll);
  const dx = ax - root.x,
    dy = ay - root.y;
  const reach = Math.hypot(dx, dy);
  const flex = (front ? -1 : 1) * Math.min(9, Math.max(0, (36 - reach) * 0.41));
  const knee = { x: root.x + dx * 0.48 + flex, y: root.y + dy * 0.48 };
  c.save();
  c.lineCap = "round";
  const r = (front ? 7.1 : 6.8) * scale;
  const a = Math.atan2(-dx, dy);
  const fur = c.createLinearGradient(
    ax - Math.cos(a) * r,
    ay - Math.sin(a) * r,
    ax + Math.cos(a) * r,
    ay + Math.sin(a) * r,
  );
  fur.addColorStop(0, near ? "#b97f65" : "#91523b");
  fur.addColorStop(0.27, near ? "#ecc4aa" : "#d4a689");
  fur.addColorStop(0.8, near ? "#ffe5cb" : "#e9c4a6");
  fur.addColorStop(1, near ? "#fae4d2" : "#c09277");
  c.beginPath();
  c.moveTo(root.x, root.y);
  c.quadraticCurveTo(knee.x, knee.y, ax, ay);
  c.strokeStyle = "#422219";
  c.lineWidth = 2 * r + 1.8;
  c.stroke();
  c.strokeStyle = fur;
  c.lineWidth = 2 * r;
  c.stroke();
  // Short, tapered strands along the direction of the forearm.
  c.save();
  c.translate(root.x, root.y);
  c.rotate(a);
  for (let i = 0; i < 26; i++) {
    const f = (i * 0.382) % 1;
    const x = 2 * f * (1 - f) * flex * Math.cos(a) + 4.7 * sin(71 * i);
    const y = f * reach - 2;
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(x - 0.7, y + 3, x + 0.1, y + 5);
    c.lineTo(x + 0.42, y + 1);
    c.fillStyle = i % 2 ? "#9e4b241e" : "#fff5c953";
    c.fill();
  }
  c.restore();
  c.save();
  c.translate(toe.x, toe.y);
  c.rotate(roll);
  c.clip(
    new Path2D(
      "M-16 -8 Q-12 -10 -8 -10 L-6 -11 L-6 -10 L-3 -11 L-3 -10 Q0 -11 5 -13 H16 V4 H-16Z",
    ),
  );
  if (!omitPaw)
    part(c, im, paw, 0, 0, (front ? 22 : 21) * scale, 0, 0.51, 0.95);
  c.restore();
  c.save();
  c.translate(root.x, root.y);
  if (front) {
    c.rotate(Math.atan2(root.x - knee.x, knee.y - root.y) + 0.4);
    c.clip(
      new Path2D(
        "M-20 -19 H18 V6 Q14 11 7 10 L6 12 L5 11 L4 13 L2 12 L1 14 L-1 13 L-4 14 L-5 12 L-9 11 L-14 9Z",
      ),
    );
    part(c, im, arm, 0, 0, 35 * scale, 0, 0.27, 0.27);
  } else {
    part(
      c,
      im,
      thigh,
      0,
      Math.min(3, -root.y - 17),
      30 * scale,
      a * 0.37,
      0.49,
      0.43,
    );
  }
  c.restore();
  c.restore();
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

function pupHead(
  c: Ctx,
  pup: HTMLImageElement | HTMLCanvasElement,
  family: HTMLImageElement | HTMLCanvasElement,
  t: number,
) {
  const back = hold(t, 5.14, 5.48, 5.88, 6.24);
  const shock = hold(t, 5.05, 5.36, 10.42, 10.56);
  const gasp = hold(t, 6.11, 6.24, 9.962, 10);
  const toward = ease(t, 16.3, 16.69);
  const worry = ease(t, 11.38, 11.79);
  const blinked =
    blink(t, 1.04, 4.98, 5.43, 6.05, 10.99, 11.63, 13.48, 15.65, 16.46, 17.66) +
    hold(t, 9.945, 10, 10.55, 10.74);
  const yelp = hold(t, 0.247, 0.287, 0.363, 0.421);
  const downward = ease(t, 8.46, 9.32) - ease(t, 10.47, 11.08);
  // Change view on the quick turns. The eye darts before the nose
  // follows. Use the same eye closure through the landing camera cut.
  const front = back > 0.49 || toward > 0.8;
  const turn =
    (back > 0.14 && back <= 0.49) || (toward > 0.27 && toward <= 0.8);
  const distressed = shock > 0.45 || worry > 0.54;
  const alarm = gasp > 0.52;
  const familyHead = distressed && !alarm;
  const image = familyHead ? family : pup;
  let rect: Rect, eyes: number[], anchor: number[];
  if (familyHead && front) {
    rect = [822, 814, 432, 373];
    eyes = [983, 999, 31, 31, 1103, 999, 31, 31];
    anchor = [1040, 1120];
  } else if (familyHead && turn) {
    rect = [407, 815, 415, 379];
    eyes = [592, 1013, 33, 31, 701, 976, 25, 27];
    anchor = [604, 1110];
  } else if (familyHead) {
    rect = [0, 815, 406, 375];
    eyes = [250, 1006, 31, 31, 326, 972, 16, 23];
    anchor = [210, 1105];
  } else if (alarm) {
    rect = [402, 40, 408, 325];
    eyes = [653, 201, 31, 32, 740, 169, 16, 21];
    anchor = [632, 321];
  } else {
    rect = [7, 50, 394, 315];
    eyes = [254, 217, 30, 27, 334, 176, 16, 21];
    anchor = [202, 320];
  }
  const [sx, sy, w, h] = rect;
  c.save();
  // Settle the head across the two intermediate angles during the blink.
  const facing = Math.max(back, toward);
  if (familyHead)
    c.translate(
      5 * ((front ? 1 : turn ? 0.5 : 0) - facing),
      2 * sin(Math.PI * facing),
    );
  const tilt = -0.044 * facing;
  c.rotate(tilt);
  c.scale(0.169, 0.169);
  c.translate(-anchor[0], -anchor[1]);
  // The near ear is a separate pendulum, trailing the face through each
  // bound and settling a few frames after the thump. Cut under the fur.
  const ear = alarm
    ? [558, 198, 565, 152, 606, 239]
    : familyHead
      ? front
        ? [923, 1014, 948, 963, 939, 1106]
        : turn
          ? [518, 1004, 543, 940, 549, 1100]
          : [133, 996, 158, 950, 183, 1098]
      : [135, 204, 168, 165, 171, 284];
  const [ex, ey, ux, uy, lx, ly] = ear;
  const flap =
    0.05 * sin(6.8 * t) +
    0.135 * hold(t, 1.6, 1.9, 4.87, 5.29) * sin(4 * Math.PI * t) +
    0.17 * arc(t, 9.48, 9.95) -
    0.17 * arc(t, 9.96, 10.24) +
    0.13 * arc(t, 17.89, 18.29);
  const flapShape = new Path2D();
  flapShape.moveTo(sx, uy - 26);
  flapShape.lineTo(ux, uy);
  flapShape.quadraticCurveTo(ex, ey, lx, ly);
  flapShape.lineTo(lx + 6, sy + h);
  flapShape.lineTo(sx, sy + h);
  flapShape.closePath();
  const draw = () => c.drawImage(image, sx, sy, w, h, sx, sy, w, h);
  c.save();
  // The root overlaps the face on all sides, including the bottom of
  // the hanging cheek. Never expose the scarf through a rotating seam.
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
  // Restrict the ear to its side of the temple even on a straight-on look.
  const temple = front ? 18 : turn ? 33 : 42;
  flapShape.moveTo(ex + temple, ey);
  flapShape.ellipse(ex - 8, ey, temple + 8, 65, 0, 0, Math.PI * 2);
  c.clip(flapShape);
  draw();
  c.restore();
  const [x, y, rx, ry, x2, y2, r2, h2] = eyes;
  const gaze =
    back > 0.05
      ? -0.52 * back
      : alarm
        ? 0.38 - 0.78 * downward
        : front
          ? -0.06
          : turn
            ? -0.04
            : 0.32 - 0.33 * ease(t, 16.12, 16.45);
  const gy = -0.18 + 0.6 * downward + 0.17 * toward;
  if (blinked > 0 || alarm || back > 0 || (t > 16.09 && !front)) {
    eye(c, x, y, rx + 1, ry + 1, gaze, gy, blinked, true);
    eye(c, x2, y2, r2 + 1, h2 + 1, gaze, gy, blinked);
  }
  if (!distressed && !alarm) mouth(c, 329, 262, yelp);
  c.restore();
}

export function drawPup(c: Ctx, art: Art, { crumb, lift, t }: OpeningFrame) {
  const pup = art("opening/pupRig"),
    family = art("opening/familyRig");
  const bow = 1 - ease(t, 1.4, 1.72);
  const woof = arc(t, 0.19, 0.49);
  const running = hold(t, 1.55, 1.9, 4.82, 5.24);
  const cycle = (t - 1.9) * 4 * Math.PI;
  const airborne = running * (0.5 + 0.5 * Math.cos(cycle + 1.35));
  const braced = hold(t, 4.86, 5.24, 6.25, 6.68);
  const low = ease(t, 6.24, 7.48);
  const drop = progress(t, release, impact);
  const roll = ease(drop, 0, 0.64);
  const fly = arc(t, release, impact);
  const flatten = ease(t, 9.92, impact);
  const settle = arc(t, 10, 10.19);
  const up = ease(t, 10.67, 11.77),
    sit = ease(t, 11.18, 12.33);
  const breath = sin(t * 4.51);
  const turn = hold(t, 5.08, 5.55, 5.85, 6.23);
  const lean = hold(t, 13.85, 14.45, 15.14, 15.68);
  const offer = hold(t, 16.69, 17.23, 17.34, 17.97);
  const cheek = ease(t, 17.34, 17.97);
  const pitch = -lift * (1 - roll) + 23 * arc(t, 9.58, 9.985);
  c.save();
  c.translate(crumb.x, crumb.y);
  c.rotate(radians(pitch));
  // The front and rear of the body ride separate suspension arcs.
  let pull = 0;
  for (const at of catches) pull += arc(t, at - 0.11, at + 0.14);
  const load = arc(t, 1.28, 1.61) + arc(t, 4.87, 5.35);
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
      7 * fly +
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
          7 * claw -
          8 * fly +
          (near ? 58 : 48) * sit,
        y: floor - 5 * claw + 7 * fly - (near ? 1 : 7) * arc(t, 11.25, 12.25),
      };
    }
    const reach = near ? 0 : lean + offer + cheek;
    return {
      x:
        18 +
        d +
        low * 17 +
        12 * claw -
        11 * fly +
        (near
          ? 0
          : 16 * lean + 7 * offer - 11 * cheek + 5 * arc(t, 17.34, 17.97)),
      y:
        floor -
        7 * claw +
        12 * fly -
        reach * 33 -
        (near ? 0 : 24 * cheek + 4 * arc(t, 17.3, 17.98)),
    };
  };
  const farFore = foot(true, false),
    nearFore = foot(true, true);
  const nearHind = foot(false, true),
    farHind = foot(false, false);
  const raised = lean + offer + cheek;
  leg(c, pup, hip, farHind, false, false, 0.38 * fly);
  leg(
    c,
    pup,
    shoulder,
    farFore,
    true,
    false,
    0.51 * fly - raised * 0.59 - cheek * 0.42,
    cheek > 0,
  );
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
  oval(c, shoulder.x + 4, shoulder.y - 10, 14, 11, "#fcdbbe");
  part(c, pup, scarf, shoulder.x, shoulder.y - 6, 42, scarfAngle, 0.49, 0.28);
  const chin = arc(t, 10.29, 10.93) * 5 + 3 * arc(t, 10.81, 11.25);
  const follow = 4 * hold(t, 9.98, 10.06, 10.13, 10.34);
  const dip = 3 * arc(t, 16.2, 16.8) + 3 * arc(t, 5.19, 5.66);
  const headX =
    shoulder.x +
    10 +
    4 * bow -
    8 * turn +
    9 * low -
    11 * up -
    6 * ease(t, 16.24, 16.9);
  const headY =
    shoulder.y -
    11 +
    3 * bow +
    6 * low +
    2 * flatten -
    11 * up +
    follow -
    chin +
    dip -
    4 * woof +
    1.55 * sin(t * 4) -
    2 * lean;
  c.save();
  c.translate(headX, headY);
  c.rotate(
    radians(
      -9 * woof +
        4 * sin(t * 3.8) +
        5 * running * sin(cycle - 0.69) -
        9 * turn +
        18 * ease(t, 7.4, 9.28) -
        11 * roll -
        11 * up +
        8 * ease(t, 16.38, 16.98) +
        5 * cheek,
    ),
  );
  const squash = hold(t, 9.95, 10.035, 10.12, 10.37);
  c.scale(1 + 0.055 * squash, 1 - 0.11 * squash);
  pupHead(c, pup, family, t);
  c.restore();
  if (cheek > 0) {
    c.save();
    // Curl the elbow in front of the scarf as the paw comes to the cheek.
    const wristX = farFore.x - 7,
      wristY = farFore.y - 2;
    const elbowX = mix(wristX, shoulder.x + 19, cheek);
    const elbowY = mix(wristY, shoulder.y + 12, cheek);
    c.lineCap = "round";
    c.lineJoin = "round";
    const cuff = c.createLinearGradient(shoulder.x + 3, 0, elbowX + 7, 0);
    cuff.addColorStop(0, "#bb6840");
    cuff.addColorStop(0.48, "#e2b192");
    cuff.addColorStop(0.8, "#ffecd6");
    cuff.addColorStop(1, "#e4b599");
    c.beginPath();
    c.moveTo(
      mix(wristX, shoulder.x + 9, cheek),
      mix(wristY, shoulder.y + 9, cheek),
    );
    c.quadraticCurveTo(elbowX + 5 * cheek, elbowY + 5 * cheek, elbowX, elbowY);
    c.quadraticCurveTo(elbowX - 2 * cheek, wristY + 6 * cheek, wristX, wristY);
    c.strokeStyle = "#502519";
    c.lineWidth = 15 * cheek;
    c.stroke();
    c.strokeStyle = cuff;
    c.lineWidth = 13.3 * cheek;
    c.stroke();
    c.save();
    c.globalAlpha = cheek;
    for (let i = 0; i < 17; i++) {
      const f = i / 19;
      const x =
        mix(wristX, elbowX, f) +
        Math.sin(7 * i) * 3 +
        Math.sin(Math.PI * f) * 2.5;
      const y = mix(wristY, elbowY, f);
      c.fillStyle = i % 2 ? "#ffefd27a" : "#9951233d";
      c.beginPath();
      c.ellipse(x, y, 0.28, 2.25, -0.6, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();
    part(
      c,
      pup,
      paw,
      farFore.x,
      farFore.y,
      22 * 0.92,
      -raised * 0.59 - cheek * 0.42,
      0.51,
      0.95,
    );
    c.restore();
  }
  c.restore();
}

export function drawMom(c: Ctx, art: Art, t: number) {
  const family = art("opening/familyRig"),
    pup = art("opening/pupRig");
  const call = hold(t, 3.18, 3.24, 3.36, 3.43) + hold(t, 8.55, 8.62, 8.74, 8.8);
  const surprise = arc(t, 6.2, 6.86);
  const alarm = ease(t, 6.2, 6.45);
  const rise = ease(t, 6.36, 7.26);
  const track = hold(t, 7.12, 8.2, 8.65, 9.8);
  const fall = ease(t, 9, 10.06);
  const exhale = arc(t, 12.91, 13.94);
  const watch = arc(t, 13.94, 15.82);
  const sway = sin(3.7 * t);
  const lid = blink(t, 3.05, 3.91, 6.32, 8.08, 10.16, 13.21, 15.38);
  c.save();
  c.translate(1394, 561);
  c.scale(-1.3, 1.3);
  const hip = { x: -15 - 7 * rise, y: -20 - 21 * rise + 2 * sway };
  const chest = {
    x: 10 + 4 * rise - 6 * surprise + 3 * watch,
    y: -53 + 21 * rise + 1.6 * sway - 8 * surprise - 4 * call + 4 * exhale,
  };
  const rear = { x: 3 - 40 * rise, y: -4 - 9 * arc(t, 6.36, 7.26) };
  const front = {
    x: 33 + 9 * ease(t, 6.56, 6.92),
    y: -6 - 8 * arc(t, 6.56, 6.92),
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
  oval(c, -4, -8, 14, 10, "#fbe3c9");
  part(
    c,
    family,
    [0, 422, 405, 361],
    0,
    -6,
    52,
    -0.12 + 0.07 * sway,
    0.5,
    0.28,
  );
  c.translate(
    -7 - 10 * rise + 6 * surprise,
    -11 - 6 * call - 5 * track + 7 * fall + 1.4 * sin(t * 4.12),
  );
  c.rotate(
    radians(
      -2 +
        8 * surprise +
        13 * track -
        21 * fall +
        8 * call +
        3.6 * sway -
        5 * exhale +
        4 * watch,
    ),
  );
  const open = call > 0.3;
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
}

import { ease, progress } from "./opening";
import { pinArt } from "./pins";
import type { EndingFrame } from "./ending";

// Paint only. The journey supplies the clock in seconds and the current
// gesture's progress. Backing out or loading never replays a game action.
export type RescueFrame = {
  skin: number;
  starter: string;
  active?: string;
  t: number;
  u: number;
  beat:
    | "lift"
    | "lower"
    | "basket"
    | "power"
    | "handle"
    | "hoist"
    | "arms"
    | "fight"
    | "pounce"
    | "pair"
    | "refill"
    | "reply"
    | "guard"
    | "rush"
    | "scrape";
  bell?: boolean;
  bellHealth?: number;
  bonus?: number;
  shell?: boolean;
  saved?: number;
  rush?: boolean;
  spring?: boolean;
  mirror?: boolean;
  blocking?: boolean;
  dropped?: boolean;
  aimBell?: boolean;
  friendBell?: boolean;
  snack?: boolean;
  demo?: boolean;
};

type Art = (key: string) => HTMLImageElement;
type Brush = CanvasRenderingContext2D;
const tau = Math.PI * 2;
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const arc = (t: number, a: number, b: number) =>
  Math.sin(Math.PI * progress(t, a, b));
const pulse = (t: number, a: number, b: number, c: number, d: number) =>
  ease(t, a, b) - ease(t, c, d);
let shell: HTMLImageElement | undefined;

const hinge = { x: 812, y: -117 };
const slope = -0.42;
const roadHinge = { x: 1276, y: -149 };
const roadLength = 211;
const bellStand = 576;
const bellDown = 548;
const stamp = 4.96;
const firstSpark = 0.64,
  sparkSpread = 0.11;
// Share the extension of each lunge and the last spark's arrival with
// the result banner. These are fractions of the motion, even in still mode.
export function rampContact(beat: RescueFrame["beat"], bonus = 2) {
  switch (beat) {
    case "pair":
    case "pounce":
      return 0.48;
    case "reply":
      return 0.52;
    case "rush":
      return 0.49;
    case "guard":
      return 0.8;
    case "refill":
      return firstSpark + (bonus > 1 ? sparkSpread : 0);
    default:
      return 0;
  }
}
export const guardOpen = (f: RescueFrame) =>
  f.beat === "guard" && !f.demo ? ease(f.u, rampContact(f.beat), 1) : 0;

// Use the same camera, cast and clock across contact. The panel slides off
// during the first 480 ms of the bounce. The cut to the full-size canvas
// happens in mid-flight, with the camera still looking at the whole party.
export function rampView(height: number, open: number, seconds: number) {
  const battleHeight = height * (0.52 / (0.52 + 0.48 * open));
  const k = Math.max(0.6, Math.min(battleHeight / 390, 1.15));
  const upright = ease(height, 860, 1600) * open;
  const follow = ease(seconds, 2.72, 4.52);
  const zoom = mix(
    1 - 0.1 * open + upright * 0.28,
    1.02 + upright * 0.45,
    follow,
  );
  const left = mix(48 * upright, mix(430, 727, upright), follow);
  const floor =
    height * mix(0.69 - upright * 0.04, 0.9 - upright * 0.25, follow);
  return { k, zoom, left, floor };
}

// Feet and shadows follow the deck's actual line, including the change in
// slope on a narrow screen. Keep the lowered horns on the far side of the
// wall until the ranger has braced it.
export function ramOnRamp(k: number, x: number, spread = 62 * k) {
  // As Brack straddles the hinge, one hoof stands on the landing
  // while the other is still on the ramp. Fit the pose to both.
  const deck = (at: number) =>
    hinge.y + Math.min(at - hinge.x, 0) * Math.tan(slope);
  const front = deck(x - spread);
  const rear = deck(x + spread);
  const y = (front + rear) / 2;
  const tilt = Math.atan((k * (rear - front)) / (2 * spread));
  return { y, tilt };
}

export function rebound(k: number, seconds: number) {
  const contact = 438 + k * 141;
  const first = progress(seconds, 0, 1.13);
  const second = progress(seconds, 1.13, 1.74);
  const x = mix(contact, hinge.x, first * (1.3 - 0.3 * first)) + second * 101;
  const height =
    101 * Math.sin(first * Math.PI) + 39 * Math.sin(second * Math.PI);
  return { x, height, contact, moving: first > 0 && second < 1 };
}

function star(c: Brush, x: number, y: number, size: number, cyan = false) {
  if (size <= 0) return;
  c.save();
  c.translate(x, y);
  c.scale(size, size);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, 2);
  g.addColorStop(0, "#ffffc4");
  g.addColorStop(0.4, cyan ? "#30fbff" : "#ffbd22");
  g.addColorStop(1, cyan ? "#31cffa00" : "#ff852100");
  c.fillStyle = g;
  c.fillRect(-2, -2, 4, 4);
  c.beginPath();
  for (let i = 0; i < 4; i++) {
    c.lineTo(0.25, 0.23);
    c.lineTo(0, 1.2);
    c.rotate(tau / 4);
  }
  c.fillStyle = "#ffffea";
  c.fill();
  c.restore();
}

function burst(
  c: Brush,
  x: number,
  y: number,
  p: number,
  radius = 80,
  cyan = false,
) {
  if (p <= 0 || p >= 1) return;
  c.save();
  c.translate(x, y);
  c.globalAlpha = 1 - p * p;
  for (let i = 0; i < 13; i++) {
    c.rotate(tau / 13);
    const d = radius * (i % 2 ? 0.9 : 0.7) * p;
    c.beginPath();
    c.moveTo(d, 0);
    c.lineTo(d + radius * 0.24, 0);
    c.strokeStyle = i % 2 ? "#fffcd5" : cyan ? "#39f8ff" : "#ffb525";
    c.lineWidth = 6 - 4 * p;
    c.lineCap = "round";
    c.stroke();
    if (i % 3 === 0) star(c, d + 32, 0, 8, cyan);
  }
  c.restore();
}

function shade(c: Brush, x: number, y: number, r: number) {
  c.save();
  c.translate(x, y);
  c.scale(r, r * 0.2);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
  g.addColorStop(0, "#3a1220bb");
  g.addColorStop(1, "#3e1d1400");
  c.fillStyle = g;
  c.fillRect(-1, -1, 2, 2);
  c.restore();
}

// A level floor anchors both aspect ratios. Let the taller view show more
// sky and the supports below the deck without moving a tap target sideways.
export function paintRescue(
  canvas: HTMLCanvasElement,
  art: Art,
  f: RescueFrame,
  ending?: EndingFrame,
) {
  const w = canvas.clientWidth,
    h = canvas.clientHeight;
  if (!w || !h) return;
  const ratio = Math.min(devicePixelRatio, 2, 2048 / Math.max(w, h));
  if (canvas.width !== Math.round(w * ratio))
    canvas.width = Math.round(w * ratio);
  if (canvas.height !== Math.round(h * ratio))
    canvas.height = Math.round(h * ratio);
  const c = canvas.getContext("2d", { alpha: false })!;
  const { beat, u, t } = f,
    hero = "hab"[f.skin] || "h";
  const height = (1200 * h) / w;
  const atWall = beat === "guard";
  const seconds = ending?.t ?? (atWall ? (u - 1) * 2.4 : -2.4);
  const open = guardOpen(f);
  const { k, zoom, left, floor } = rampView(height, open, seconds);
  const breath = Math.sin((atWall ? seconds : t) * 3) * 1.6;
  c.save();
  c.scale(canvas.width / 1200, canvas.width / 1200);
  c.translate(-left * zoom, floor);
  c.scale(zoom, zoom * k);
  c.imageSmoothingQuality = "high";

  // All poses stand on the point between their feet.
  function pose(
    id: string,
    x: number,
    y: number,
    size: number,
    flip = false,
    tilt = 0,
  ) {
    const img = art(id),
      width = (size * img.width) / img.height;
    c.save();
    c.translate(x, y);
    c.scale(k, 1);
    c.rotate(tilt);
    if (flip) c.scale(-1, 1);
    c.drawImage(img, -width / 2, -size, width, size);
    c.restore();
  }

  function pulley(x: number, y: number, r: number, angle: number) {
    c.save();
    c.translate(x, y);
    c.scale(k, 1);
    c.rotate(angle);
    c.drawImage(art("wheel"), -r, -r, 2 * r, 2 * r);
    c.restore();
  }

  // A brass and teal T-grip slides straight down a guide. The red ball
  // handle belongs to the bridge, high on the stone landing behind Brack.
  function hoist(
    x: number,
    y: number,
    scale: number,
    turn: number,
    pull: number,
    drop: number,
    passenger?: number,
  ) {
    c.save();
    c.translate(x, y);
    c.scale(scale, scale);
    const bar = art("ending/boards"),
      basket = art("basketlift");
    shade(c, 0, 0, 154);
    c.drawImage(art("ending/post"), -96, -222, 62, 221);
    c.drawImage(art("ending/post"), 58, -219, 62, 221);
    c.drawImage(bar, -137, -212, 415, 35);
    c.drawImage(art("ending/bearing"), -119, -49, 72, 56);
    c.drawImage(art("ending/bearing"), 50, -49, 72, 56);
    c.beginPath();
    c.moveTo(-5, -85);
    c.lineTo(86, -176);
    c.lineTo(248, -202);
    c.lineTo(248, drop - 151);
    for (const [lineWidth, color] of [
      [10, "#562315"],
      [7, "#ffcf6b"],
      [3, "#b2601a"],
    ] as const) {
      c.lineWidth = lineWidth;
      c.strokeStyle = color;
      c.stroke();
    }
    pulley(248, -184, 25, turn * 3);
    pulley(0, -96, 93, turn);
    // Rear loop, puppy, woven lip. Lower the empty basket before Crumb moves.
    c.drawImage(basket, 172, drop - 154, 152, 154);
    if (passenger !== undefined) {
      const jump = arc(passenger, 0, 1);
      const px = mix(428, 248, passenger),
        py = mix(104, drop - 40, passenger) - 111 * jump;
      if (passenger <= 0.01) shade(c, 428, 104, 64);
      pose(
        jump > 0.18 ? "opening/contact" : "pup",
        px,
        py,
        (jump > 0.18 ? 72 : 87) + breath,
        true,
        -jump * 0.1,
      );
      c.drawImage(basket, 0, 151, 269, 127, 172, drop - 70, 152, 70);
    }
    c.drawImage(art("ending/post"), -188, -114, 42, 113);
    c.drawImage(art("ending/bearing"), -202, -50, 77, 58);
    c.save();
    c.translate(-167, -90 + pull * 45);
    c.fillStyle = "#064652";
    c.strokeStyle = "#482014";
    c.lineWidth = 4;
    c.beginPath();
    c.roundRect(-55, -15, 110, 30, 12);
    c.fill();
    c.stroke();
    c.fillStyle = "#19bfc7";
    c.fillRect(-45, -11, 90, 8);
    c.fillStyle = "#fff8c8";
    c.fillRect(-40, -10, 80, 3);
    for (const side of [-1, 1]) {
      c.drawImage(art("wheel"), 94, 97, 84, 84, side * 46 - 18, -18, 36, 36);
    }
    c.restore();
    c.restore();
  }

  function lift() {
    const lowering =
      beat === "lift" ? 0 : beat === "lower" ? ease(u, 0, 0.52) : 1;
    const crank =
      beat === "power"
        ? ease(u, 0.08, 0.94)
        : ["handle", "hoist", "arms"].includes(beat)
          ? 1
          : 0;
    const lift = beat === "arms" ? 1 : beat === "hoist" ? u : 0;
    const pull = ease(lift, 0, 0.19),
      raise = ease(lift, 0.17, 0.55);
    const catchP = ease(lift, 0.54, 0.88);
    const boat = 88 * (lowering - raise);
    const load =
      beat === "lower" ? ease(u, 0.53, 0.94) : beat === "lift" ? 0 : 1;
    const reach = beat === "handle" || beat === "hoist";
    if (beat === "arms") {
      // Cut closer once he's safe, leaving the controls below the picture.
      c.translate(590, -78);
      c.scale(1.62, 1.62);
      c.translate(-365, 65);
    }
    c.drawImage(art("mill"), 0, -551, 1730, 1070);
    c.drawImage(art("ending/post"), 112, 39, 64, 211);
    c.drawImage(art("ending/post"), 703, 39, 64, 211);
    c.drawImage(art("ending/deck"), -190, -55, 1000, 121);
    c.drawImage(art("opening/ledge"), 912, 14, 253, 143);
    hoist(
      590,
      0,
      1,
      -lowering * 2 + crank * tau + raise * 4,
      pull,
      boat,
      lift <= 0.54 ? load : undefined,
    );
    if (crank > 0 && crank < 1) {
      for (let i = 0; i < 10; i++) {
        const a = (tau * i) / 10 + crank * tau;
        star(
          c,
          590 + Math.cos(a) * 73,
          -96 + Math.sin(a) * 73,
          13 * arc(crank, 0, 1),
        );
      }
      const count = f.bonus ?? 3;
      for (let i = 0; i < count; i++) {
        const offset = i / Math.max(1, count - 1);
        const p = progress(crank, 0.36 + offset * 0.18, 0.86 + offset * 0.14);
        star(
          c,
          mix(655, 838, p),
          mix(-105, -179, p) - 38 * Math.sin(p * Math.PI),
          18 * arc(p, 0, 1),
        );
      }
    }
    if (reach && pull < 1)
      star(c, 471, -106 + pull * 45, 17 + breath * 2, true);

    // Step away from the grip as the basket comes up. The catch and
    // close-up use the same mark, with room for the widest gauntlet.
    const hx = 335 - 55 * catchP,
      hy = 32 + 8 * arc(lift, 0.83, 1),
      caught = lift > 0.82;
    shade(c, hx, 35, 104);
    shade(c, 161, 43, 78);
    pose(f.starter, 161, 43, 110 - breath);
    const tall = 191 + breath;
    if (!caught) {
      const pulling = beat === "hoist" && lift < 0.47;
      pose(
        hero + (pulling ? 7 : 4),
        hx + 17 * (pulling ? 1 : 0),
        hy,
        tall,
        false,
        pulling ? -0.25 * (1 - pull) : 0,
      );
    }
    if (lift > 0.54 && !caught) {
      const a = arc(lift, 0.54, 0.86);
      pose(
        "opening/extend",
        mix(838, hx + 23, catchP),
        mix(-38, hy - 45, catchP) - a * 115,
        77,
        true,
        a * 0.11,
      );
    }
    if (caught) {
      c.save();
      c.translate(hx, hy);
      c.scale(tall / 190, tall / 190);
      const ranger = art(hero + "0");
      const half = ranger.width / 2;
      // Cut the two forearms from the front cel at the sleeves. Rotate
      // each in the same space so the puppy rests against the tunic.
      const body = new Path2D(
        "M-70 -198 H70 V-82 L24 -81 L22 -43 H70 V0 H-70 V-43 H-22 L-19 -78 H-70 Z",
      );
      const bracer = new Path2D("M24 -82 L65 -84 V-42 H22 Z");
      const hand = new Path2D("M-49 -78 H-19 L-20 -43 H-47 Z");
      function part(mask: Path2D, pivot = 0, bend = 0) {
        c.save();
        c.scale(k, 1);
        c.translate(pivot, -80);
        c.rotate(bend);
        c.translate(-pivot, 80);
        c.clip(mask);
        c.drawImage(ranger, -half, -190);
        c.restore();
      }
      part(body);
      pose("pup", 2, -30, 75, true, -0.08);
      part(bracer, 30, 0.61);
      part(hand, -24, -0.63);
      c.restore();
      burst(c, hx + 40, hy - 81, progress(lift, 0.82, 1), 141, true);
    }
  }

  // One wall, one sloping ramp to the landing and one level road from
  // there to the Hall steps. Both timbers turn about their own brass axle.
  function span(x: number, y: number, length: number, angle: number) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.scale(1, 1 - 0.52 * ease(angle, 0.05, 1.42));
    c.drawImage(art("ending/deck"), -length, -65, length + 15, 86);
    c.drawImage(art("ending/boards"), -length - 4, -10, length + 25, 42);
    c.restore();
    c.drawImage(art("ending/bearing"), x - 34, y - 18, 80, 72);
  }

  function approach() {
    // The wider stretch of river fits the lift between the mill and the
    // pier. Keep the Hall, landing and stairs together in the right crop.
    const cliff = art("ending/cliff");
    const top = Math.min(-714, -floor / (zoom * k));
    const bottom = Math.max(390, (height - floor) / (zoom * k));
    const bank = (src: number, sw: number, x: number, width: number) => {
      c.drawImage(cliff, src, 0, sw, 96, x, top, width, -610 - top);
      c.drawImage(cliff, src, 96, sw, 780, x, -610, width, 841);
      c.drawImage(cliff, src, 876, sw, 148, x, 231, width, bottom - 231);
    };
    bank(0, 512, 0, 775);
    bank(512, 1024, 774, 902);
    c.drawImage(art("ending/landing"), roadHinge.x - 49, -511, 235, 478);
    if (seconds > 4.4) {
      // The Keeper looks out only after the kick. The sill hides his paws.
      const look = ease(seconds, 4.4, 4.78);
      c.save();
      c.translate(1477, -482);
      c.globalAlpha = look;
      c.beginPath();
      c.roundRect(-33, -59, 66, 61, [30, 30, 3, 3]);
      c.strokeStyle = "#90502a";
      c.lineWidth = 8;
      c.stroke();
      c.strokeStyle = "#ffdb64";
      c.lineWidth = 3;
      c.stroke();
      c.clip();
      c.fillStyle = "#392145";
      c.fill();
      pose("f17", 7, 78 - 58 * look, 73);
      c.restore();
      burst(c, 1477, -511, progress(seconds, 4.4, 4.97), 65);
    }
    span(
      roadHinge.x,
      roadHinge.y,
      roadLength,
      mix(-0.15, 1.39, ending?.road ?? 0),
    );
    pose("lever", 984, -146, 76);
    c.save();
    c.beginPath();
    c.moveTo(0, -130);
    c.quadraticCurveTo(234, -154, 445, -87);
    // Carry the bank under both feet of the bell, even at tablet scale.
    c.quadraticCurveTo(696, -24, 697, 58);
    c.lineTo(682, 94);
    c.lineTo(695, 158);
    c.lineTo(661, bottom);
    c.lineTo(0, bottom);
    c.closePath();
    c.clip();
    c.drawImage(art("bridge"), 0, 382, 1000, 440, 0, -170, 703, 330);
    c.drawImage(art("bridge"), 0, 822, 1000, 202, 0, 160, 703, bottom - 160);
    c.restore();
    span(hinge.x, hinge.y, 343, mix(slope, Math.PI / 2, ending?.ramp ?? 0));
    c.drawImage(art("ending/deck"), -100, -123, 429, 56);
    hoist(112, -89, 0.56, 0.21, 1, 0);
  }

  // A swinging section of timber with brass straps, hinged along the
  // bottom edge. The top tips back into the ranger's braced glove.
  function wall(brace: number) {
    c.save();
    c.translate(436, 22);
    const tilt = -0.04 - 0.31 * brace;
    c.rotate(tilt);
    const half = 58 - 17 * brace,
      high = 104 + 56 * brace;
    c.drawImage(art("ramp"), -half, -high, half * 2, high);
    c.drawImage(art("ending/boards"), -half - 5, -high, half * 2 + 10, 16);
    c.drawImage(art("ending/boards"), -half - 5, -14, half * 2 + 10, 18);
    c.restore();
    c.drawImage(art("ending/bearing"), 395, -9, 69, 55);
  }

  function protect(x: number, y: number) {
    const p = progress(u, 0.51, 0.91);
    c.save();
    c.translate(x, y);
    c.globalAlpha = pulse(u, 0.18, 0.43, 0.72, 0.92);
    if (f.shell && !f.blocking) {
      // Use the same enamel as the pin case, even at the impact close-up.
      if (!shell) {
        shell = new Image();
        const svg = pinArt("shell").replace(
          "<svg ",
          '<svg xmlns="http://www.w3.org/2000/svg" width="192" height="192" ',
        );
        shell.src =
          "data:image/svg+xml;charset=UTF-8," + encodeURIComponent(svg);
      }
      if (shell.complete && shell.naturalWidth)
        c.drawImage(shell, -82, -48, 89, 89);
      for (const side of f.saved === 1 ? [0] : [-1, 1]) {
        c.save();
        c.translate(19 + p * 21, side * (35 + 28 * p));
        c.rotate(0.48 * p * side);
        pose("shield", 0, 27, 58);
        if (p > 0) {
          const crack = new Path2D("M-6 -27 L2 -7 L-5 -6 L6 20");
          c.lineWidth = 5;
          c.strokeStyle = "#29192b";
          c.stroke(crack);
          c.lineWidth = 2.5;
          c.strokeStyle = "#fffde2";
          c.stroke(crack);
        }
        c.restore();
      }
    } else pose(f.mirror ? "mirror" : "shield", 0, 53, 120);
    c.restore();
    burst(c, x + 29, y, p, 105, true);
  }

  function fight() {
    const pounce = beat === "pounce";
    const attack = beat === "pair" || pounce;
    const guard = beat === "guard",
      rush = beat === "rush",
      scrape = beat === "scrape";
    const reply = beat === "reply";
    const aiming = !!f.rush || guard || rush || scrape;
    const dropping = attack && f.dropped;
    const rangerBell = f.aimBell,
      buddyBell = f.friendBell;
    const bell = f.bell || dropping;
    const contact = rampContact(beat);
    const hit = attack ? pulse(u, 0.08, contact, 0.6, 0.98) : 0;
    const leap = attack ? arc(u, 0.05, 0.95) : 0;
    const sinceHit = Math.max(0, seconds + 0.48);
    const brace = guard ? ease(u, 0.12, 0.5) - ease(seconds, 0.12, 0.88) : 0;
    const crash = guard
      ? ease(u, 0.32, contact)
      : rush
        ? pulse(u, 0.14, contact, 0.59, 1)
        : 0;
    const spring = attack && f.spring && !bell;
    const threat = scrape ? ease(u, 0.04, 0.52) : aiming ? 1 : 0;
    const blow = reply ? pulse(u, 0.09, contact, 0.6, 0.98) : 0;
    const recoil =
      reply && !f.shell && !f.blocking ? arc(u, contact, 0.91) * 21 : 0;
    const react =
      attack && (!f.bell || (dropping && !rangerBell)) ? arc(u, 0.55, 0.93) : 0;

    approach();
    wall(brace);

    const bounce = rebound(k, f.demo ? 0 : sinceHit);
    const rake = scrape ? arc(u, 0.46, 0.94) : 0;
    const lungeStop = bounce.contact + 62;
    const uphill = 724 + threat * 75 + 12 * rake + 20 * react;
    const kick = ease(seconds, 2.88, 3.43);
    const stampBack = ease(seconds, 4.42, stamp);
    const turn = kick - stampBack;
    const brackX = guard
      ? mix(uphill, bounce.x, crash) + 36 * kick
      : mix(uphill, lungeStop, Math.max(blow, crash));
    const crouch = (scrape ? u > 0.4 : aiming) || blow > 0.21;
    const { y: ground, tilt } = ramOnRamp(k, brackX, (crouch ? 95 : 62) * k);
    const hop =
      bounce.height +
      arc(seconds, 2.88, 3.43) * 47 +
      arc(seconds, 4.42, stamp) * 34;
    const brackY = ground - hop;
    const running = crash > 0.06 && crash < 0.76;
    const windup =
      (seconds >= 1.55 && seconds < 1.91) ||
      (seconds >= 3.46 && seconds < 3.74);
    const strike =
      (seconds >= 1.91 && seconds < 2.23) ||
      (seconds >= 3.74 && seconds < 4.15);
    const lower = (crouch && seconds < 1.23) || seconds >= stamp;
    // At the hinge Brack touches down for a frame, then keeps galloping.
    const stride = running || hop > 12 || (guard && bounce.moving);
    const sprite = windup
      ? "opening/rear"
      : strike
        ? "opening/strike"
        : stride
          ? "opening/gallop"
          : lower
            ? "opening/drive"
            : "ram";
    const size = windup ? 194 : strike ? 175 : stride ? 159 : lower ? 167 : 193;
    c.save();
    c.translate(brackX, ground);
    c.scale(k, 1);
    c.rotate(tilt);
    shade(c, 0, 0, 140 - hop * 0.5);
    c.restore();
    pose(
      sprite,
      brackX,
      brackY,
      Math.min(size + breath, Math.max(130, floor / (zoom * k) + brackY - 9)),
      turn > 0.5,
      tilt + 0.08 * react - 0.04 * rake - (0.13 * hop) / 101,
    );
    if (ending) {
      burst(c, hinge.x, hinge.y, progress(seconds, 0.65, 0.96), 76);
      burst(c, hinge.x, hinge.y, progress(seconds, 1.91, 2.33), 94);
      burst(
        c,
        roadHinge.x - roadLength,
        -120,
        progress(seconds, 3.74, 4.24),
        102,
      );
      burst(c, roadHinge.x, roadHinge.y, progress(seconds, 4.61, 5.02), 75);
      burst(
        c,
        brackX - 91 * k,
        ground,
        progress(seconds, stamp, stamp + 0.43),
        58,
      );
    }
    if (scrape) {
      const p = progress(u, 0.48, 0.99);
      for (let i = 0; i < 11; i++) {
        const dx = ((i * 53) % 100) * p,
          dy = ((i * 37) % 40) * Math.sin(Math.PI * p);
        c.beginPath();
        c.arc(brackX - 89 + dx, brackY + 26 - dy, 1 + 10 * rake, 0, tau);
        c.fillStyle = "#ffdd9eac";
        c.fill();
      }
      burst(c, brackX - 103, brackY + 32, p, 63);
    }
    if (aiming && !guard && !rush) {
      // A bright scrape under his hoof, pointed at Crumb.
      for (let i = 0; i < 3; i++) {
        const x = brackX - 205 + 38 * i;
        c.lineWidth = 7;
        c.lineJoin = "round";
        c.strokeStyle = "#a23917";
        c.beginPath();
        const hoof = ramOnRamp(k, x).y;
        c.moveTo(x + 21, hoof - 11);
        c.lineTo(x, hoof + 12);
        c.lineTo(x + 30, hoof + 17);
        c.stroke();
        c.strokeStyle = "#ffcf32";
        c.lineWidth = 4;
        c.stroke();
      }
    }
    if (spring) pose("spring", 389, 44, 72);
    const hx =
      288 +
      hit * (f.snack ? 0 : rangerBell ? 160 : 284) +
      brace * 36 -
      blow * 13 -
      recoil;
    const hy =
      33 -
      hit * (f.snack ? 0 : 25) -
      (spring && !f.snack ? leap * 63 : pounce ? leap * 47 : 0);
    const waiting = f.active === "pup" || !f.active ? f.starter : "pup";
    shade(c, 157, 55, 78);
    pose(waiting, 157, 55, 109 - breath);
    shade(c, hx, 33 - hit * 25, 98);
    const reaching = (hit > 0.58 && !f.snack) || brace > 0.38;
    pose(
      hero + (reaching ? 7 : 12),
      hx,
      hy,
      175 + breath,
      false,
      0.08 * hit - 0.06 * brace,
    );
    if (f.snack && hit > 0) pose("berry", 347, -47, hit * 75);
    if (hit > 0.92 && !f.snack)
      burst(c, hx + 69, hy - 72, progress(u, 0.47, 0.76), 64);
    if (attack && bell && !dropping && (!rangerBell || !buddyBell)) {
      const locked = pulse(u, 0.34, 0.46, 0.64, 0.82);
      if (locked > 0) pose("shield", 626, -40, 106 * locked);
    }
    if (guard) {
      if (f.mirror && brace > 0)
        pose("mirror", 399, -13, 85 * brace, false, -0.4);
      burst(c, 446, -55, progress(sinceHit, 0, 0.47), 153, true);
    }

    const fall = dropping ? ease(u, 0.4, 0.88) : bell ? 0 : 1;
    const bx = mix(bellStand, bellDown, fall),
      by = mix(53, 79, fall) - arc(fall, 0, 1) * 14;
    shade(c, bx, mix(54, 91, fall), 91);
    pose("bell", bx, by, 121 - 52 * fall, false, -fall * 0.87);
    if (bell && f.bellHealth && (!dropping || u < contact)) {
      c.save();
      c.fillStyle = "#352440";
      c.fillRect(bx - 51, by - 144, 102, 18);
      c.fillStyle = "#ffcb44";
      c.fillRect(bx - 48, by - 141, 96 * f.bellHealth, 12);
      c.restore();
    }
    if (dropping) {
      burst(c, 542, 2, progress(u, 0.42, 0.72), 73);
      for (let i = 0; i < 5; i++) {
        const p = progress(u, 0.44, 0.94 + i * 0.013);
        star(
          c,
          556 + (i + 0.4) * 62 * p,
          2 + p * 87 - (55 - i * 7) * Math.sin(p * Math.PI),
          14 * arc(p, 0, 1),
        );
      }
    }
    const pet = f.active || "pup";
    const px =
      370 +
      hit * (buddyBell ? 119 : 184) -
      crash * 28 * (1 - ease(seconds, 0, 0.72));
    const py = 73 - (buddyBell ? 42 : 88) * leap;
    shade(c, px, 73, 76 - 24 * leap);
    const jumping = leap > 0.34;
    const poseId =
      pet === "pup"
        ? jumping
          ? "opening/extend"
          : "opening/smile"
        : (jumping ? "run" : "") + pet;
    pose(
      poseId,
      px,
      py,
      (jumping && pet === "pup" ? 70 : 93) - breath,
      false,
      jumping ? -0.2 + 0.35 * u : 0,
    );
    if (reply || rush) {
      if (f.shell || f.blocking) protect(496, -47);
      else burst(c, 497, -44, progress(u, contact, 0.84));
    }
    if (beat === "refill") {
      const count = f.bonus ?? 2;
      for (let i = 0; i < count; i++) {
        const offset = (sparkSpread * i) / Math.max(1, count - 1);
        const p = progress(u, 0.05 + offset, firstSpark + offset);
        star(
          c,
          mix(bellDown, f.mirror ? 335 : 633, p),
          mix(31, -87, p) - 63 * Math.sin(p * Math.PI),
          22 * arc(p, 0, 1),
          f.mirror,
        );
        burst(
          c,
          f.mirror ? 335 : 633,
          -87,
          progress(u, firstSpark + offset, 0.88 + offset),
          67,
          f.mirror,
        );
      }
    }
  }

  if (
    ["lift", "lower", "basket", "power", "handle", "hoist", "arms"].includes(
      beat,
    )
  )
    lift();
  else fight();
  c.restore();
}

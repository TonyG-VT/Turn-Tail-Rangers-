import {
  boardPoint,
  clack,
  ease,
  hinge,
  landing,
  progress,
  radians,
  span,
  type OpeningFrame,
} from "./opening";

export const cels = [
  "gallop",
  "rear",
  "strike",
  "drive",
  "bow",
  "smile",
  "inhale",
  "woof",
  "settle",
  "bark",
  "bounce",
  "contact",
  "tuck",
  "spring",
  "brake",
  "skid",
  "reach",
  "fall",
  "land",
  "chin",
  "alert",
  "elbows",
  "tuckIn",
  "pushUp",
  "gather",
  "look",
  "hesitate",
  "paw",
  "watch",
  "rise",
  "call",
  "lean",
  "ledge",
] as const;
type Cel = (typeof cels)[number];
type Picture =
  | Cel
  | "backpup"
  | "pup"
  | "runpup"
  | "parent"
  | "ram"
  | "ramup"
  | "ramcharge"
  | "lever"
  | "beam"
  | "wheel"
  | "mill"
  | "bridge";
type ImageSource = (name: string) => HTMLImageElement;
const pulse = (t: number, a: number, b: number) =>
  Math.sin(Math.PI * progress(t, a, b));

// Cut-out joints, in fractions of a trimmed cel. Only the tail or the tip
// of the ear turns about its root. Feet and the silhouette of the face stay put.
const wagging = [
  0.18,
  0.32,
  "M0 0 H.44 V.16 L.315 .17 L.252 .30 L.13 .385 H0 Z",
] as const;
const joints = {
  smile: wagging,
  inhale: wagging,
  woof: wagging,
  settle: wagging,
  bark: wagging,
  bow: [0.17, 0.32, "M0 0 H.42 V.22 L.27 .27 L.10 .41 H0 Z"],
  watch: [0.74, 0.8, "M.67 .46 H1 V1 H.74 L.71 .78 L.61 .62 Z"],
  paw: [0.34, 0.322, "M0 .13 L.28 .15 L.34 .28 L.295 .45 L.18 .49 H0 Z"],
} as const;

export class OpeningStage {
  private c: CanvasRenderingContext2D;
  private soft?: HTMLCanvasElement;
  constructor(
    canvas: HTMLCanvasElement,
    private source: ImageSource,
  ) {
    this.c = canvas.getContext("2d", { alpha: false })!;
  }
  private closeup() {
    if (this.soft) return this.soft;
    // Filter only for the last shot. The ledge and actors stay sharp.
    this.soft = document.createElement("canvas");
    this.soft.width = 1536;
    this.soft.height = 1024;
    const bg = this.soft.getContext("2d")!;
    bg.filter = "blur(1px)";
    bg.drawImage(this.art("bridge"), 0, 0);
    return this.soft;
  }
  private art(name: Picture) {
    return this.source(
      (cels as readonly string[]).includes(name) ? "opening/" + name : name,
    );
  }
  private sprite(
    name: Picture,
    x: number,
    y: number,
    width: number,
    angle = 0,
    joint = 0,
  ) {
    const c = this.c,
      im = this.art(name);
    const height = (im.height * Math.abs(width)) / im.width;
    c.save();
    c.translate(x, y);
    c.rotate(radians(angle));
    if (width < 0) c.scale(-1, 1);
    width = Math.abs(width);
    c.translate(-width / 2, -height);
    const draw = () => c.drawImage(im, 0, 0, width, height);
    if (joint && name in joints) {
      const [u, v, outline] = joints[name as keyof typeof joints];
      const part = new Path2D();
      part.addPath(new Path2D(outline), new DOMMatrix().scale(width, height));
      // Cover the join under the moving part so a sweep never reveals
      // the background through the base of the tail or ear.
      const rest = new Path2D(part);
      rest.rect(-1, -1, width + 2, height + 2);
      c.save();
      c.clip(rest, "evenodd");
      draw();
      c.restore();
      c.save();
      c.beginPath();
      c.arc(
        u * width,
        v * height,
        width * (name === "watch" ? 0.215 : 0.119),
        0,
        Math.PI * 2,
      );
      c.clip();
      draw();
      c.restore();
      c.translate(u * width, v * height);
      c.rotate(radians(joint));
      c.translate(-u * width, -v * height);
      c.clip(part);
    }
    draw();
    c.restore();
  }
  private shadow(
    x: number,
    y: number,
    w: number,
    h: number,
    alpha = 0.65,
    angle = 0,
  ) {
    const c = this.c;
    c.save();
    c.translate(x, y);
    c.rotate(radians(angle));
    c.scale(w, h);
    const color = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    color.addColorStop(0, "#32172b");
    color.addColorStop(0.55, "#371c2399");
    color.addColorStop(1, "#35162100");
    c.globalAlpha = alpha;
    c.fillStyle = color;
    c.fillRect(-1, -1, 2, 2);
    c.restore();
  }
  private river(t: number) {
    const c = this.c;
    for (let i = 0; i < 42; i++) {
      const phase = (t * 0.58 + i * 0.347) % 1;
      const x = 1039 + ((i * 71) % 202);
      const y = 336 + ((i * 61) % 417) + phase * 15;
      const w = (1 - Math.cos(phase * 2 * Math.PI)) * 3;
      c.fillStyle = "rgba(238,255,238,.73)";
      c.beginPath();
      c.ellipse(x, y, w, w * 0.145, -0.14, 0, Math.PI * 2);
      c.fill();
    }
    this.shadow(1094, 724, 183, 45, 0.6, -6);
    this.sprite("ledge", 1091, 736, 314);
    // Lay the bank's flowers back over the join at the base of the pier.
    c.save();
    c.clip(
      new Path2D(
        "M873 608 L927 608 L938 631 Q955 642 963 664 L976 679 Q990 688 985 696 L991 706 Q1001 713 994 721 L1004 754 H873 Z",
      ),
    );
    c.drawImage(this.art("bridge"), 870, 600, 140, 160, 870, 600, 140, 160);
    c.restore();
  }

  private bridge(degrees: number) {
    const c = this.c,
      a = -radians(degrees);
    const mill = this.art("mill");
    const bolt = (x: number, y: number, r: number) => {
      c.beginPath();
      c.arc(x, y, r, 0, 2 * Math.PI);
      c.fillStyle = "#ffc56a";
      c.fill();
      c.strokeStyle = "#532616";
      c.lineWidth = 1.5;
      c.stroke();
      c.beginPath();
      c.arc(x - 0.6, y - 0.9, r * 0.48, 0, 2 * Math.PI);
      c.fillStyle = "#fff2ad";
      c.fill();
    };
    // This is an oblique projection. The span rotates on the near pin
    // while the depth of the walkway projects vertically, like the far bank.
    const d = span / 14;
    c.save();
    c.translate(hinge.x, hinge.y);
    c.save();
    c.transform(Math.cos(a), Math.sin(a), 0, 1, 0, 0);
    c.fillStyle = "#48231b";
    c.fillRect(-1, -61, span + 2, 62);
    for (let i = 0; i < 14; i++) {
      c.save();
      c.translate(i * d, -1);
      c.rotate(-Math.PI / 2);
      c.drawImage(mill, 297, 473 + (i % 6) * 12, 53, 22, 0, 0, 58, d);
      const light = c.createLinearGradient(0, 0, 58, 0);
      light.addColorStop(0, "#69260975");
      light.addColorStop(0.19, "#ed862028");
      light.addColorStop(0.86, "#ffc56e44");
      light.addColorStop(1, "#ffcf70a8");
      c.fillStyle = light;
      c.fillRect(0, 0, 58, d);
      c.strokeStyle = "#6b321a";
      c.lineWidth = 1.6;
      c.strokeRect(0, 0, 58, d);
      c.fillStyle = "#ffdf96";
      c.fillRect(1, 1, 56, 1.4);
      c.fillStyle = "#47211b";
      for (const x of [8, 50]) {
        c.beginPath();
        c.arc(x, d / 2, 1.85, 0, 2 * Math.PI);
        c.fill();
      }
      c.restore();
    }
    c.restore();
    c.rotate(a);
    c.fillStyle = "#47211b";
    c.fillRect(-3, -7, span + 6, 31);
    for (let i = 0; i < 4; i++)
      c.drawImage(
        mill,
        287,
        410 + i * 24,
        77,
        24,
        (i * span) / 4,
        -5,
        span / 4,
        27,
      );
    c.fillStyle = "#ffce80";
    c.fillRect(0, -5, span, 3);
    for (const i of [0, 1, 3, 4]) {
      const x = (span * i) / 4;
      const metal = c.createLinearGradient(0, -7, 0, 26);
      metal.addColorStop(0, "#ffd777");
      metal.addColorStop(0.45, "#a7511a");
      metal.addColorStop(1, "#fbc762");
      c.fillStyle = metal;
      c.strokeStyle = "#512312";
      c.beginPath();
      c.roundRect(x - 7, -7, 14, 33, 2);
      c.fill();
      c.stroke();
      bolt(x, -1, 2.6);
      bolt(x, 19, 2.6);
    }
    this.sprite("beam", span / 2, 29, 95);
    c.restore();
    for (let i = 0; i <= 4; i++) {
      const { x, y } = boardPoint(degrees, (i * span) / 4, 57);
      c.fillStyle = "#64351d";
      c.fillRect(x - 4, y - 16, 8, 18);
      c.fillStyle = "#b56a30";
      c.fillRect(x - 2, y - 16, 3, 17);
      bolt(x, y - 16, 4.6);
    }
    c.save();
    c.beginPath();
    c.arc(hinge.x, hinge.y, 16, 0, Math.PI * 2);
    c.clip();
    c.drawImage(
      this.art("wheel"),
      94,
      97,
      84,
      84,
      hinge.x - 16,
      hinge.y - 16,
      32,
      32,
    );
    c.restore();
  }

  private mother(t: number) {
    const lean = ease(t, 7.05, 7.63),
      y = 551;
    const x = 1376 - 19 * lean;
    this.shadow(x, y - 5, 77, 16);
    this.shadow(x - 18, y - 3, 48, 6);
    if (t < 7.18) {
      if (t > 3.1 && t < 3.76)
        this.sprite("parent", x, y, 117, 3 * pulse(t, 3.1, 3.76));
      else this.sprite("watch", x, y, 110, 0, 6 * Math.sin((t - 2) * 4));
    } else if (t < 7.51) {
      this.sprite("rise", x, y, 141, 5 * pulse(t, 7.18, 7.51));
    } else {
      const call = pulse(t, 8.46, 9.14) + pulse(t, 12.75, 13.42);
      const dip = pulse(t, 13.55, 15.8);
      this.sprite(
        call > 0.15 ? "call" : "lean",
        x,
        y,
        148,
        3 * call - 2 * dip,
        0,
      );
    }
  }

  private brack(t: number, lever: number) {
    const c = this.c;
    // The ram enters from the left on the insert, rears, drives his
    // horns through the arc of the handle, then plants all four hooves.
    const approach = ease(t, 4.26, 4.98);
    const windup = ease(t, 5.03, 5.7);
    const thrust = ease(t, 5.72, 6.04);
    const recoil = ease(t, 6.31, 6.95);
    const x = 540 + 169 * approach - 19 * windup + 61 * thrust - 6 * recoil;
    const y = 525 + 9 * lever - 16 * recoil;
    this.shadow(x, y - 4, 123, 22, 0.83);
    if (t < 4.93) {
      this.sprite(
        "gallop",
        x,
        y - 12 * pulse(t, 4.4, 4.93),
        -242,
        4 * pulse(t, 4.48, 4.93),
      );
    } else if (t < 5.06 || t >= 6.86) {
      this.sprite("ram", x, y, -178);
    } else if (t < 5.24 || (t >= 5.75 && t < 5.9)) {
      this.sprite("rear", x + 5, y, -207, -3 * pulse(t, 5.06, 5.24));
    } else if (t < 5.75) {
      this.sprite("ramup", x + 13, y, -202, 3 - 7 * pulse(t, 5.24, 5.75));
    } else if (t < 6.01 || t >= 6.68) {
      this.sprite("strike", x, y, -234, -2 + 5 * pulse(t, 5.9, 6.01));
    } else if (t < 6.12 || t >= 6.55) {
      this.sprite("ramcharge", x, y, -244, -10 + 10 * lever);
    } else {
      this.sprite(
        "drive",
        x,
        y,
        -244,
        -6 * (1 - lever) + 1.6 * pulse(t, 6.25, 6.46),
      );
    }
    // Retain the game's brass housing. The handle turns independently
    // about the slot. Its original rest angle is 25 degrees past vertical.
    this.shadow(909, 516, 57, 11);
    c.save();
    c.translate(909, 465);
    c.scale(0.44, 0.44);
    const im = this.art("lever");
    // Use the intact left rim on both sides of the upper housing.
    // The axle covers the original shaft, leaving its wheat crest intact.
    c.drawImage(im, 0, 155, 180, 123, -90, 0, 180, 123);
    for (const side of [1, -1]) {
      c.save();
      c.scale(side, 1);
      c.drawImage(im, 0, 99, 75, 57, -90, -56, 75, 57);
      c.drawImage(im, 65, 99, 10, 57, -15.6, -56, 16, 57);
      c.restore();
    }
    c.beginPath();
    c.roundRect(-58, -32, 116, 98, 20);
    const recess = c.createLinearGradient(0, -32, 0, 66);
    recess.addColorStop(0, "#381c15");
    recess.addColorStop(1, "#754227");
    c.fillStyle = recess;
    c.fill();
    c.strokeStyle = "#efae57";
    c.lineWidth = 2;
    c.stroke();
    const hub = () => {
      c.save();
      c.beginPath();
      c.arc(0, 0, 29, 0, Math.PI * 2);
      c.clip();
      c.drawImage(this.art("wheel"), 94, 97, 84, 84, -29, -29, 58, 58);
      c.restore();
    };
    c.save();
    c.rotate(radians(-65 - 67 * lever - 2 * pulse(t, clack, 6.39)));
    const handle = new Path2D("M-4 -4 L22 -81 Q35 -73 47 -73 L18 -4 Z");
    handle.moveTo(98, -113);
    handle.arc(55, -113, 43, 0, Math.PI * 2);
    c.clip(handle);
    c.drawImage(im, -81, -155);
    c.restore();
    hub();
    c.restore();
    const hit = pulse(t, 6.19, 6.45);
    if (hit > 0) {
      c.save();
      c.translate(857, 481);
      const light = c.createRadialGradient(0, 0, 0, 0, 0, 42 * hit);
      light.addColorStop(0, "#fffce2d0");
      light.addColorStop(1, "#ffac2800");
      c.fillStyle = light;
      c.fillRect(-44, -44, 88, 88);
      c.restore();
    }
  }

  private puppy(frame: OpeningFrame) {
    const { t, crumb, lift } = frame;
    if (t < 2) {
      const bark = pulse(t, 0.2, 0.7);
      const scuff = pulse(t, 1.17, 1.38) + pulse(t, 1.46, 1.68);
      const launch = progress(t, 1.69, 2) ** 2;
      const x = 722 + 2 * scuff + 2 * bark + 16 * launch;
      this.shadow(x, 562, 65, 12);
      this.shadow(x - 46, 563, 14, 4, 0.63);
      this.shadow(x + 41, 562, 14, 4, 0.64);
      this.shadow(x + 18, 565, 25, 5, 0.7);
      // Leave a short, clear silhouette between the title and the bark.
      let name: Cel = "bow";
      if (t >= 0.2 && t < 1.06) {
        name = "smile";
        if (t >= 0.26 && t < 0.32) name = "inhale";
        if (t >= 0.32 && t < 0.73) name = "woof";
        if (t >= 0.41 && t < 0.61) name = "bark";
        if (t >= 0.73 && t < 0.87) name = "settle";
      }
      const wag = 13 * Math.sin(4 * Math.PI * progress(t, 0.2, 1.69));
      this.sprite(
        name,
        x,
        567 - 10 * launch,
        113,
        -2 * bark + 2 * scuff - 6 * launch,
        wag,
      );
    } else if (t < 4.83) {
      // One bound per 600 ms. Contact, gather, push and flight share
      // one stride phase, with contacts at 2.2, 2.8, 3.4, 4.0 and 4.6.
      const phase = ((t - 1.6) / 0.6) % 1;
      const x = 722 + (t - 1.8) * 144;
      const y = 567 - 17 * ease(t, 1.8, 3.35);
      const flight = progress(phase, 0.36, 1);
      const height = 4 * flight * (1 - flight) * 27;
      this.shadow(x, y - 3, 63, 9, 0.77 - height * 0.014);
      const [pose, width]: [Picture, number] =
        t < 2.08
          ? ["bounce", 95]
          : phase < 0.13
            ? ["contact", 117]
            : phase < 0.29
              ? ["tuck", 104]
              : phase < 0.48
                ? ["spring", 105]
                : phase < 0.89
                  ? ["runpup", 118]
                  : ["contact", 117];
      this.sprite(pose, x, y - height, width, height ? 12 * flight - 6 : 0);
    } else if (t < 10) {
      const skid = ease(t, 7.46, 8.36);
      const slip = ease(t, 8.56, 9.17);
      const drop = progress(t, 9, 10);
      if (t < 9)
        this.shadow(crumb.x, crumb.y - 2, 52, 8, 0.65 * (1 - slip), -lift);
      if (t > 9) this.shadow(landing.x, landing.y, 65, 11, 0.75 * drop);
      if (t < 7.53) {
        this.sprite("brake", crumb.x, crumb.y, 117, -lift);
      } else if (t < 8.68) {
        this.sprite(
          "skid",
          crumb.x,
          crumb.y,
          91,
          -lift + 23 * skid + 4 * pulse(t, 7.55, 7.83),
        );
      } else if (t < 9.22) {
        this.sprite("reach", crumb.x + 7, crumb.y, 110, -15 + 38 * slip);
      } else {
        this.sprite(
          "fall",
          crumb.x,
          crumb.y,
          105,
          -13 + 22 * pulse(t, 9.22, 10),
        );
      }
    } else {
      const { x, y } = landing;
      const up = ease(t, 10.97, 12.19);
      this.shadow(x, y - 4, 79 - 25 * up, 12, 0.83);
      this.shadow(x + 14, y - 2, 45 - 16 * up, 5, 0.75);
      if (t < 11.16) this.shadow(x - 49, y - 8, 23, 6, 0.6);
      if (t < 10.34) {
        this.sprite("land", x, y, 137, 2 * pulse(t, 10, 10.3));
      } else if (t < 10.49) {
        this.sprite("chin", x, y, 136);
      } else if (t < 10.93) {
        this.sprite("alert", x, y, 133, -3 * pulse(t, 10.49, 10.93));
      } else if (t < 11.08) {
        this.sprite("elbows", x, y, 129);
      } else if (t < 11.26) {
        this.sprite("tuckIn", x - 2, y, 118, 2 * pulse(t, 11.08, 11.26));
      } else if (t < 11.42) {
        this.sprite("pushUp", x - 3, y, 113);
      } else if (t < 12.1) {
        this.sprite("gather", x - 4, y, 112, -4 * pulse(t, 11.42, 11.79));
      } else if (t < 16) {
        const turn = ease(t, 13.18, 14.39);
        // Look back at the wall, then towards Mom, on the wide cut.
        if (t >= 13 && t < 13.88) this.sprite("pup", x, y, -78, 4 - 6 * turn);
        else if (t >= 13.88 && t < 14.1) this.sprite("backpup", x, y, 78);
        else if (t >= 14.1) this.sprite("pup", x, y, 78, -3 * (1 - turn));
        else this.sprite("look", x, y, 86);
      } else if (t < 16.8) {
        this.sprite("look", x, y, 86, -1.5 * pulse(t, 16, 16.8));
      } else if (t < 17.34) {
        this.sprite("hesitate", x, y, 86, 1.2 * pulse(t, 16.8, 17.34));
      } else {
        const twitch = pulse(t, 18.02, 18.24) - 0.55 * pulse(t, 18.24, 18.48);
        this.sprite(
          "paw",
          x,
          y,
          86,
          -1.6 * pulse(t, 17.34, 17.85),
          -6 * twitch,
        );
      }
    }
  }

  paint(frame: OpeningFrame) {
    const c = this.c,
      { view, t, lever, lift } = frame;
    const scale = c.canvas.width / view.width;
    c.setTransform(scale, 0, 0, scale, -view.x * scale, -view.y * scale);
    c.imageSmoothingEnabled = true;
    c.drawImage(frame.shot === 7 ? this.closeup() : this.art("bridge"), 0, 0);
    if (frame.shot !== 0) {
      this.river(t);
      this.bridge(lift);
      this.mother(t);
      this.brack(t, lever);
    }
    this.puppy(frame);
  }
}

import {
  boardPoint,
  stageView,
  release,
  impact,
  stride,
  ease,
  hinge,
  landing,
  progress,
  radians,
  span,
  type OpeningFrame,
} from "./opening";

import { brackCels, drawBrack } from "./openingBrack";

export const cels = [
  ...brackCels,
  "ledge",
  "bow",
  "smile",
  "inhale",
  "woof",
  "settle",
  "bark",
  "spring",
  "plant",
  "pass",
  "coil",
  "extend",
  "brake",
  "slide",
  "scrabble",
  "drop",
  "catch",
  "land",
  "awake",
  "chinUp",
  "peek",
  "prop",
  "liftChin",
  "raise",
  "straighten",
  "brace",
  "press",
  "fold",
  "kneel",
  "sit",
  "look",
  "appeal",
  "listen",
  "offer",
  "cheek",
  "watch",
  "alarm",
  "step",
  "follow",
  "highCall",
  "call",
  "stoop",
  "lean",
] as const;
type Cel = (typeof cels)[number];
type Picture = Cel | "parent" | "runpup" | "beam" | "wheel" | "mill" | "bridge";
type ImageSource = (name: string) => HTMLImageElement;
const pulse = (t: number, a: number, b: number) =>
  Math.sin(Math.PI * progress(t, a, b));

// The cut follows the dark back seam. The tail swings BEHIND the rump,
// with overlap only at the root. Include the full white tip at every angle.
const tails = {
  bow: [0.17, 0.31, "M-.1 -.1 H.44 V.23 L.24 .255 Q.15 .29 .10 .377 H-.1Z"],
  smile: [0.18, 0.32, "M-.1 -.1 H.46 V.22 L.27 .266 Q.17 .308 .105 .387 H-.1Z"],
  bark: [0.17, 0.345, "M-.1 -.1 H.44 V.21 L.24 .29 Q.15 .32 .10 .39 H-.1Z"],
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
  // Register each painting to a measured foot, instead of centering
  // paintings of different shapes on a moving rectangle.
  private sprite(
    name: Picture,
    x: number,
    y: number,
    width: number,
    angle = 0,
    anchor = 0.5,
    wag = 0,
  ) {
    const c = this.c,
      im = this.art(name);
    const height = (im.height * width) / im.width;
    c.save();
    c.translate(x, y);
    c.rotate(radians(angle));
    c.translate(-anchor * width, -height);
    const draw = () => c.drawImage(im, 0, 0, width, height);
    if (wag) {
      const [u, v, outline] =
        name === "bow" ? tails.bow : name === "bark" ? tails.bark : tails.smile;
      const part = new Path2D();
      part.addPath(new Path2D(outline), new DOMMatrix().scale(width, height));
      const rest = new Path2D(part);
      rest.rect(-width, -height, 3 * width, 3 * height);
      c.save();
      c.translate(u * width, v * height);
      c.rotate(radians(wag));
      c.translate(-u * width, -v * height);
      part.moveTo((u + 0.09) * width, v * height);
      part.arc(u * width, v * height, width * 0.09, 0, 2 * Math.PI);
      c.clip(part);
      draw();
      c.restore();
      c.clip(rest, "evenodd");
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
    this.sprite("beam", span * 0.76, 29, 95);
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

  // The lower planks end in an open loading edge above the shelf. Only
  // the upper section has a raised rail. Paint that in FRONT of the paws.
  private rail(lift: number) {
    const c = this.c;
    c.save();
    c.translate(hinge.x, hinge.y);
    c.rotate(-radians(lift));
    const start = 207;
    c.fillStyle = "#4c2518";
    c.fillRect(start, -19, span - start, 14);
    c.fillStyle = "#bd7132";
    c.fillRect(start, -17, span - start, 10);
    c.fillStyle = "#ffd48c";
    c.fillRect(start, -17, span - start, 3);
    for (const x of [start, span]) {
      c.fillStyle = "#4e261b";
      c.fillRect(x - 4, -22, 9, 26);
      c.fillStyle = "#d38c3e";
      c.fillRect(x - 2, -20, 5, 23);
      c.fillStyle = "#ffda78";
      c.beginPath();
      c.arc(x, -19, 4, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();
  }

  private mother(t: number) {
    const lean = ease(t, 6.32, 7.16);
    const x = 1349 - 26 * lean,
      y = 554;
    this.shadow(1374 - 14 * lean, y - 5, 80, 16);
    this.shadow(x, y - 3, 41, 7);
    if (t < 6.27) {
      const bark = pulse(t, 3.1, 3.76);
      this.sprite(
        bark > 0.1 ? "parent" : "watch",
        x,
        y,
        bark > 0.1 ? 119 : 112,
        3 * bark,
        0.258,
      );
    } else if (t < 6.54) {
      this.sprite("alarm", x, y, 116, -3 * pulse(t, 6.27, 6.54), 0.265);
    } else if (t < 7.14) {
      this.sprite("step", x, y, 137, -4 * lean, 0.367);
    } else {
      const lookDown = ease(t, 9.32, 9.98);
      const call = pulse(t, 8.47, 8.91) + pulse(t, 12.79, 13.29);
      const angle =
        2 * pulse(t, 7.15, 8.14) -
        3 * lookDown +
        3 * ease(t, 9.9, 10.24) -
        2 * pulse(t, 13.55, 15.8);
      const name =
        call > 0.1
          ? t < 9
            ? "highCall"
            : "call"
          : t < 9.53
            ? "follow"
            : t < 9.78
              ? "lean"
              : "stoop";
      this.sprite(
        name,
        x,
        y,
        148,
        angle + 3 * call,
        name === "call" ? 0.416 : 0.38,
      );
    }
  }

  private bow(t: number) {
    const bark = pulse(t, 0.19, 0.67);
    const scratch = pulse(t, 1.115, 1.31) + pulse(t, 1.405, 1.6);
    const x = 722;
    this.shadow(x, 563, 66, 12);
    this.shadow(x - 46, 563, 14, 4, 0.63);
    this.shadow(x + 18, 565, 25, 5, 0.7);
    const name =
      t > 1.7
        ? "smile"
        : t < 0.16 || t >= 0.99
          ? "bow"
          : t < 0.22
            ? "smile"
            : t < 0.28
              ? "inhale"
              : t < 0.37
                ? "woof"
                : t < 0.56
                  ? "bark"
                  : t < 0.68
                    ? "woof"
                    : t < 0.82
                      ? "settle"
                      : "smile";
    const wag = 13 * Math.sin((4 * Math.PI * t) / 1.8);
    this.sprite(
      name,
      x - 46,
      567,
      113,
      -1.2 * bark - 1.05 * scratch,
      0.091,
      wag,
    );
  }

  private run(t: number) {
    const { beat, dt, phase, air, fore, hind, floor } = stride(t);
    const x = fore - 34 + (dt * 94) / 0.6;
    this.shadow(x, floor - 3, 65, 10, 0.8 - 0.37 * air);
    if (dt < 0.22) {
      // Front toes stay over the same two boards while the shoulder
      // comes forward. Let the hind pair swing under on the passing cel.
      if (dt < 0.099)
        this.sprite(
          "plant",
          fore,
          floor,
          125,
          5 * progress(dt, 0, 0.099),
          0.76,
        );
      else
        this.sprite(
          "pass",
          fore,
          floor,
          118,
          -4 + 7 * progress(dt, 0.099, 0.22),
          0.573,
        );
    } else if (dt < 0.38) {
      const load = ease(dt, 0.22, 0.308);
      if (dt < 0.3) this.sprite("coil", hind, floor, 107, 3 * load, 0.154);
      else if (dt < 0.347) this.sprite("spring", hind, floor, 104, 1, 0.189);
      else this.sprite("extend", hind, floor, 128, -2, 0.06);
    } else {
      const y = floor - 19 * air - (beat < 2 ? 4 * phase : 0);
      const pose = phase < 0.32 ? "extend" : phase < 0.79 ? "runpup" : "plant";
      this.sprite(
        pose,
        hind + 56 + (39 + (beat === -1 ? 13 : 0)) * phase,
        y,
        125,
        -4 + 8 * phase,
      );
    }
  }

  private slip({ t, lift, crumb: { x, y } }: OpeningFrame) {
    if (t < release) {
      const catchPaw =
        pulse(t, 7.15, 7.49) +
        pulse(t, 7.77, 8.08) +
        pulse(t, 8.36, 8.63) +
        pulse(t, 8.77, 9.05);
      this.shadow(x, y - 2, 61, 9, 0.68, -lift);
      if (t < 7.15) this.sprite("brake", x, y, 122, -lift);
      else {
        const claw = catchPaw > 0.42;
        this.sprite(
          claw ? "scrabble" : "slide",
          x,
          y,
          claw ? 143 : 136,
          -lift + 2 * catchPaw,
        );
      }
      return;
    }
    const f = progress(t, release, impact);
    this.shadow(landing.x, landing.y, 61 + 11 * f, 11, 0.75 * f * f);
    // Roll off the open edge, then let gravity carry the paws into
    // the same point on the stone as the compression drawing.
    this.sprite(
      f < 0.12 ? "slide" : "drop",
      x,
      y,
      f < 0.12 ? 136 : 116,
      -lift * (1 - ease(f, 0, 0.53)) + 6 * pulse(f, 0.46, 1),
    );
  }

  private ledge(t: number) {
    const { x, y } = landing;
    const up = ease(t, 10.76, 12.12);
    this.shadow(x, y - 4, 76 - 16 * up, 12, 0.83);
    this.shadow(x + 13, y - 2, 46 - 11 * up, 5, 0.75);
    const age = t - impact;
    if (age < 0.5) {
      const p = age / 0.5;
      const c = this.c;
      c.save();
      for (let i = 0; i < 12; i++) {
        const sign = i % 2 ? 1 : -1;
        const px = x + sign * (26 + i * 2 + (21 + i) * Math.sqrt(p));
        const py = y - 3 - p * (8 + (i % 4) * 5);
        c.globalAlpha = (1 - p) ** 2 * 0.8;
        c.fillStyle = i % 3 ? "#ffe6af" : "#dfa85d";
        c.beginPath();
        c.arc(px, py, (2 + (i % 4)) * (1 + p * 1.3), 0, Math.PI * 2);
        c.fill();
      }
      c.restore();
    }
    // All the recovery and seated poses register on the near front
    // foot. Only the far front foot leaves the ground to reach.
    const toe = x + 16;
    if (age < 0.066) this.sprite("catch", toe, y, 127, 0, 0.6);
    else if (age < 0.134) this.sprite("slide", toe, y, 138, 0, 0.695);
    else if (age < 0.27) this.sprite("land", toe, y, 139, 0, 0.565);
    else if (t < 10.66) this.sprite("awake", toe, y, 137, 0, 0.576);
    else if (t < 10.79) this.sprite("chinUp", toe, y, 129, 0, 0.602);
    else if (t < 10.94) this.sprite("peek", toe, y, 128, 0, 0.61);
    else if (t < 11.03) this.sprite("prop", toe, y, 124, 0, 0.627);
    else if (t < 11.11) this.sprite("liftChin", toe, y, 125, 0, 0.656);
    else if (t < 11.19) this.sprite("raise", toe, y, 125, 0, 0.656);
    else if (t < 11.27) this.sprite("straighten", toe, y, 124, 0, 0.655);
    else if (t < 11.35) this.sprite("brace", toe, y, 121, 0, 0.631);
    else if (t < 11.43) this.sprite("press", toe, y, 120, 0, 0.646);
    else if (t < 11.58) this.sprite("kneel", toe, y, 117, 0, 0.66);
    else if (t < 11.72) this.sprite("fold", toe, y, 110, 0, 0.643);
    else if (t < 12.08) this.sprite("sit", toe, y, 109, 0, 0.642);
    else if (t < 14.06 || (t >= 15.42 && t < 16.32))
      this.sprite("look", toe, y, 94, -1.6 * pulse(t, 12.08, 13.89), 0.696);
    else if (t < 15.42)
      this.sprite("appeal", toe, y, 103, -2.4 * pulse(t, 14.06, 15.42), 0.575);
    else if (t < 16.94)
      this.sprite("listen", toe, y, 89, 2 * pulse(t, 16.32, 16.94), 0.66);
    else if (t < 17.65)
      this.sprite("offer", toe, y, 93, 1.8 * pulse(t, 16.94, 17.65), 0.655);
    else this.sprite("cheek", toe, y, 90, -2 * pulse(t, 17.65, 18.56), 0.67);
  }

  private puppy(frame: OpeningFrame) {
    if (frame.t < 1.82) this.bow(frame.t);
    else if (frame.t < 4.82) this.run(frame.t);
    else if (frame.t < impact) this.slip(frame);
    else this.ledge(frame.t);
  }

  paint(frame: OpeningFrame) {
    const c = this.c,
      canvas = c.canvas;
    const { t, lift, lever } = frame;
    const ratio = canvas.clientWidth / canvas.clientHeight || 1.6;
    const height = Math.min(1536, Math.round(1920 / ratio));
    const width = Math.round(height * ratio);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    const view = stageView(frame, width / height);
    const scale = width / view.width;
    c.setTransform(scale, 0, 0, scale, -view.x * scale, -view.y * scale);
    c.imageSmoothingEnabled = true;
    c.drawImage(frame.shot === 7 ? this.closeup() : this.art("bridge"), 0, 0);
    if (frame.shot !== 0) {
      this.river(t);
      this.bridge(lift);
      this.mother(t);
      drawBrack(c, this.source, t, lever);
    }
    this.puppy(frame);
    if (frame.shot !== 0) this.rail(lift);
  }
}

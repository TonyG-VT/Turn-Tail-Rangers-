import type { Run } from "./journey";
import type { Fight } from "./battle";
import { paintRescue } from "./rescueStage";
import { ease, progress } from "./opening";
import {
  arrival,
  bakeryCut,
  bakeryVisible,
  fenceAt,
  latchAt,
  stationAt,
  type EndingFrame,
} from "./ending";

const arc = (t: number, a: number, b: number) =>
  Math.sin(Math.PI * progress(t, a, b));
const mix = (a: number, b: number, p: number) => a + (b - a) * p;
const clamp = (n: number, min: number, max: number) =>
  Math.max(min, Math.min(n, max));
const tau = Math.PI * 2;
const transitions = [
  [bakeryCut, bakeryVisible - bakeryCut],
  [fenceAt, 0.22],
  [stationAt, 0.21],
] as const;
const door = 840; // centre of the painted opening in the reverse view
const puppyHeight = 150;
type Art = (key: string) => HTMLImageElement;

// The two paintings and the train are all 1536 × 1024. Actors are placed
// by the point between their feet. Each cut uses its own safe rectangle.
export class EndingStage {
  private c: CanvasRenderingContext2D;
  private portrait = false;
  private previous?: number;
  private outgoing?: HTMLCanvasElement;
  constructor(
    private canvas: HTMLCanvasElement,
    private art: Art,
    private rescue?: Run,
    private fight?: Fight,
  ) {
    this.c = canvas.getContext("2d", { alpha: false })!;
  }

  paint(f: EndingFrame) {
    const { canvas, c } = this;
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    const scale = Math.min(devicePixelRatio, 2, 2048 / Math.max(w, h));
    if (canvas.width !== Math.round(w * scale))
      canvas.width = Math.round(w * scale);
    if (canvas.height !== Math.round(h * scale))
      canvas.height = Math.round(h * scale);
    this.portrait = w < h;
    // Keep the outgoing picture just long enough for a short dissolve
    // under the dark teal. No pause on two identical blank frames.
    const transition = transitions.find(
      ([at, half]) => Math.abs(f.t - at) < half,
    );
    const since = transition ? f.t - transition[0] : Infinity;
    if (
      since >= 0 &&
      since < 0.1 &&
      transition &&
      this.previous !== undefined &&
      this.previous < transition[0]
    ) {
      this.outgoing = canvas.cloneNode(false) as HTMLCanvasElement;
      this.outgoing.getContext("2d")!.drawImage(canvas, 0, 0);
    } else if (since < 0 || since >= 0.1) this.outgoing = undefined;
    this.previous = f.t;
    c.save();
    c.imageSmoothingQuality = "high";
    c.fillStyle = "#10353d";
    c.fillRect(0, 0, canvas.width, canvas.height);
    if (f.shot === "fence" || f.shot === "gate" || f.shot === "latch")
      this.fence(f);
    else if (f.shot === "mom" || f.shot === "train") this.train(f);
    else if (f.shot === "longWay") this.bakery(f);
    else this.cliff(f);
    c.restore();

    // Cut to Nell on the near bank. Anchor her portrait in screen space
    // so it never covers the Hall or the upright section of road.
    if (f.shot === "cliff") {
      const p = ease(f.t, 5.15, 5.55);
      const height = Math.min(canvas.height * 0.77, canvas.width * 0.64);
      c.save();
      c.globalAlpha = p;
      const x = height * (0.32 - (1 - p) * 0.2);
      this.actor("nell", x, canvas.height + height * 0.14, height);
      c.restore();
    }
    const fade = transition
      ? 0.83 * (1 - Math.abs(since) / transition[1])
      : progress(f.t, arrival - 0.34, arrival);
    if (fade > 0) {
      c.save();
      c.fillStyle = "#10353d";
      c.globalAlpha = fade;
      c.fillRect(0, 0, canvas.width, canvas.height);
      if (this.outgoing) {
        c.globalAlpha = 0.66 * (1 - since / 0.1);
        c.drawImage(this.outgoing, 0, 0);
      }
      c.restore();
    }
  }

  private view(
    bg: string,
    x: number,
    y: number,
    width: number,
    height: number,
    departure = false,
  ) {
    const { canvas, c } = this;
    const zoom = Math.min(canvas.width / width, canvas.height / height);
    const hw = canvas.width / zoom / 2,
      hh = canvas.height / zoom / 2;
    c.scale(zoom, zoom);
    c.translate(
      hw - (hw < 768 ? clamp(x, hw, 1536 - hw) : 768),
      hh - (hh < 512 ? clamp(y, hh, 1024 - hh) : 512),
    );
    const picture = this.art(bg);
    if (departure) {
      // Keep the far bank under Mom at its original scale. Continue the
      // straight rails to the right edge using only the open stretch of
      // track before the bakery (the first sign hangs at x=1160).
      c.drawImage(picture, 0, 0, 460, 1024, 0, 0, 460, 1024);
      c.drawImage(picture, 460, 0, 692, 1024, 460, 0, 1076, 1024);
    } else if (bg === "village") {
      // Frame the paved square without the creek and flowerbed below it.
      c.drawImage(picture, 290, 0, 1200, 800, 0, 0, 1536, 1024);
    } else c.drawImage(picture, 0, 0, 1536, 1024);
  }

  private shade(x: number, y: number, rx: number, ry: number) {
    const c = this.c;
    c.save();
    c.translate(x, y);
    c.scale(rx, ry);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, "#3e1812b8");
    g.addColorStop(1, "#4c1d1400");
    c.fillStyle = g;
    c.fillRect(-1, -1, 2, 2);
    c.restore();
  }

  private actor(
    key: string,
    x: number,
    y: number,
    h: number,
    mirror = false,
    tilt = 0,
  ) {
    const c = this.c,
      img = this.art(key),
      w = (h * img.width) / img.height;
    c.save();
    c.translate(x, y);
    c.rotate(tilt);
    if (mirror) c.scale(-1, 1);
    c.drawImage(img, -w / 2, -h, w, h);
    c.restore();
  }

  private sparks(x: number, y: number, u: number) {
    if (u <= 0 || u >= 1) return;
    const c = this.c;
    c.save();
    c.translate(x, y);
    c.globalAlpha = 1 - u;
    c.lineCap = "round";
    for (let i = 0; i < 12; i++) {
      c.rotate(tau / 12);
      c.beginPath();
      c.moveTo(9 + u * 65, 0);
      c.lineTo(30 + u * (i % 2 ? 95 : 76), 0);
      c.strokeStyle = i % 2 ? "#fff8bd" : "#ffb42f";
      c.lineWidth = i % 2 ? 6 : 9;
      c.stroke();
    }
    c.restore();
  }

  private cliff(f: EndingFrame) {
    // Continue the guard from the exact pose on the last battle frame.
    // A resumed victory can lack a fight, but it always has the starter.
    paintRescue(
      this.canvas,
      this.art,
      {
        beat: "guard",
        u: 1,
        t: f.t,
        skin: this.rescue?.skin ?? 0,
        starter: this.rescue?.starter ?? "fox",
        active: this.fight?.boss ? this.fight.friend : "pup",
        mirror: this.fight?.boss && this.fight.route === "mirror",
      },
      f,
    );
  }

  private bakery(f: EndingFrame) {
    const { t } = f;
    const p = ease(t, bakeryCut, 17.04);
    this.view(
      "ending/tracks",
      this.portrait ? 951 : 1054,
      551,
      this.portrait ? 765 : 1253 - p * 74,
      785 - p * 47,
    );
    this.c.save();
    this.c.translate(0, -158);
    this.barrier(f, true);
    this.c.restore();
    this.shade(903, 796, 155, 27);
    this.shade(1193, 826, 133, 21);
    this.actor("wave", 903, 796, 482, false, -0.016 * Math.sin(3.5 * t));
    this.actor(
      "opening/" + (t < 14.55 ? "smile" : "offer"),
      1193,
      822,
      185 + 4 * Math.sin(5 * t),
      true,
    );
  }

  // The same fence is seen from both sides. Lap the panels behind the
  // posts and keep the two jambs clear of the opening as the leaf turns.
  private barrier({ lift, gate }: EndingFrame, reverse: boolean) {
    const { c } = this;
    const post = this.art("ending/post"),
      fence = this.art("ending/fence");
    c.save();
    this.shade(765, 848, 995, 58);
    if (reverse) {
      c.translate(1536, 0);
      c.scale(-1, 1);
    }
    for (const x of [-513, -9, 1010, 1514])
      c.drawImage(fence, x, 474, 515, 375);
    for (const x of [438, 951, 1454]) c.drawImage(post, x, 431, 131, 423);
    const angle = gate * 1.45;
    c.translate(995, 845);
    c.transform(Math.cos(angle), 0.28 * Math.sin(angle), 0, 1, 0, 0);
    c.drawImage(this.art("ending/passage"), -487, -520, 491, 523);
    c.translate(-271, -100);
    c.rotate(0.17 * lift);
    // Bolt on the leaf, free end on the post. Crumb raises the free end.
    c.scale(-1, 1);
    c.drawImage(this.art("ending/latch"), -22, -22, 270, 45);
    c.restore();
  }

  private run(x: number, y: number, t: number, left: boolean) {
    const frames = ["contact", "pass", "coil", "extend"];
    const phase = (t * 3.3) % 1;
    this.shade(x, y, puppyHeight * 0.74, puppyHeight * 0.13);
    this.actor(
      "opening/" + frames[Math.floor(phase * 4)],
      x,
      y - 10 * Math.sin(Math.PI * phase),
      puppyHeight,
      left,
    );
  }

  private fence(f: EndingFrame) {
    const { c, portrait } = this;
    const { t, lift } = f;
    const approach = f.shot === "fence";
    if (approach) {
      this.view(
        "ending/tracks",
        492 + 153 * ease(t, fenceAt, latchAt),
        562,
        portrait ? 740 : 1460,
        902,
      );
    } else {
      // One eased pan, fixed focal length, no reversal when the gate opens.
      const pan = ease(t, latchAt, stationAt);
      // Put the puppy's run in the lower third so it doesn't fight the
      // pan in the centre of the portrait frame.
      this.view(
        "village",
        716 - 161 * pan,
        portrait ? 443 : 527,
        portrait ? 660 : 1056,
        660,
      );
      c.translate(0, -104);
    }

    if (t < 19.92) {
      // Across the threshold, the gate occludes the part of the dog
      // already on the far side. Reverse the shot halfway through.
      const arch = approach ? 1536 - door : door;
      const x = approach
        ? mix(201, arch, progress(t, fenceAt, latchAt))
        : mix(arch, 556, progress(t, latchAt, 19.92));
      const y = approach
        ? mix(941, 846, ease(t, 17.75, latchAt))
        : mix(846, 854, ease(t, latchAt, 19.92));
      if (Math.abs(x - arch) < 120) {
        c.save();
        c.beginPath();
        c.rect(arch, 675, 140, 162);
        c.clip();
        this.run(x, y, t - fenceAt, !approach);
        c.restore();
      }
      this.barrier(f, approach);
      c.save();
      c.beginPath();
      c.rect(0, 0, arch, 1024);
      c.clip();
      this.run(x, y, t - fenceAt, !approach);
      c.restore();
      return;
    }

    this.barrier(f, false);
    if (t < 21.17) {
      // A short spring brings his paw up to the existing brass knob.
      const reach = ease(t, 20.08, 20.3) - ease(t, 20.62, 20.96);
      this.shade(556, 858, 91, 17);
      this.actor(
        "opening/" + (lift < 0.45 ? "offer" : "paw"),
        556,
        854 - reach * (51 + 28 * lift),
        puppyHeight,
        true,
        -0.06 * lift,
      );
      this.sparks(499, 709, progress(t, 20.56, 20.97));
    } else {
      this.run(556 - 307 * ease(t, 21.17, 22.26), 857, t - 21.17, true);
    }
  }

  private train(f: EndingFrame) {
    const { travel } = f;
    // Retain the station choreography relative to the cut.
    const t = f.t - stationAt + 21.95;
    const c = this.c;
    const reply = ease(t, 22.91, 23.72);
    const close = reply - ease(t, 24.26, 25.98);
    const pan = Math.min(265, travel * 0.71);
    // Keep both dogs in the frame for the call and answer. Follow
    // the carriage only after Crumb answers, then let it leave the shot.
    const follow = ease(t, 23.94, 25.68);
    const center = this.portrait ? 564 + follow * 336 : 571 + pan + close * 46;
    this.view(
      "ending/tracks",
      center,
      375,
      this.portrait ? 674 : 1142 - 176 * close + 186 * follow,
      673 - 104 * close,
      true,
    );
    const call = t >= 22.51 && t < 22.89;
    this.shade(339, 393, 90, 16);
    this.actor(
      "opening/" + (call ? "call" : t < 22.36 ? "watch" : "lean"),
      339,
      392,
      162,
      true,
    );
    this.shade(906 + travel, 531, 535, 23);
    c.save();
    c.translate(452 + travel, 529);
    c.scale(0.62, 0.62);
    c.translate(0, -847);
    const train = this.art("ending/train");
    for (let i = 0; i < 5; i++) {
      const age = ((t - 21.95) * 0.82 + i * 0.2) % 1;
      c.fillStyle = "rgba(255,252,225," + 0.8 * (1 - age) + ")";
      c.beginPath();
      c.arc(
        1322 - age * (118 + travel * 0.5),
        231 - age * 260,
        15 + 65 * age,
        0,
        tau,
      );
      c.fill();
    }
    c.drawImage(train, 0, 0);
    // Rotate the painted wheel centres inside their outer brass rims.
    for (const [x, y, r] of [
      [236, 772, 68],
      [567, 772, 68],
      [939, 741, 85],
      [1121, 741, 85],
      [1299, 772, 60],
    ]) {
      c.save();
      c.translate(x, y);
      c.beginPath();
      c.arc(0, 0, r, 0, tau);
      c.clip();
      c.rotate(travel / (0.62 * (r + 10)));
      c.drawImage(train, -x, -y);
      c.restore();
    }
    c.save();
    c.beginPath();
    c.roundRect(280, 371, 264, 178, 19);
    c.clip();
    const barking = t >= 23.56 && t < 23.9;
    this.actor(
      "opening/" + (barking ? "woof" : reply ? "inhale" : "smile"),
      413,
      612 - 10 * arc(t, 23.44, 24.05),
      231,
      true,
    );
    c.restore();
    c.restore();
  }
}

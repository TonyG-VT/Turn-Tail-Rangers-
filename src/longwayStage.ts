import type { EndingStage } from "./endingStage";
import { bakeryVisible, endingFrame, endingLines } from "./ending";
import { ease, progress } from "./opening";
import { drawMap, mapMarks, traceMap } from "./longwayMap";
import { creekTargets, farTail, paintCreek } from "./longwayCreek";
import { preferences, sound } from "./sound";
import { portrait } from "./portraits";
import { jobFriend, paintJob } from "./longwayJobs";
import type { Input, LongWay } from "./longway";
import labels from "./longwayScreen.json";
import "./longway.css";

type Art = (name: string) => HTMLImageElement;
type Ink = CanvasRenderingContext2D;
type Point = { x: number; y: number };

export function mapPage(w: number, h: number) {
  const wide = w >= h;
  const scale = Math.min(((wide ? 0.726 : 0.988) * w) / 800, (0.738 * h) / 600);
  return {
    scale,
    x: (wide ? 0.62 : 0.5) * w - 400 * scale,
    y: wide ? 0.397 * h - 300 * scale : Math.max(8, 0.33 * h - 300 * scale),
  };
}

function star(c: Ink, x: number, y: number, r: number, points = 5) {
  c.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const a = (i * Math.PI) / points - Math.PI / 2,
      size = i % 2 ? r * 0.46 : r;
    c.lineTo(x + Math.cos(a) * size, y + Math.sin(a) * size);
  }
  c.closePath();
}
function marks(c: Ink, count: number, w: number, h: number, time: number) {
  const unit = Math.min(h * 0.075, w * 0.085);
  c.save();
  c.translate(w / 2, h * 0.093);
  c.scale(unit, unit);
  c.beginPath();
  c.roundRect(-5.25, -0.61, 10.5, 1.22, 0.61);
  c.fillStyle = "#173c3c";
  c.fill();
  c.lineWidth = 0.092;
  c.strokeStyle = "#512815";
  c.stroke();
  c.lineWidth = 0.045;
  c.strokeStyle = "#ffdd82";
  c.stroke();
  for (let i = 0; i < 10; i++) {
    const x = i - 4.5 + (i < 5 ? -0.08 : 0.08);
    c.fillStyle = "#082429";
    c.beginPath();
    c.arc(x, 0, 0.414, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = "#a48151";
    c.lineWidth = 0.022;
    c.stroke();
    const rise = ease(time, i * 0.233, i * 0.233 + 0.3);
    if (i >= count || !rise) continue;
    c.save();
    c.translate(x, 0);
    const size = rise + 0.24 * Math.sin(rise * Math.PI);
    c.scale(size, size);
    const gold = c.createLinearGradient(0, -0.43, 0, 0.43);
    gold.addColorStop(0, "#fffbc0");
    gold.addColorStop(0.55, "#ffca39");
    gold.addColorStop(1, "#e97714");
    c.fillStyle = gold;
    c.beginPath();
    c.arc(0, 0, 0.4, 0, Math.PI * 2);
    c.fill();
    star(c, 0, 0, 0.3);
    c.lineWidth = 0.032;
    c.strokeStyle = "#c26b19";
    c.stroke();
    c.fillStyle = "#fffbd0";
    c.fill();
    c.restore();
  }
  c.restore();
}

export function growth(c: Ink, art: Art, way: Pick<LongWay, "run" | "starter" | "beat" | "marks">, elapsed: number, time: number) {
  const { width: w, height: h } = c.canvas;
  const { starter, beat } = way;
  const tall = w < h,
    span = Math.min(w, 1.55 * h);
  // Stay on the path home. Frame the grass below the creek first,
  // then pull back to show the same bank and the crossing.
  const bg = art("longway-creek/stream");
  const cover = Math.max(w / bg.width, h / (bg.height * 0.43));
  c.drawImage(
    bg,
    (w - bg.width * cover) / 2,
    h * (tall ? 0.555 : 0.58) - bg.height * cover * 0.805,
    bg.width * cover,
    bg.height * cover,
  );
  const floor = h * (tall ? 0.555 : 0.58),
    unit = Math.min(h * 0.41, w * 0.37);
  const glow = c.createRadialGradient(
    w / 2,
    floor - unit * 0.38,
    0,
    w / 2,
    floor - unit * 0.38,
    span * 0.64,
  );
  glow.addColorStop(0, "#fff3af63");
  glow.addColorStop(0.43, "#ffda7d26");
  glow.addColorStop(1, "#04292f99");
  c.fillStyle = glow;
  c.fillRect(0, 0, w, h);
  function actor(
    name: string,
    x: number,
    y: number,
    height: number,
    flip = false,
    air = 0,
  ) {
    const pic = art(name),
      width = (height * pic.width) / pic.height;
    c.save();
    c.translate(x, y);
    c.scale(flip ? -1 : 1, 1);
    c.fillStyle = "#50261152";
    c.beginPath();
    c.ellipse(0, 0, width * 0.45, height * 0.056, 0, 0, 2 * Math.PI);
    c.fill();
    c.translate(0, -air);
    if (name === "longway/fox") farTail(c, pic, width, height, time);
    c.drawImage(pic, -width / 2, -height, width, height);
    c.restore();
  }
  actor(
    "hab"[way.run.skin] + "4",
    w / 2 - span * (tall ? 0.35 : 0.305),
    floor - unit * 0.025,
    unit * 0.9,
  );
  actor(
    "opening/smile",
    w / 2 + span * (tall ? 0.35 : 0.3),
    floor,
    unit * 0.49,
    true,
  );
  const p =
    beat === "grow"
      ? preferences.motion
        ? ease(elapsed, 0.28, 1.65)
        : Number(elapsed >= 0.85)
      : Number(beat === "grew");
  const transformed = p > 0.45;
  const pulse = p < 1 ? Math.sin(Math.PI * p) : 0;
  const bob =
    starter === "bat" ? unit * (0.12 + 0.035 * Math.sin(time * 4)) : 0;
  const size =
    unit * (0.57 + 0.43 * p + 0.09 * pulse) * (1 + 0.006 * Math.sin(time * 4));
  const height = starter === "bat" ? size * 0.76 : size;
  actor(
    (transformed ? "longway/" : "") + starter,
    w / 2,
    floor,
    height,
    transformed && starter === "turtle",
    bob + pulse * unit * 0.1,
  );
  if (pulse > 0 || (beat === "grew" && elapsed < 1.8 && preferences.motion)) {
    c.save();
    c.translate(w / 2, floor - unit * 0.4);
    const fill = c.createRadialGradient(0, 0, 0, 0, 0, 0.86 * unit);
    fill.addColorStop(0, "#ffffed");
    fill.addColorStop(0.55, "#fff8bb");
    fill.addColorStop(1, "#fff19a00");
    c.globalAlpha = pulse ** 4;
    c.fillStyle = fill;
    c.fillRect(-unit, -unit, unit * 2, unit * 2);
    for (let i = 0; i < 24; i++) {
      const a = i * 2.4,
        r = unit * (0.23 + (i % 5) * 0.07 + p * 0.29);
      const drift = beat === "grew" ? elapsed : 0;
      c.globalAlpha =
        (beat === "grew" ? 1 - drift / 1.8 : Math.min(1, p * 4)) *
        (0.7 + 0.3 * Math.cos(i + time * 6));
      star(
        c,
        Math.cos(a) * r,
        Math.sin(a) * r * 0.61 - unit * drift * 0.19,
        unit * (0.024 + 0.019 * Math.sin(i + time * 6)),
        4,
      );
      c.fillStyle = i % 2 ? "#fff8bd" : "#fff";
      c.fill();
    }
    c.restore();
  }
  marks(
    c,
    way.marks,
    w,
    h,
    beat === "earned" && preferences.motion ? elapsed : 4,
  );
}

export class LongWayStage {
  private pointer?: number;
  private last?: Point;
  private choices: HTMLElement;
  private sceneTime = 0;
  private previous?: LongWay["beat"];
  private outgoing?: HTMLCanvasElement;
  idleTime = 0;
  constructor(
    root: HTMLElement,
    private canvas: HTMLCanvasElement,
    private stage: EndingStage,
    private art: Art,
    private way: LongWay,
    private action: (input: Input) => void,
  ) {
    this.choices = root.querySelector(".growthChoices")!;
    this.choices.replaceChildren();
    for (const id of ["grow", "stay"] as const) {
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.growth = id;
      button.textContent = labels[id];
      const pic = document.createElement("img");
      pic.alt = "";
      const key = (id === "grow" ? "longway/" : "") + way.starter;
      pic.src = portrait(key);
      button.prepend(pic);
      button.onclick = () => action(id);
      this.choices.append(button);
    }
    const local = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    };
    canvas.onpointerdown = (e) => {
      if (!e.isPrimary || e.button !== 0) return;
      const p = local(e);
      if (way.beat === "trace") {
        this.pointer = e.pointerId;
        canvas.setPointerCapture(e.pointerId);
        this.trace(p, true);
      } else if (way.beat === "ovens" || way.beat === "beam") {
        const { x, y, size } = jobFriend(canvas.clientWidth, canvas.clientHeight);
        if (Math.hypot(p.x - x, p.y - y) <= size * 0.86) action("help");
      } else if (way.beat === "tap") {
        const { friend } = creekTargets(canvas);
        const range = Math.max(
          60,
          Math.min(canvas.clientWidth, canvas.clientHeight) * 0.19,
        );
        if (Math.hypot(p.x - friend.x, p.y - friend.y) <= range)
          action("brace");
      }
    };
    canvas.onpointermove = (e) => {
      if (this.pointer === e.pointerId && way.beat === "trace")
        this.trace(local(e), false);
    };
    canvas.onlostpointercapture = canvas.onpointercancel = () => {
      this.last = undefined;
      this.pointer = undefined;
    };
  }
  private trace(p: Point, tap: boolean) {
    const m = mapPage(this.canvas.clientWidth, this.canvas.clientHeight);
    const to = { x: (p.x - m.x) / m.scale, y: (p.y - m.y) / m.scale };
    const from = !tap && this.last ? this.last : to;
    const dx = to.x - from.x,
      dy = to.y - from.y;
    const dist = Math.hypot(dx, dy);
    const steps = dist < 125 ? Math.max(1, Math.ceil(dist / 9)) : 1;
    const before = this.way.trace;
    for (let i = 1; i <= steps; i++)
      this.way.trace = traceMap(
        this.way.trace,
        from.x + (dx * i) / steps,
        from.y + (dy * i) / steps,
        tap,
      );
    this.last = to;
    if (this.way.trace === 1) this.action("traced");
    else if (
      Math.floor(before * (mapMarks.length - 1)) !==
      Math.floor(this.way.trace * (mapMarks.length - 1))
    )
      sound.fx("move");
  }

  paint(elapsed: number, dt: number) {
    const { canvas, way } = this;
    const beat = way.beat!;
    if (beat !== this.previous) {
      if (
        preferences.motion &&
        this.previous &&
        ["earned", "one", "few", "bank", "steady", "ovens", "beam", "tracks"].includes(beat)
      ) {
        this.outgoing = canvas.cloneNode(false) as HTMLCanvasElement;
        this.outgoing.getContext("2d")!.drawImage(canvas, 0, 0);
      } else this.outgoing = undefined;
      this.previous = beat;
    }
    this.draw(elapsed, dt);
    if (!this.outgoing) return;
    if (elapsed >= 0.42 || !preferences.motion) {
      this.outgoing = undefined;
      return;
    }
    const c = canvas.getContext("2d")!;
    c.save();
    c.globalAlpha = 1 - ease(elapsed, 0, 0.42);
    c.drawImage(this.outgoing, 0, 0, canvas.width, canvas.height);
    c.restore();
  }

  private draw(elapsed: number, dt: number) {
    const { canvas, way, art } = this;
    const beat = way.beat!;
    if (preferences.motion) this.sceneTime += dt;
    const time = this.sceneTime;
    canvas.dataset.shot = beat;
    canvas.dataset.time = elapsed.toFixed(3);
    this.choices.hidden = beat !== "choice";
    if (["tracks", "latch", "door"].includes(beat)) {
      // Animate the two actors while the gate, lens and dialogue clock hold.
      if (preferences.motion) this.idleTime += dt;
      this.stage.paint(
        endingFrame(bakeryVisible, preferences.motion),
        bakeryVisible + this.idleTime,
      );
      return;
    }
    if (["steady", "tap", "unfold", "ready", "bank", "walk"].includes(beat)) {
      paintCreek(canvas, art, {
        skin: way.run.skin,
        starter: way.starter,
        grown: way.grown,
        t: time,
        unfold: !way.plank
          ? 0
          : beat === "unfold"
            ? ease(elapsed, 0, 1.15)
            : Number(beat === "ready" || beat === "walk"),
        walk: beat === "walk" ? progress(elapsed, 0, way.plank ? 5 : 7) : 0,
        hint: beat === "tap" ? "friend" : "",
        motion: preferences.motion,
      });
      return;
    }
    const growthScene = [
      "earned",
      "choice",
      "one",
      "few",
      "grow",
      "grew",
      "stay",
      "later",
      "job",
    ].includes(beat);
    const jobScene = ["ovens", "lighting", "lit", "beam", "echo", "found"].includes(beat);
    // The cliff painter also fits the backing canvas to the window.
    // Refit on rotation even while the meadow fills the whole frame.
    if (
      (!growthScene && !jobScene) ||
      Math.abs(
        canvas.width / canvas.height - canvas.clientWidth / canvas.clientHeight,
      ) > 0.005
    )
      this.stage.paint(endingFrame(endingLines[1].until, preferences.motion));
    const c = canvas.getContext("2d")!;
    const { width: w, height: h } = canvas;
    c.save();
    c.imageSmoothingQuality = "high";
    if (growthScene) growth(c, art, way, elapsed, time);
    else if (jobScene) paintJob(c, art, beat, elapsed, time, preferences.motion);
    else if (["map", "road", "trace", "train", "bakery"].includes(beat)) {
      const open =
        beat === "map"
          ? preferences.motion
            ? ease(elapsed, 2.68, 3.28)
            : Number(elapsed > 2.68)
          : 1;
      if (open) {
        const m = mapPage(w, h);
        c.globalAlpha = open;
        c.fillStyle = "#09222f35";
        c.fillRect(0, 0, w, h);
        c.translate(
          m.x + 400 * m.scale,
          m.y + 300 * m.scale + (1 - open) * h * 0.16,
        );
        const size = m.scale * (0.82 + 0.18 * open);
        c.scale(size, size);
        c.translate(-400, -300);
        drawMap(
          c,
          this.way.trace,
          beat === "map" || (!preferences.motion && beat === "trace")
            ? 0
            : elapsed * 1000,
          beat === "map" || beat === "road"
            ? "road"
            : beat === "trace"
              ? "trace"
              : beat === "train"
                ? "train"
                : "bakery",
          art,
        );
      }
    }
    c.restore();
  }
}

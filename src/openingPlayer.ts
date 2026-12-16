import { ease, end, OpeningClock, openingFrame, progress } from "./opening";
import { OpeningStage } from "./openingStage";
import { OpeningMix, preferences } from "./sound";

export class OpeningPlayer {
  private clock = new OpeningClock();
  private mix = new OpeningMix();
  private last?: number;
  private stage!: OpeningStage;
  private root!: HTMLElement;
  private title?: HTMLElement;
  private preview!: HTMLElement;
  private canvas!: HTMLCanvasElement;
  private caption!: HTMLOutputElement;
  private speaker!: HTMLButtonElement;
  private voiceOverride?: boolean;
  private paintedTime?: number;
  // Paused and reduced-motion views can resize without advancing frame.t.
  private resize = new ResizeObserver(() => {
    this.paintedTime = undefined;
    this.draw();
  });
  constructor(
    private source: (key: string) => HTMLImageElement | HTMLCanvasElement,
  ) {}

  private get dissolve() {
    return progress(this.clock.seconds, end - 0.4, end);
  }

  mount(root: HTMLElement) {
    this.root = root;
    // Keep the preview out of both the tab order and delegated input handlers.
    const { content } = root.querySelector("template")!;
    this.preview = content.firstElementChild as HTMLElement;
    this.title = root.querySelector<HTMLElement>(".cover") ?? undefined;
    for (const layer of [this.preview, this.title]) {
      if (!layer) continue;
      layer.inert = true;
      layer.setAttribute("aria-hidden", "true");
      layer.querySelectorAll("[data-act],[data-primary]").forEach((button) => {
        button.removeAttribute("data-act");
        button.removeAttribute("data-primary");
      });
    }
    this.canvas = root.querySelector("canvas")!;
    this.caption = root.querySelector("output")!;
    this.speaker = root.querySelector(".voice")!;
    this.stage = new OpeningStage(this.canvas, this.source);
    this.resize.disconnect();
    this.resize.observe(this.canvas);
    // Touch browsers can synthesize a click on a new element after the
    // original target has been detached during a long press.
    root.addEventListener(
      "touchstart",
      (e) => {
        if (!(e.target as Element).closest("button")) e.preventDefault();
      },
      { passive: false },
    );
    this.paintedTime = undefined;
    this.draw();
  }
  unmount() {
    this.resize.disconnect();
    this.pause();
  }
  pause() {
    this.last = undefined;
    this.mix.pause(this.clock.seconds === end);
  }
  replay() {
    if (this.voiceOverride && this.mix.speaking) {
      this.voiceOverride = false;
      this.mix.sync(this.clock.seconds, false, this.dissolve);
      this.draw();
    } else if (this.clock.replay()) {
      this.voiceOverride = true;
      this.pause();
      this.tick(performance.now());
    }
  }
  tick(now: number) {
    const dt = (now - (this.last ?? now)) / 1000;
    this.last = now;
    const exit = this.clock.advance(dt);
    if (exit) {
      this.pause();
      return exit;
    }
    this.mix.sync(
      this.clock.seconds,
      this.voiceOverride ?? preferences.voice,
      this.dissolve,
    );
    this.draw();
  }
  private draw() {
    const frame = openingFrame(this.clock.seconds, preferences.motion);
    this.canvas.dataset.time = this.clock.seconds.toFixed(3);
    this.canvas.dataset.shot = String(frame.shot);
    const reading = !!this.voiceOverride && this.mix.speaking;
    if (reading !== this.speaker.hasAttribute("data-reading")) {
      this.speaker.toggleAttribute("data-reading", reading);
      this.speaker.title = this.speaker.ariaLabel = reading
        ? "Stop reading"
        : "Read aloud";
    }
    if (this.caption.textContent !== frame.caption)
      this.caption.textContent = frame.caption;
    const now = this.clock.seconds;
    const tallTitle =
      this.title && this.canvas.clientHeight > this.canvas.clientWidth;
    // Portrait reveals the paving first. Keep the dog's drawing together
    // as one layer, even if reduced motion holds the first pose.
    const paving = tallTitle ? 1 - ease(now, 0.17, 0.27) : 0;
    if (frame.t !== this.paintedTime) this.stage.paint(frame, paving);
    this.paintedTime = paving ? undefined : frame.t;
    if (this.title) {
      this.title.style.opacity = String(
        1 - (tallTitle ? progress(now, 0, 0.17) : ease(now, 0, 0.24)),
      );
      if (now >= 0.27) {
        this.title.remove();
        this.title = undefined;
      }
    }
    const captions = this.caption.parentElement!;
    captions.style.opacity = String(1 - ease(now, 18.25, 18.375));
    captions.inert = now >= 18.375;
    if (now > 18.38) {
      if (!this.preview.isConnected) this.root.append(this.preview);
      this.preview.style.opacity = String(ease(now, 18.38, 18.72));
      const panel = String(ease(now, 18.72, end));
      for (const child of this.preview.children)
        (child as HTMLElement).style.opacity = panel;
    } else if (this.preview.isConnected) this.preview.remove(); // Replay
  }
}

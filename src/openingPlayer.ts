import { OpeningClock, openingFrame } from "./opening";
import { OpeningStage } from "./openingStage";
import { OpeningMix, preferences } from "./sound";

export class OpeningPlayer {
  private clock = new OpeningClock();
  private mix = new OpeningMix();
  private last?: number;
  private stage!: OpeningStage;
  private canvas!: HTMLCanvasElement;
  private caption!: HTMLOutputElement;
  private speaker!: HTMLButtonElement;
  private voiceOverride?: boolean;
  private paintedTime?: number;
  constructor(private source: (key: string) => HTMLImageElement) {}

  mount(root: HTMLElement) {
    this.canvas = root.querySelector("canvas")!;
    this.caption = root.querySelector("output")!;
    this.speaker = root.querySelector(".voice")!;
    this.stage = new OpeningStage(this.canvas, this.source);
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
  pause() {
    this.last = undefined;
    this.mix.pause();
  }
  replay() {
    if (this.voiceOverride && this.mix.speaking) {
      this.voiceOverride = false;
      this.mix.sync(this.clock.seconds, false);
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
    this.mix.sync(this.clock.seconds, this.voiceOverride ?? preferences.voice);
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
    if (frame.t !== this.paintedTime) this.stage.paint(frame);
    this.paintedTime = frame.t;
  }
}

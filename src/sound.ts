import { openingCues } from "./openingCues";
import { ease, narration } from "./opening";
import lines from "./lines.json";
const openingVoice = 10 ** (-2.8 / 20);
export type Line = keyof typeof lines;
export const url = (name: string) =>
  (window as any).RANGER?.[name] || "./" + name;
const pictureCache = new Map<string, string>();
export const image = (name: string) => {
  const u = url(name + ".webp") as string;
  if (!u.startsWith("data:")) return new URL(u, document.baseURI).href;
  if (!pictureCache.has(name)) {
    const binary = atob(u.slice(u.indexOf(",") + 1));
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    pictureCache.set(
      name,
      URL.createObjectURL(new Blob([bytes], { type: "image/webp" })),
    );
  }
  return pictureCache.get(name)!;
};
export const preferences = {
  music: true,
  voice: true,
  effects: true,
  motion: !matchMedia("(prefers-reduced-motion)").matches,
};
try {
  // The full adventure has its own preferences.
  const saved = JSON.parse(
    localStorage.getItem("turntail-adventure-settings") || "{}",
  );
  for (const key of Object.keys(preferences) as (keyof typeof preferences)[]) {
    if (typeof saved?.[key] === "boolean") preferences[key] = saved[key];
  }
} catch {}
const phrases: Record<string, number[]> = {
  rail: [
    57, 64, 69, 72, 76, 72, 69, 64, 60, 67, 72, 76, 79, 76, 72, 67, 62, 69, 74,
    77, 81, 77, 74, 69, 64, 71, 76, 80, 83, 80, 76, 71,
  ],
  depths: [
    50, 62, 65, 69, 72, 69, 65, 62, 46, 58, 62, 65, 69, 65, 62, 58, 48, 60, 64,
    67, 70, 67, 64, 60, 45, 57, 61, 64, 69, 64, 61, 57,
  ],
  lodge: [
    64, 67, 72, 76, 74, 72, 67, 64, 65, 69, 72, 77, 81, 77, 72, 69, 67, 71, 74,
    79, 77, 74, 71, 67, 60, 67, 72, 79, 76, 72, 67, 64,
  ],
  mill: [
    65, 69, 72, 76, 77, 72, 69, 64, 62, 65, 69, 72, 74, 69, 65, 62, 64, 67, 71,
    74, 76, 72, 67, 64, 60, 64, 67, 72, 74, 72, 67, 64,
  ],
  bridge: [
    67, 71, 74, 76, 79, 74, 76, 71, 64, 67, 71, 74, 76, 71, 67, 64, 60, 64, 67,
    71, 72, 76, 74, 72, 62, 66, 69, 74, 78, 76, 74, 69,
  ],
  boss: [
    50, 57, 62, 65, 67, 65, 64, 62, 46, 53, 58, 62, 65, 62, 60, 58, 48, 55, 60,
    63, 67, 63, 62, 60, 45, 52, 57, 61, 64, 61, 64, 67,
  ],
  puzzle: [
    60, 64, 67, 69, 72, 76, 74, 72, 65, 69, 72, 76, 77, 76, 72, 69, 62, 65, 69,
    72, 74, 69, 65, 62, 55, 59, 62, 69, 67, 64, 62, 59,
  ],
  field: [
    72, 76, 79, 81, 79, 76, 74, 72, 69, 72, 74, 76, 74, 72, 67, 64, 65, 69, 72,
    77, 76, 74, 72, 69, 67, 71, 74, 79, 77, 74, 71, 67,
  ],
  battle: [
    57, 64, 69, 72, 71, 69, 64, 60, 53, 60, 65, 69, 67, 65, 60, 57, 55, 62, 67,
    71, 69, 67, 62, 59, 52, 59, 64, 68, 71, 68, 64, 59,
  ],
};
const seq: Record<string, number[]> = {
  tap: [72, 79],
  move: [81],
  talk: [67, 72, 76],
  equip: [64, 67, 72, 79],
  found: [76, 79, 84, 88],
  strike: [70, 54, 38],
  hurt: [54, 43, 35],
  guard: [76, 83],
  heal: [72, 76, 79, 84],
  bite: [86, 76, 63],
  flip: [48, 55, 64, 72, 79, 84, 91],
  win: [67, 72, 76, 79, 76, 79, 84, 88, 91],
  lose: [69, 65, 60, 57],
  alarm: [50, 51, 50],
  woof: [68, 71, 63],
  leap: [72, 76, 81, 86, 91],
};
class Sound {
  pickerBed?: HTMLAudioElement;
  ctx?: AudioContext;
  audio?: HTMLAudioElement;
  next = 0;
  n = 0;
  mode = "field";
  speaking = false;
  private reading?: HTMLButtonElement;
  private sequence = 0;
  activated = false;
  prepare() {
    if (!this.ctx) {
      try {
        this.ctx = new AudioContext({ latencyHint: "interactive" });
      } catch {
        return;
      }
    }
  }
  unlock() {
    this.prepare();
    this.activated = true;
    if (!this.ctx) return;
    if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
  }
  tone(
    midi: number,
    duration: number,
    v: number,
    offset = 0,
    kind: OscillatorType = "sine",
    pitch = 1,
    output?: AudioNode,
  ) {
    const c = this.ctx;
    if (!c) return;
    const at = c.currentTime + offset,
      o = c.createOscillator(),
      g = c.createGain();
    const hz = 440 * Math.pow(2, (midi - 69) / 12);
    o.type = kind;
    o.frequency.setValueAtTime(hz, at);
    o.frequency.exponentialRampToValueAtTime(hz * pitch, at + duration);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(v, at + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, at + duration);
    o.connect(g);
    g.connect(output ?? c.destination);
    o.start(at);
    o.stop(at + duration + 0.02);
  }
  fx(name: string, gain = 1) {
    if (!preferences.effects) return;
    if (name === "clang") {
      // Inharmonic overtones ring out together on the shield flash.
      this.tone(79, 0.86, 0.12);
      this.tone(93.5, 0.57, 0.075);
      this.tone(104, 0.28, 0.04);
      return;
    }
    if (
      ["turtleCall", "batCall", "foxCall", "plates", "paddle"].includes(name)
    ) {
      // Shape the throat harmonics and breath with each pitch bend.
      const c = this.ctx;
      if (!c) return;
      const clip = c.createBuffer(
        1,
        Math.ceil(c.sampleRate * 0.96),
        c.sampleRate,
      );
      const samples = clip.getChannelData(0);
      const bat = name === "batCall";
      const fox = name === "foxCall";
      const turtle = name === "turtleCall";
      const volume = bat ? 0.049 : turtle ? 0.092 : 0.107;
      let phase = 0,
        noise = 17;
      for (let i = 0; i < samples.length; i++) {
        const t = i / c.sampleRate;
        noise = (Math.imul(noise, 1664525) + 1013904223) >>> 0;
        const breath = noise / 2147483648 - 1;
        if (name === "plates") {
          // Each hinge catches, followed by the heavier board settling.
          const hit = t < 0.19 ? t - 0.11 : t < 0.72 ? t - 0.19 : t - 0.72;
          if (hit < 0) continue;
          const pitch = t < 0.19 ? 351 : t < 0.72 ? 321 : 134;
          const knock =
            Math.sin(hit * 2 * Math.PI * pitch) +
            0.48 * Math.sin(hit * 2 * Math.PI * pitch * 2.68);
          samples[i] =
            0.12 *
            Math.min(1, hit * 800) *
            (knock * Math.exp(-hit * 26) + breath * Math.exp(-hit * 80));
          continue;
        }
        const peep = t < (fox ? 0.36 : 0.29);
        const u = turtle
          ? t / 0.93
          : bat
            ? (t % 0.2) / 0.154
            : fox
              ? peep
                ? t / 0.26
                : (t - 0.36) / 0.49
              : peep
                ? t / 0.23
                : (t - 0.29) / 0.67;
        if (u > 1) continue;
        const arch = Math.sin(Math.PI * u);
        const trill = Math.sin(2 * Math.PI * (8 * t + 2 * u * u));
        // Low rolling croak, descending flutter and two breathy yips.
        const pitch = turtle
          ? 110 + 93 * arch - 33 * u + 13 * trill
          : bat
            ? 1860 - 990 * u + 155 * Math.sin(32 * t)
            : fox
              ? 440 + 380 * arch - 188 * u + 53 * trill
              : peep
                ? 480 + 290 * arch
                : 640 + 240 * arch - 245 * u + 28 * trill;
        phase += (2 * Math.PI * pitch) / c.sampleRate;
        const throat =
          Math.sin(phase) +
          0.38 * Math.sin(2 * phase) +
          (0.21 + 0.12 * trill) * Math.sin(3 * phase) +
          (turtle ? 0.48 * Math.sin(5 * phase) : 0) +
          (turtle || fox ? 0.18 : 0.045) * breath;
        samples[i] =
          volume * arch * (1 + (turtle ? 0.45 : 0.19) * trill) * throat;
      }
      const call = c.createBufferSource();
      call.buffer = clip;
      call.connect(c.destination);
      call.start();
      return;
    }
    if (name === "ripple") {
      [65, 70, 62, 79, 67, 77, 73, 79].forEach((key, i) =>
        this.tone(key, 0.145, 0.029, i * 0.048, "sine", 1.76),
      );
      return;
    }
    const heavy = ["hurt", "strike", "alarm"].includes(name),
      pitch = heavy ? 0.43 : name === "woof" ? 0.7 : 1;
    seq[name]?.forEach((key, i) =>
      this.tone(
        key,
        heavy ? 0.28 : 0.38,
        gain * (name === "move" ? 0.025 : 0.085),
        i * (name === "win" ? 0.114 : heavy ? 0.05 : 0.067),
        heavy || name === "woof" ? "triangle" : "sine",
        pitch,
      ),
    );
  }
  step(
    mode:
      | "rail"
      | "depths"
      | "battle"
      | "boss"
      | "field"
      | "mill"
      | "bridge"
      | "puzzle"
      | "lodge",
    output?: AudioNode,
  ) {
    if (!this.activated || !preferences.music || !this.ctx || document.hidden)
      return;
    const c = this.ctx,
      battle = mode === "battle" || mode === "boss";
    if (mode !== this.mode) {
      this.mode = mode;
      this.next = 0;
      this.n = 0;
    }
    if (c.currentTime + 0.08 < this.next) return;
    const beat = {
        rail: 0.177,
        depths: 0.366,
        battle: 0.225,
        boss: 0.193,
        field: 0.328,
        mill: 0.375,
        bridge: 0.297,
        lodge: 0.39,
        puzzle: 0.48,
      }[mode],
      v = this.speaking ? 0.007 : mode === "puzzle" ? 0.013 : 0.033,
      off = Math.max(0, this.next - c.currentTime),
      i = this.n % 32;
    this.next = c.currentTime + off + beat;
    this.n++;
    const note = phrases[mode][i],
      bass = phrases[mode][Math.floor(i / 8) * 8] - 24;
    const play = (
      key: number,
      length: number,
      level: number,
      wave?: OscillatorType,
    ) => this.tone(key, beat * length, v * level, off, wave, 1, output);
    if (i % 2 === 0 || battle || this.n % 64 < 32) {
      play(note, 2.3, 1, "triangle");
      play(note + 12, 0.8, 0.28);
    }
    if (i % 4 === 0) {
      play(bass + (i % 8 === 4 ? 7 : 0), 3, 1.8);
      play(bass + 19, 4, 0.6);
    }
    if (battle && i % 2 === 0) this.tone(46, 0.21, v * 2, off, "sine", 0.19);
    if (!battle && i === 21 && preferences.effects) {
      for (let j = 0; j < 3; j++)
        this.tone(91 + j, 0.12, 0.012, off + j * 0.14, "sine", 1.35, output);
    }
  }
  hush() {
    this.sequence++;
    this.audio?.pause();
    this.speaking = false;
    if (this.reading) {
      this.reading.removeAttribute("data-reading");
      this.reading.title = this.reading.ariaLabel = "Read aloud";
      this.reading = undefined;
    }
  }
  // Between the rescue and the narrator's question, play just Mom's
  // real call from the river. Hush/pause cancels it like a spoken cue.
  momBark() {
    this.hush();
    const sequence = this.sequence;
    const a = (this.audio ??= new Audio());
    const done = () => {
      if (this.sequence === sequence) this.hush();
    };
    a.onended = a.onerror = done;
    a.dataset.cue = "mother";
    a.src = url("opening/effects.mp3");
    a.currentTime = 8.24;
    a.volume = 0;
    this.speaking = true;
    const playExcerpt = () => {
      if (this.sequence !== sequence) return;
      const elapsed = a.currentTime - 8.24;
      if (elapsed >= 0.84) return done();
      a.volume = Math.max(0, Math.min(1, elapsed * 18, (0.84 - elapsed) * 14));
      requestAnimationFrame(playExcerpt);
    };
    a.play().then(playExcerpt, done);
  }
  // A move pick or a digit redraws the card without changing its voice.
  rebindReader(control: HTMLButtonElement | null) {
    if (!this.reading || !control) return;
    this.reading = control;
    control.dataset.reading = "true";
    control.title = control.ariaLabel = "Stop reading";
  }
  /** The first encounter with a cue, or an explicit speaker or R request. */
  readAloud(
    id: Line | import("./longway").CuePath,
    control: HTMLButtonElement,
  ) {
    const stop =
      this.speaking &&
      (this.reading === control || this.audio?.dataset.cue === id);
    this.hush();
    if (stop) return;
    this.unlock();
    this.reading = control;
    const showReading = () => {
      control.dataset.reading = "true";
      control.title = control.ariaLabel = "Stop reading";
    };
    if (id !== "ranger") showReading();
    const sequence = this.sequence;
    const a = (this.audio ??= new Audio());
    const done = () => {
      if (sequence === this.sequence) this.hush();
    };
    a.onended = a.onerror = done;
    a.dataset.cue = id;
    a.src = url((id.startsWith("longway/") ? id : "snd/" + id) + ".mp3");
    a.volume = id === "ranger" ? openingVoice : 1;
    this.speaking = true;
    a.play().catch(done);
    // The prompt has 340 ms of lead-in and 430 ms after the last syllable.
    // Keep the queued cue cancellable, but light the button only for speech.
    if (id === "ranger") {
      const checkPrompt = () => {
        if (sequence !== this.sequence) return;
        if (a.currentTime >= 1.24) return done();
        if (a.currentTime >= 0.34 && !control.hasAttribute("data-reading"))
          showReading();
        requestAnimationFrame(checkPrompt);
      };
      requestAnimationFrame(checkPrompt);
    }
  }
  change(k: keyof typeof preferences) {
    preferences[k] = !preferences[k];
    if (k === "music" && !preferences.music) this.pickerBed?.pause();
    try {
      localStorage.setItem(
        "turntail-adventure-settings",
        JSON.stringify(preferences),
      );
    } catch {}
  }
}
export const sound = new Sound();
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    sound.hush();
    sound.pickerBed?.pause();
    sound.ctx?.suspend();
  } else if (sound.activated) sound.ctx?.resume().catch(() => {});
});

// The opening is its own mix. Keep its guide separate from the ordinary
// read/stop button so Settings can speak without losing the scene position.
export class OpeningMix {
  private picker?: GainNode;
  private score?: GainNode;
  private tracks = [
    ...openingCues,
    { at: narration, file: "snd/story.mp3", channel: "voice" } as const,
  ].map((cue) => {
    const { at, file, channel } = cue;
    const audio = new Audio(url(file));
    audio.dataset.cue = channel === "voice" ? "story" : channel;
    if (channel === "voice") audio.volume = openingVoice;
    const until = "until" in cue ? cue.until : Infinity;
    return { audio, at, channel, until, playing: false };
  });

  get speaking() {
    return this.tracks.some(
      (track) =>
        track.channel === "voice" &&
        track.playing &&
        !track.audio.ended &&
        track.audio.currentTime < 4.83,
    );
  }
  sync(seconds: number, voice: boolean, dissolve: number) {
    // Opening tracks already fade out. Bring in the picker's field theme
    // through its own gain and keep the beat running through the page change.
    const ctx = sound.ctx;
    if (dissolve > 0 && preferences.music && ctx) {
      if (!this.picker) {
        this.picker = ctx.createGain();
        this.picker.gain.value = 0;
        this.picker.connect(ctx.destination);
      }
      this.picker.gain.setTargetAtTime(
        Math.sin((Math.PI * dissolve) / 2),
        ctx.currentTime,
        0.01,
      );
      sound.step("field", this.picker);
    }
    for (const track of this.tracks) {
      const { audio, at, channel } = track;
      const position = seconds - at;
      const enabled = channel === "voice" ? voice : preferences[channel];
      if (ctx && channel === "music" && enabled) {
        if (!this.score) {
          this.score = ctx.createGain();
          ctx.createMediaElementSource(audio).connect(this.score);
          this.score.connect(ctx.destination);
        }
        // The score already dips 12 dB under the guide. Restore 5 dB
        // through both lines, let the whine breathe, then carry the chord
        // under the picker. Scene time keeps these ramps in sync on replay.
        const boost =
          5 * (ease(seconds, 12.75, 13.2) - ease(seconds, 17.88, 18.33)) +
          2.5 * ease(seconds, 18.93, 19.38);
        this.score.gain.setTargetAtTime(
          10 ** (boost / 20),
          ctx.currentTime,
          0.02,
        );
      }
      if (
        !enabled ||
        position < 0 ||
        seconds >= track.until ||
        position >= audio.duration
      ) {
        if (track.playing) audio.pause();
        track.playing = false;
      } else if (!track.playing) {
        // Compensate the measured MP3 startup latency on the action tracks.
        // The guide, replay and resumed tracks keep their full in-points.
        audio.currentTime = position + (at === 0 && seconds === 0 ? 0.042 : 0);
        track.playing = true;
        audio.play().catch(() => {}); // Autoplay restrictions must not stall the picker.
      } else if (
        audio.readyState >= 3 &&
        Math.abs(audio.currentTime - position) > 0.15
      ) {
        audio.currentTime = position;
      }
    }
  }
  pause(finished: boolean) {
    if (this.picker) {
      // Let the last notes ring on into the picker, mute on pause or rewind.
      this.picker.gain.setTargetAtTime(
        finished ? 1 : 0,
        this.picker.context.currentTime,
        0.01,
      );
      this.picker = undefined;
    }
    for (const track of this.tracks) {
      // Carry the last sustained chord under the live prompt. A second
      // pause happens on unmount, so ownership is transferred only once.
      if (finished && track.channel === "music" && !track.audio.paused) {
        sound.pickerBed = track.audio;
        track.audio.onended = () => {
          if (sound.pickerBed === track.audio) sound.pickerBed = undefined;
        };
      } else track.audio.pause();
      track.playing = false;
    }
  }
}

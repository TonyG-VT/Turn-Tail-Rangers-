import { eastEffects, type Track } from "./music";
import { MusicPlayer } from "./musicPlayer";
import { openingCues } from "./openingCues";
import { ease, narration } from "./opening";
import lines from "./lines.json";
const openingVoice = 10 ** (-2.8 / 20);
export type Line = keyof typeof lines;
export { eastEffects };
export type EastEffect = keyof typeof eastEffects;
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
  motion: !globalThis.matchMedia?.("(prefers-reduced-motion)").matches,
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
  private music?: MusicPlayer;
  private musicLevel = 0;
  private deviceVoice = false;
  private eastBus?: GainNode;
  private eastBuffers = new Map<EastEffect, Promise<AudioBuffer>>();
  private eastSources = new Set<AudioBufferSourceNode>();
  private wheels?: AudioBufferSourceNode;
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
  private eastBuffer(ctx: AudioContext, name: EastEffect) {
    let buffer = this.eastBuffers.get(name);
    if (!buffer) {
      buffer = fetch(url(eastEffects[name]))
        .then((response) => response.arrayBuffer())
        .then((data) => ctx.decodeAudioData(data));
      this.eastBuffers.set(name, buffer);
      buffer.catch(() => this.eastBuffers.delete(name));
    }
    return buffer;
  }
  // Warm the short clips on entry to Eastbank, never during chapter one.
  prepareEastFx() {
    if (!preferences.effects || !this.ctx) return;
    for (const name of Object.keys(eastEffects) as EastEffect[])
      this.eastBuffer(this.ctx, name);
  }
  private eastMix(ctx: AudioContext) {
    if (!this.eastBus) {
      const bus = ctx.createGain();
      bus.gain.value = this.speaking ? 0.27 : 0.45;
      const limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -3;
      limiter.knee.value = 3;
      limiter.ratio.value = 16;
      limiter.attack.value = 0.003;
      limiter.release.value = 0.2;
      bus.connect(limiter);
      limiter.connect(ctx.destination);
      this.eastBus = bus;
    }
    return this.eastBus;
  }
  private duckEastFx() {
    if (!this.eastBus || !this.ctx) return;
    this.eastBus.gain.setTargetAtTime(
      this.speaking ? 0.27 : 0.45,
      this.ctx.currentTime,
      this.speaking ? 0.08 : 0.5,
    );
  }
  eastFx(name: EastEffect) {
    const ctx = this.ctx;
    if (!ctx || !preferences.effects || document.hidden) return;
    if (name === "wheels" && this.wheels) return;
    if (name === "stop") this.stopWheels();
    const source = ctx.createBufferSource();
    if (name === "wheels") {
      this.wheels = source;
      source.loop = true;
    }
    this.eastSources.add(source);
    const release = () => {
      this.eastSources.delete(source);
      if (this.wheels === source) this.wheels = undefined;
    };
    source.onended = release;
    this.eastBuffer(ctx, name).then((buffer) => {
      // A pause or arrival can cancel a sound before decoding finishes.
      if (!this.eastSources.has(source)) return;
      source.buffer = buffer;
      source.connect(this.eastMix(ctx));
      source.start();
    }, release);
  }
  stopWheels() {
    if (!this.wheels) return;
    this.eastSources.delete(this.wheels);
    if (this.wheels.buffer) this.wheels.stop();
    this.wheels = undefined;
  }
  stopEastFx() {
    this.stopWheels();
    for (const source of this.eastSources)
      if (source.buffer) source.stop();
    this.eastSources.clear();
  }
  get playback() {
    return this.music?.playback;
  }
  private mixMusic() {
    const duck = this.speaking || this.deviceVoice;
    this.music?.level(this.musicLevel * (duck ? 0.4 : 1));
  }
  step(track: Track, level = 1, deviceVoice = false) {
    if (!this.activated || !preferences.music || !this.ctx || document.hidden)
      return;
    this.music ??= new MusicPlayer(this.ctx, url);
    this.musicLevel = level;
    this.deviceVoice = deviceVoice;
    this.mixMusic();
    this.music.play(track);
  }
  quietMusic() {
    this.musicLevel = 0;
    this.music?.level(0);
  }
  hush() {
    this.sequence++;
    const eastLine = this.speaking && this.audio?.dataset.cue?.startsWith("east");
    this.audio?.pause();
    this.speaking = false;
    // Eastbank can wait on a still card without stepping the music again.
    if (eastLine) this.mixMusic();
    this.duckEastFx();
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
    this.duckEastFx();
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
    control?: HTMLButtonElement,
  ) {
    const stop =
      this.speaking &&
      ((control && this.reading === control) || this.audio?.dataset.cue === id);
    this.hush();
    if (stop) return;
    this.unlock();
    this.reading = control;
    const showReading = () => {
      if (!control) return;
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
    if (id.startsWith("east")) this.mixMusic();
    this.duckEastFx();
    a.play().catch(done);
    // The prompt has 340 ms of lead-in and 430 ms after the last syllable.
    // Keep the queued cue cancellable, but light the button only for speech.
    if (id === "ranger") {
      const checkPrompt = () => {
        if (sequence !== this.sequence) return;
        if (a.currentTime >= 1.24) return done();
        if (a.currentTime >= 0.34 && !control?.hasAttribute("data-reading"))
          showReading();
        requestAnimationFrame(checkPrompt);
      };
      requestAnimationFrame(checkPrompt);
    }
  }
  /** Play a sequence of recorded cues one after another; hush() cancels all. */
  readSequence(
    ids: (Line | import("./longway").CuePath)[],
    control?: HTMLButtonElement,
  ) {
    if (!ids.length) return;
    if (ids.length === 1) {
      this.readAloud(ids[0], control);
      return;
    }
    const stop = this.speaking && !!control && this.reading === control;
    this.hush();
    if (stop) return;
    this.unlock();
    this.reading = control;
    if (control) {
      control.dataset.reading = "true";
      control.title = control.ariaLabel = "Stop reading";
    }
    const sequence = this.sequence;
    const a = (this.audio ??= new Audio());
    let index = 0;
    const playNext = () => {
      if (sequence !== this.sequence) return;
      if (index >= ids.length) {
        this.hush();
        return;
      }
      const id = ids[index++];
      a.onended = a.onerror = playNext;
      a.dataset.cue = id;
      a.src = url((id.startsWith("longway/") ? id : "snd/" + id) + ".mp3");
      a.volume = 1;
      this.speaking = true;
      if (id.startsWith("east")) this.mixMusic();
      this.duckEastFx();
      a.play().catch(playNext);
    };
    playNext();
  }
  change(k: keyof typeof preferences) {
    preferences[k] = !preferences[k];
    if (k === "effects" && !preferences.effects) this.stopEastFx();
    if (k === "music" && !preferences.music) {
      this.quietMusic();
      this.pickerBed?.pause();
    }
    try {
      localStorage.setItem(
        "turntail-adventure-settings",
        JSON.stringify(preferences),
      );
    } catch {}
  }
}
export const sound = new Sound();
globalThis.document?.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    sound.hush();
    sound.stopEastFx();
    sound.pickerBed?.pause();
    sound.ctx?.suspend();
  } else if (sound.activated) sound.ctx?.resume().catch(() => {});
});

// The opening is its own mix. Keep its guide separate from the ordinary
// read/stop button so Settings can speak without losing the scene position.
export class OpeningMix {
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
    // Let the original score finish over a single continuous field loop.
    const ctx = sound.ctx;
    if (dissolve > 0) sound.step("field", Math.sin((Math.PI * dissolve) / 2));
    else sound.quietMusic();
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
    if (!finished) sound.quietMusic();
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

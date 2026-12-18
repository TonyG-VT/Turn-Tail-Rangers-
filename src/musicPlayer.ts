import { loopSeconds, type Track } from "./music";

const lead = 0.12;
const fade = 1;

// Both sides of the cut were encoded with 120 ms of the opposite side
// attached. Blend the two encodings of the same 40 ms before looping so the
// next sample is adjacent even if the codec changed the waveform slightly.
function join(buffer: AudioBuffer, seconds: number) {
  const rate = buffer.sampleRate;
  const first = Math.round(lead * rate);
  const end = Math.round((lead + seconds) * rate);
  const n = Math.round(0.04 * rate);
  for (let c = 0; c < buffer.numberOfChannels; c++) {
    const samples = buffer.getChannelData(c);
    for (let i = 1; i <= n; i++) {
      const mix = (n - i) / (n - 1);
      samples[end - i] += (samples[first - i] - samples[end - i]) * mix;
    }
  }
}

export class MusicPlayer {
  private readonly bus: GainNode;
  private volume = 1;
  private requested?: Track;
  private current?: {
    track: Track;
    startedAt: number;
    source: AudioBufferSourceNode;
    gain: GainNode;
  };

  constructor(
    private ctx: AudioContext,
    private url: (file: string) => string,
  ) {
    this.bus = ctx.createGain();
    this.bus.connect(ctx.destination);
  }

  // Seconds into the audible loop, excluding the encoder lead. While a new
  // request decodes the old source still owns the playback position.
  get playback() {
    if (!this.current) return;
    const { track, startedAt } = this.current;
    return { track, position: (this.ctx.currentTime - startedAt) % loopSeconds[track] };
  }

  // Voice, settings and opening dissolve affect both sides of a crossfade.
  level(volume: number) {
    if (volume === this.volume) return;
    const time = volume < this.volume ? 0.04 : 0.16;
    this.bus.gain.setTargetAtTime(volume, this.ctx.currentTime, time);
    this.volume = volume;
  }

  play(track: Track) {
    if (track === this.requested) return;
    this.requested = track;
    if (track === this.current?.track) return;
    // Keep the old track playing until the new one is ready. Only retain
    // decoded audio for the playing sources, never all six long recordings.
    this.start(track).catch(() => {
      if (this.requested === track) console.warn("Could not play music", track);
    });
  }

  private async start(track: Track) {
    const ctx = this.ctx;
    const response = await fetch(this.url(`music/${track}.mp3`));
    const buffer = await ctx.decodeAudioData(await response.arrayBuffer());
    if (this.requested !== track || this.current?.track === track) return;

    join(buffer, loopSeconds[track]);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.loopStart = lead;
    source.loopEnd = lead + loopSeconds[track];
    const gain = ctx.createGain();
    source.connect(gain);
    gain.connect(this.bus);
    const combat =
      track === "battle-2" || track === "boss" || track === "boss-2";
    const now = ctx.currentTime;
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(combat ? 0.56 : 0.32, now + fade);
    source.start(now, lead);

    const previous = this.current;
    if (previous) {
      const out = previous.gain.gain;
      const level = out.value;
      out.cancelScheduledValues(now);
      out.setValueAtTime(level, now);
      out.linearRampToValueAtTime(0, now + fade);
      previous.source.stop(now + fade);
    }
    this.current = { track, startedAt: now, source, gain };
  }
}

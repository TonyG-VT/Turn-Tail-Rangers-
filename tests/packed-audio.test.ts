import { readFileSync, readdirSync } from "node:fs";
import { afterEach, expect, it, vi } from "vitest";
import { eastEffects } from "../src/music";
import { footfall, runEnd } from "../src/opening";
import { openingCues } from "../src/openingCues";
import { packedAudio } from "../tools/packed-audio.mjs";

it("lets the last pad finish and stops the track before replay", () => {
  const cue = openingCues.find(({ file }) => file === "opening/paws.mp3")!;
  const last = footfall(7, false, false);
  expect(cue.at).toBe(0);
  // The 76 ms pad starts 4 ms after the toe reaches its mark.
  expect(cue.until).toBeGreaterThanOrEqual(last + 0.08);
  expect(cue.until).toBeLessThanOrEqual(runEnd + 0.1);
});

it("embeds every track, effect and only requested dialogue in the one-file game", () => {
  expect(readdirSync("public/music").filter(name => name.endsWith(".ogg"))).toEqual([]);
  const audio = packedAudio({ story: true, eastRiver: true });
  const tracks = readdirSync("public/opening")
    .filter((name) => name.endsWith(".mp3"))
    .map((name) => "opening/" + name);
  const effects = readdirSync("public/snd")
    .filter((name) => name.startsWith("eastFx") && name.endsWith(".mp3"))
    .map((name) => "snd/" + name);
  expect(effects).toHaveLength(19);
  expect(Object.values(eastEffects).sort()).toEqual(effects.sort());

  expect(openingCues.map((cue) => cue.channel).sort()).toEqual([
    "effects",
    "effects",
    "music",
  ]);
  expect(Object.keys(audio).sort()).toEqual(
    [
      ...tracks,
      ...effects,
      "snd/eastRiver.mp3",
      "snd/story.mp3",
      "snd/trainOut.mp3",
      "music/field.mp3",
      "music/battle-2.mp3",
      "music/boss.mp3",
      "music/boss-2.mp3",
      "music/rail-2.mp3",
      "music/depths-2.mp3",
    ].sort(),
  );
  for (const file of Object.keys(audio)) {
    const [type, bytes] = audio[file].split(",");
    expect(type).toBe("data:audio/mpeg;base64");
    expect(bytes.length).toBeGreaterThan(0);
    expect(bytes).toBe(readFileSync("public/" + file, "base64"));
  }
});

afterEach(() => vi.unstubAllGlobals());

it("plays packed effects at contact, ducks under speech and cancels pending wheels", async () => {
  const audio = packedAudio({ eastRiver: true, eastBrake: true });
  vi.stubGlobal("window", { RANGER: audio });
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
  vi.stubGlobal("document", { addEventListener: vi.fn(), hidden: false });
  vi.stubGlobal("Audio", class {
    dataset = {};
    play = vi.fn(async () => {});
    pause = vi.fn();
  });
  const fetchAudio = vi.fn(async () => new Response());
  vi.stubGlobal("fetch", fetchAudio);
  const createGain = vi.fn(() => ({
    gain: {
      value: 0,
      setTargetAtTime: vi.fn(),
      setValueAtTime: vi.fn(),
      linearRampToValueAtTime: vi.fn(),
    },
    connect: vi.fn(),
  }));
  const ctx = {
    currentTime: 7,
    createGain,
    createDynamicsCompressor: () => ({
      threshold: {}, knee: {}, ratio: {}, attack: {}, release: {}, connect: vi.fn(),
    }),
    createBufferSource: vi.fn(() => ({
      loop: false, start: vi.fn(), stop: vi.fn(), connect: vi.fn(),
    })),
    decodeAudioData: vi.fn(async () => ({ numberOfChannels: 0, sampleRate: 48000 })),
  };
  const { sound } = await import("../src/sound");
  sound.ctx = ctx as unknown as AudioContext;
  sound.prepareEastFx();
  sound.eastFx("wheels");
  sound.stopWheels();
  sound.eastFx("wheels");
  sound.eastFx("wheels");
  sound.eastFx("crystal");
  const [cancelled, rolling, crystal] = ctx.createBufferSource.mock.results.map((r) => r.value);
  await vi.waitFor(() => expect(crystal.start).toHaveBeenCalledOnce());
  expect(ctx.createBufferSource).toHaveBeenCalledTimes(3);
  expect(cancelled.start).not.toHaveBeenCalled();
  expect(rolling.start).toHaveBeenCalledOnce();
  expect(rolling.loop).toBe(true);
  expect(crystal.loop).toBe(false);
  expect(fetchAudio).toHaveBeenCalledTimes(19);
  expect(fetchAudio).toHaveBeenCalledWith(audio[eastEffects.wheels]);
  const { gain } = createGain.mock.results[0].value;
  expect(gain.value).toBe(0.45);

  sound.readAloud("eastRiver");
  expect(sound.audio?.src).toBe(audio["snd/eastRiver.mp3"]);
  expect(gain.setTargetAtTime).toHaveBeenLastCalledWith(0.27, 7, 0.08);
  sound.readAloud("eastBrake");
  expect(sound.audio?.src).toBe(audio["snd/eastBrake.mp3"]);
  sound.hush();
  expect(gain.setTargetAtTime).toHaveBeenLastCalledWith(0.45, 7, 0.5);
  sound.eastFx("stop");
  expect(rolling.stop).toHaveBeenCalledOnce();
  sound.change("effects");
  expect(crystal.stop).toHaveBeenCalledOnce();
  sound.eastFx("wheels");
  expect(ctx.createBufferSource).toHaveBeenCalledTimes(4);

  // A spoken line can finish on a stationary card between music steps.
  sound.step("rail-2", 0.5);
  await vi.waitFor(() => expect(sound.playback?.track).toBe("rail-2"));
  const music = createGain.mock.results[1].value.gain;
  sound.readAloud("eastRiver");
  expect(music.setTargetAtTime).toHaveBeenLastCalledWith(0.2, 7, 0.04);
  ctx.currentTime = 10;
  sound.audio?.onended?.(new Event("ended"));
  expect(music.setTargetAtTime).toHaveBeenLastCalledWith(0.5, 10, 0.16);
  expect(sound.playback).toEqual({ track: "rail-2", position: 3 });
  sound.readAloud("eastBrake");
  sound.quietMusic();
  sound.hush();
  expect(music.setTargetAtTime).toHaveBeenLastCalledWith(0, 10, 0.04);
});

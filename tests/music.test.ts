import { afterEach, expect, it, vi } from "vitest";
import {
  eastMusic,
  loopSeconds,
  millbrookMusic,
  nextBossTrack,
  rangeMusic,
  trailMusic,
  type Track,
} from "../src/music";
import { MusicPlayer } from "../src/musicPlayer";

afterEach(() => vi.unstubAllGlobals());

// Exercise the real player with a silent Web Audio stand-in. Equal filenames
// alone wouldn't catch restarting the same recording on every question.
function player() {
  const gain = () => ({
    connect: vi.fn(),
    gain: {
      value: 0.32,
      setTargetAtTime: vi.fn(),
      setValueAtTime: vi.fn(),
      cancelScheduledValues: vi.fn(),
      linearRampToValueAtTime: vi.fn(),
    },
  });
  const context = {
    currentTime: 5,
    createGain: vi.fn(gain),
    createBufferSource: vi.fn(() => ({
      connect: vi.fn(),
      start: vi.fn(),
      stop: vi.fn(),
    })),
    decodeAudioData: vi.fn(async () => ({
      sampleRate: 48000,
      numberOfChannels: 0,
    })),
  };
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response()),
  );
  const music = new MusicPlayer(
    context as unknown as AudioContext,
    (name) => name,
  );
  return { music, context };
}

it.each([
  ["Gate", true, false, "battle-2"],
  ["Brack", true, true, "boss-2"],
  ["lift", false, false, "field"],
] as const)(
  "keeps one uninterrupted loop through the %s question and return",
  async (_, inFight, boss, track) => {
    const { music, context } = player();
    const game = {
      inFight,
      fight: { boss },
      j: {
        run: { page: inFight ? "brack" : "lift" },
        brackTrack: "boss-2" as const,
      },
      mode: inFight ? "choose" : "scene",
    };
    music.play(millbrookMusic(game));
    await vi.waitFor(() =>
      expect(context.createBufferSource).toHaveBeenCalledOnce(),
    );
    for (const mode of ["math", "math", "busy", inFight ? "plan" : "scene"]) {
      game.mode = mode;
      expect(millbrookMusic(game)).toBe(track);
      music.play(millbrookMusic(game));
    }
    expect(fetch).toHaveBeenCalledExactlyOnceWith(`music/${track}.mp3`);
    const source = context.createBufferSource.mock.results[0].value;
    expect(source.loop).toBe(true);
    expect(source.start).toHaveBeenCalledOnce();
    expect(source.stop).not.toHaveBeenCalled();
  },
);

it("starts the next loop before fading out the previous one and ignores a stale decode", async () => {
  const { music, context } = player();
  expect(music.playback).toBeUndefined();
  music.play("field");
  await vi.waitFor(() =>
    expect(context.createBufferSource).toHaveBeenCalledOnce(),
  );
  const first = context.createBufferSource.mock.results[0].value;
  expect(first.loopEnd - first.loopStart).toBeCloseTo(69.89);
  context.currentTime = 9;
  music.play("rail-2");
  music.play("battle-2");
  expect(music.playback).toEqual({ track: "field", position: 4 });
  expect(first.stop).not.toHaveBeenCalled();
  await vi.waitFor(() =>
    expect(first.stop).toHaveBeenCalledExactlyOnceWith(10),
  );
  expect(context.createBufferSource).toHaveBeenCalledTimes(2);
  const second = context.createBufferSource.mock.results[1].value;
  expect(second.loopEnd - second.loopStart).toBeCloseTo(64.89);
  expect(second.start).toHaveBeenCalledExactlyOnceWith(9, 0.12);
  expect(music.playback).toEqual({ track: "battle-2", position: 0 });
  expect(
    context.createGain.mock.results[1].value.gain.linearRampToValueAtTime,
  ).toHaveBeenLastCalledWith(0, 10);
});

it("keeps one source through the die, failed escape and next reeds turn", async () => {
  const { music, context } = player();
  const reeds = { phase: "lunge" };
  const game = {
    inFight: false,
    fight: { boss: false },
    j: { run: { page: "creek", reeds }, brackTrack: "boss" as const },
  };
  music.play(millbrookMusic(game));
  await vi.waitFor(() => expect(context.createBufferSource).toHaveBeenCalledOnce());
  for (const phase of ["fight", "roll", "reply", "fight", "reply"]) {
    reeds.phase = phase;
    expect(millbrookMusic(game)).toBe("battle-2");
    music.play(millbrookMusic(game));
  }
  expect(fetch).toHaveBeenCalledExactlyOnceWith("music/battle-2.mp3");
  const source = context.createBufferSource.mock.results[0].value;
  expect(source.start).toHaveBeenCalledOnce();
  expect(source.stop).not.toHaveBeenCalled();
});

it("uses one theme in Millbrook and scores only the encounter at the reeds", () => {
  const run = { page: "creek", reeds: { phase: "walk" } };
  const game = {
    inFight: false,
    fight: { boss: false },
    j: { run, brackTrack: "boss" as const },
  };
  for (const phase of ["walk", "lunge", "fight", "roll", "reply", "pins", "pool", "stones"]) {
    run.reeds.phase = phase;
    const expected: Track = ["walk", "pins", "pool", "stones"].includes(phase)
      ? "field"
      : "battle-2";
    expect(millbrookMusic(game)).toBe(expected);
  }
  for (const page of ["lodge", "home", "lift", "brack", "victory"]) {
    run.page = page;
    expect(millbrookMusic(game)).toBe("field");
  }
});

it("preserves the railway location or opponent through school", () => {
  for (const map of ["square", "market", "mine", "station", "hall"]) {
    const before = trailMusic({ view: "world", map });
    expect(
      trailMusic({ view: "school", work: { source: "delivery" }, map }),
    ).toBe(before);
  }
  for (const enemy of ["foreman", "clatter"]) {
    const s = { map: "mine", clash: { enemy }, work: { source: "combat" } };
    for (const view of ["battle", "school", "battle", "lost"])
      expect(trailMusic({ ...s, view })).toBe(
        enemy === "foreman" ? "boss" : "battle-2",
      );
  }
  expect(trailMusic({ view: "ride", map: "mine" })).toBe("rail-2");
  expect(trailMusic({ view: "world", map: "mine" })).toBe("depths-2");
});

it("keeps the guardian, arcade or area music in later study screens", () => {
  for (const view of ["fight", "study", "break", "study", "fight"])
    expect(
      rangeMusic({ view, pending: { job: "battle" } }, "Honeyhill", false),
    ).toBe("boss");
  expect(rangeMusic({ view: "game" }, "Honeyhill", true)).toBe("rail-2");
  expect(
    rangeMusic({ view: "study", pending: { job: "post" } }, "Honeyhill", false),
  ).toBe("rail-2");
  for (const view of ["world", "study", "world"])
    expect(
      rangeMusic({ view, pending: { job: "hinge" } }, "Sunken City", false),
    ).toBe("depths-2");
});

it("keeps Eastbank above ground on the train theme and the mine below it", () => {
  for (const map of ["east", "station", "hall"])
    expect(trailMusic({ map, view: "world" })).toBe("rail-2");
  expect(trailMusic({ map: "mine", view: "world" })).toBe("depths-2");
});

it("scores Eastbank on foot, on board and at scene cuts", () => {
  const walk = { phase: "walk", map: "east" } as const;
  for (const map of ["east", "station", "hall"])
    expect(eastMusic({ ...walk, map })).toBe("rail-2");
  for (const map of ["vault", "river", "mine", "yard", "repair", "forge"]) {
    expect(eastMusic({ ...walk, map })).toBe("depths-2");
    expect(eastMusic({ phase: "ride", map }, { audio: map })).toBe("rail-2");
  }
  expect(eastMusic({ phase: "post", map: "forest" })).toBe("field");
  const cut = { phase: "cue", map: "repair" } as const;
  expect(eastMusic({ ...cut, ride: { arrival: false } }, { audio: "repair" })).toBe("rail-2");
  expect(eastMusic({ ...cut, ride: { arrival: true } }, { audio: "repair" })).toBe("depths-2");
  for (const [audio, track] of [
    ["station", "rail-2"], ["ride", "rail-2"], ["forest", "field"],
    ["clatter", "battle-2"], ["wild", "battle-2"], ["foreman", "boss"],
    ["boss-2", "boss-2"], ["help", "depths-2"],
  ])
    expect(eastMusic({ ...cut, cue: { audio } })).toBe(track);
});

it.each([
  ["hall", undefined, "rail-2"],
  ["mine", undefined, "depths-2"],
  ["east", "wild", "battle-2"],
  ["yard", "clatter", "battle-2"],
  ["forge", "foreman", "boss"],
  ["forge", "foreman", "boss-2"],
] as const)(
  "keeps the %s load with %s on one %s source across help, answer and return",
  async (map, encounter, track) => {
    const { music, context } = player();
    const state: Parameters<typeof eastMusic>[0] = {
      phase: encounter ? "fight" : "walk",
      map,
      fight: encounter && { encounter },
      bossTrack: track === "boss" ? "boss" : "boss-2",
    };
    music.play(eastMusic(state));
    await vi.waitFor(() => expect(music.playback?.track).toBe(track));
    const start = context.currentTime;
    for (const phase of ["load", "load", "cue", state.phase] as const) {
      context.currentTime += 2;
      music.level(phase === "cue" ? 0.4 : 1);
      music.play(eastMusic({ ...state, phase }, { audio: map }));
      expect(music.playback).toEqual({ track, position: context.currentTime - start });
    }
    context.currentTime = start + loopSeconds[track] + 1.5;
    expect(music.playback?.position).toBeCloseTo(1.5);
    expect(fetch).toHaveBeenCalledExactlyOnceWith(`music/${track}.mp3`);
    expect(context.createBufferSource).toHaveBeenCalledOnce();
    const source = context.createBufferSource.mock.results[0].value;
    expect(source.start).toHaveBeenCalledExactlyOnceWith(start, 0.12);
    expect(source.stop).not.toHaveBeenCalled();
  },
);

it("alternates only on a new Foreman attempt, including an immediate retry", async () => {
  const { music, context } = player();
  const fight = { phase: "fight", map: "forge", fight: { encounter: "foreman" } } as const;
  expect(eastMusic({ ...fight, phase: "load" }, { audio: "boss-2" })).toBe("boss-2");
  let bossTrack = nextBossTrack();
  for (const track of ["boss", "boss-2", "boss"]) {
    const attempt = { ...fight, bossTrack };
    music.play(eastMusic(attempt));
    await vi.waitFor(() => expect(music.playback?.track).toBe(track));
    music.play(eastMusic(structuredClone(attempt)));
    bossTrack = nextBossTrack(bossTrack);
  }
  expect(context.createBufferSource).toHaveBeenCalledTimes(3);
});

it("alternates on new boss attempts, never on a question or a break", () => {
  const first = nextBossTrack();
  const second = nextBossTrack(first);
  expect([first, second, nextBossTrack(second)]).toEqual(["boss", "boss-2", "boss"]);
  for (const bossTrack of [first, second]) {
    for (const view of ["battle", "school", "lost"])
      expect(trailMusic({ map: "mine", view, bossTrack, clash: {enemy: "foreman"}, work: {source: "combat"} })).toBe(bossTrack);
    for (const view of ["fight", "study", "break"])
      expect(rangeMusic({view, pending: {job: "battle"}}, "Forest", false, bossTrack)).toBe(bossTrack);
  }
});

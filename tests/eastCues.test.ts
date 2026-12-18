import { existsSync, readdirSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import lines from "../src/lines.json";
import { eastEffects } from "../src/music";
import { preferences, sound } from "../src/sound";
import type { Cue, EastLanes, EastState } from "../src/east/contract";
import { caption, cueSequence, eastCues, finished, present, sayCue } from "../src/east/cues";
import { dispatch, stamp } from "../src/east/route";

function cue(id: string): Cue {
  return { id, scene: "east", actors: ["otto"], contacts: {}, audio: "east" };
}

const state: EastState = {
  version: 1, profile: "home", stop: 0, phase: "cue", map: "east",
  active: "fox", waiting: "pup", roster: ["fox", "pup"], grown: [],
  crumb: { id: "pup", name: "Crumb" }, marks: { fox: 9, pup: 4 },
  gear: { jacket: true, shell: "worn", magnet: false, lining: false, padding: false,
    trim: false, pass: false, snacks: 0, charms: 0, forked: false },
  purse: { coins: 10, xp: 0, crystals: 0 }, rewards: [], lastActionId: 0,
  cue: cue("row33.1"),
};
const api: Pick<EastLanes, "present" | "sayCue" | "finished"> = { present, sayCue, finished };

beforeEach(() => {
  // The other lanes import caption in Node without a browser or an audio device.
  vi.spyOn(sound, "readAloud").mockImplementation(() => {});
  vi.spyOn(sound, "step");
  vi.spyOn(sound, "eastFx");
});

afterEach(() => {
  vi.restoreAllMocks();
  preferences.voice = true;
});

describe("Eastbank lines", () => {
  it("covers the surviving plan rows with no gaps or retired dialogue", () => {
    // Last part of each original row, excluding the bench, growth and invitation.
    const rows = {
      33: 2, 34: 4, 35: 4, 36: 3, 37: 4, 38: 5, 39: 2, 40: 3, 41: 1,
      42: 5, 43: 3, 45: 4, 46: 3, 47: 5, 48: 2, 49: 6, 59: 4, 60: 2,
      61: 6, 62: 6, 63: 2, 64: 3, 66: 2, 67: 4, 68: 3, 69: 6, 70: 3,
      71: 1, 72: 3, 73: 6, 74: 3, 91: 2, 93: 1, 98: 1, 102: 1, 104: 1,
      106: 1, 108: 1, 110: 1, 113: 1, 114: 1, 117: 1, 119: 1, 123: 1,
      125: 2, 126: 2, 127: 1, 131: 1, 133: 1, 136: 1, 137: 1, 139: 1, 140: 1,
    };
    const plan = Object.entries(rows).flatMap(([row, n]) => [
      ...(Number(row) === 39 ? ["row39.0"] : []),
      ...Array.from({ length: n }, (_, i) => `row${row}.${i + 1}`),
    ]);
    expect(Object.keys(eastCues).filter(id => !id.endsWith("b") && id !== "row47.5s")).toEqual(plan);
    expect(new Set([
      ...plan.flatMap(id => cueSequence(id)), "row47.5s", "row49.5b", "row71.1b",
    ])).toEqual(new Set(Object.keys(eastCues)));
  });

  it("pairs each recording with one caption and a human speaker", () => {
    const keys = Object.keys(lines).filter(key => key.startsWith("east"));
    const entries = Object.values(eastCues);
    expect(entries.map(c => c.key).sort()).toEqual(keys.sort());
    const files = readdirSync("public/snd").filter(f => /^east(?!Fx).*\.mp3$/.test(f));
    expect(entries.map(c => c.file).sort()).toEqual(files.map(f => "snd/" + f).sort());
    for (const [id, c] of Object.entries(eastCues)) {
      expect(c.key).toMatch(/^east[A-Z][a-zA-Z]+$/);
      expect(["Otto", "Tess", "Narrator", "Mara"]).toContain(c.speaker);
      expect(caption(id)).toBe(lines[c.key]);
      expect(c.caption.trim()).not.toBe("");
      expect(c.file).toBe(`snd/${c.key}.mp3`);
      expect(existsSync("public/" + c.file)).toBe(true);
    }
    expect(eastCues["row33.1"].speaker).toBe("Otto");
    expect(eastCues["row34.3"].speaker).toBe("Tess");
    expect(eastCues["row39.1"].speaker).toBe("Mara");
    expect(eastCues["row59.1"].speaker).toBe("Narrator");
  });

  it("splits the loads and waits for a later reopening after a hit", () => {
    for (const id of ["row35.3", "row47.5", "row73.6", "row91.1", "row93.1"])
      expect(cueSequence(id)).toEqual([id, id + "b"]);
    expect(cueSequence("row71.1")).toEqual(["row71.1"]);
    expect(cueSequence("row71.1", { reopening: true })).toEqual(["row71.1b"]);
  });

  it("speaks the same variant the child sees, including a renamed pup", () => {
    const map = cue("row49.5");
    expect(present(state, map)).toBe(eastCues["row49.5"]);
    expect(sound.readAloud).toHaveBeenLastCalledWith("eastCrumbCloser", undefined);
    const custom = { ...state, crumb: { ...state.crumb, name: "Dusty" } };
    expect(present(custom, map)).toBe(eastCues["row49.5b"]);
    expect(sound.readAloud).toHaveBeenLastCalledWith("eastCloser", undefined);
    expect(map.id).toBe("row49.5");
  });

  it("keeps captions when muted and never reads a motion or unknown ID", () => {
    preferences.voice = false;
    expect(present(state, cue("row33.2"))).toBe(eastCues["row33.2"]);
    expect(sound.eastFx).not.toHaveBeenCalled();
    preferences.voice = true;
    for (const id of Object.keys(eastEffects)) {
      api.present(state, cue(id));
      expect(sound.eastFx).toHaveBeenLastCalledWith(id);
    }
    for (const id of ["pup", "constructor", "row65.1", "row62.7", "row68.4"]) {
      api.sayCue(cue(id));
      expect(caption(id)).toBe("");
    }
    expect(sound.readAloud).not.toHaveBeenCalled();
  });

  it("keeps the quiet mine mix for a spoken load prompt and its hint", () => {
    for (const id of ["row43.2", "row73.1"]) {
      const prompt = { ...cue(id), scene: "river", audio: "river" };
      const entry = present({ ...state, phase: "load", map: "river" }, prompt);
      expect(entry?.caption).toBe(caption(id));
      expect(sound.readAloud).toHaveBeenLastCalledWith(entry?.key, undefined);
      expect(sound.step).toHaveBeenLastCalledWith("depths-2", 0.65);
    }
  });

  it("replays the line without advancing or playing the sound of the brake", () => {
    const first = cue("row33.1");
    api.present(state, first);
    api.sayCue(first);
    expect(sound.readAloud).toHaveBeenCalledTimes(2);
    expect(sound.step).toHaveBeenCalledExactlyOnceWith("rail-2", 1);
    expect(sound.eastFx).not.toHaveBeenCalled();
    const token = stamp(state);
    expect(dispatch(state, api.finished(token, "row33.2"))).toBe(state);
    const command = api.finished(token, first.id);
    const next = dispatch(state, command);
    expect(next.phase).toBe("walk");
    expect(dispatch(next, command)).toBe(next);
  });
});

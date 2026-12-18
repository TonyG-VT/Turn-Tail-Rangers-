import { describe, expect, it, vi } from "vitest";
import { existsSync } from "node:fs";
import type { Cue, EastLanes, EastState } from "../src/east/contract";
import { dispatch, stamp } from "../src/east/route";
import { closeStage, finished, pauseStage, present, replayStage, scenes, shotFor, stageFrame } from "../src/east/stage";

vi.mock("../src/portraits", () => ({ portrait: (key: string) => key }));
const wide = { width: 1280, height: 800 }, upright = { width: 768, height: 1024 };
const sample: EastState = {
  version: 1, profile: "home", stop: 1, phase: "cue", map: "east",
  active: "turtle", waiting: "bat", roster: ["turtle", "bat", "pup", "claw"],
  grown: ["turtle", "bat"], marks: {}, crumb: {id: "pup", name: "Dot"},
  gear: {jacket: true, shell: "worn", magnet: true, lining: true, padding: false,
    pass: false, trim: true, forked: false, snacks: 0, charms: 0},
  purse: {coins: 0, crystals: 0, xp: 0}, rewards: [], lastActionId: 37,
};
const cue = (scene: string, id = scene): Cue =>
  ({ scene, id, actors: ["turtle", "pup", "bat"], audio: "east", contacts: {} });
const at = (scene: string, t = 1800) => stageFrame(sample, cue(scene), wide, t);
const part = (scene: string, id: string, t?: number) => at(scene,t).sprites.find(s => s.actor === id)!;

describe("Eastbank presentation", () => {
  it("keeps a single track under the near wheels and omits extra rail bars on station and parked floors", () => {
    for (const scene of ["arrival", "brake", "stopped", "traffic"]) {
      const frame = at(scene, 550);
      expect(frame.sprites.filter(s => s.key === "east/rail"), scene).toHaveLength(0);
      const otto = frame.sprites.find(s => s.actor === "otto")!;
      expect(otto.y, scene).toBeGreaterThanOrEqual(420);
    }
    for (const scene of ["ticket", "yard", "shipment", "found", "express", "vault-door"]) {
      expect(at(scene, 550).sprites.filter(s => s.key === "east/rail"), scene).toHaveLength(0);
    }
    expect(at("clear", 550).sprites.filter(s => ["east/rail", "east/shutoff"].includes(s.key))).toHaveLength(0);
    for (const scene of ["siding", "training"]) {
      const frame = at(scene, 550);
      const rails = frame.sprites.filter(s => s.key === "east/rail");
      expect(rails, scene).toHaveLength(1);
      const rail = rails[0];
      for (const wheel of frame.sprites.filter(s => s.actor === "wheel")) {
        const y = rail.y - rail.height * .36 + (wheel.x - rail.x) * Math.tan(rail.angle);
        expect(wheel.y, scene).toBeCloseTo(y);
      }
    }
  });
  it("pauses before first paint, replays just the line and retires an old presentation", async () => {
    const speech = vi.fn();
    const ready = vi.fn();
    const root = {clientWidth:1280,clientHeight:800,prepend:vi.fn()} as unknown as HTMLElement;
    const ctx = { canvas:wide, save:vi.fn(), restore:vi.fn(), translate:vi.fn(), scale:vi.fn(),
      drawImage:vi.fn(), fillRect:vi.fn(), createLinearGradient:()=>({addColorStop:vi.fn()}) };
    vi.stubGlobal("document", {hidden:false,addEventListener:vi.fn(),removeEventListener:vi.fn(),
      createElement:()=>({dataset:{},setAttribute:vi.fn(),getContext:()=>ctx,remove:vi.fn()})});
    vi.stubGlobal("ResizeObserver", class {observe(){} disconnect(){}});
    vi.stubGlobal("Image", class {async decode() {}});
    vi.stubGlobal("cancelAnimationFrame",vi.fn());
    try {
      const opts = {root, reduced:true, sayCue:speech, onReady:ready};
      const state = {...sample,phase:"load" as const};
      present(state, cue("station","row35.3"), opts);
      present(state, cue("station","row35.4"), opts);
      pauseStage(true,root);
      await vi.waitFor(()=>expect(ready).toHaveBeenCalledTimes(1));
      replayStage(root);
      expect(speech).not.toHaveBeenCalled();
      pauseStage(false,root);
      replayStage(root);
      expect(speech.mock.calls.map(([c])=>c.id)).toEqual(["row35.4","row35.4"]);
      expect(ready.mock.calls[0][0]).toEqual(stamp(state));
      expect(ready).toHaveBeenCalledTimes(1);
      closeStage(root);
      replayStage(root);
      expect(speech).toHaveBeenCalledTimes(2);
    } finally {
      closeStage(root);
      vi.unstubAllGlobals();
    }
  });
  it("uses the original stamp and ignores duplicate and stale finishes", () => {
    const api: Pick<EastLanes, "present" | "finished"> = { present, finished };
    const state = { ...sample, cue: cue("east", "row33.2") };
    const token = stamp(state);
    expect(dispatch(state, api.finished(token, "row33.1"))).toBe(state);
    const done = api.finished(token, state.cue.id);
    const next = dispatch(state, done);
    expect(next.phase).toBe("walk");
    expect(dispatch(next, done)).toBe(next);
    expect(dispatch({...state, lastActionId: 45}, done).phase).toBe("cue");
  });
  it("selects speech by row even at a cut, with no change on replay or restore", () => {
    const state = { ...sample, stop: 10, cue: cue("repair", "row38.4") };
    const saved = JSON.stringify(state);
    expect(shotFor(state, state.cue)).toBe("returned");
    const first = stageFrame(state, state.cue, upright, 500);
    expect(stageFrame(JSON.parse(saved), state.cue, upright, 500)).toEqual(first);
    expect(JSON.stringify(state)).toBe(saved);
    expect(shotFor({...sample, map:"repair", stop:8}, cue("repair","row38.2"))).toBe("stuck");
    expect(shotFor({...sample, stop:25}, cue("forest", "row49.5"))).toBe("map");
  });
  it.each([wide, upright])("keeps the work and biggest friends above the action rows in $width", view => {
    const files = new Set<string>();
    for (const [scene, stop, map, id] of scenes) {
      const state = { ...sample, stop, map };
      const input = cue(scene, id);
      const frame = stageFrame(state, input, view, 1500);
      expect(frame.shot, scene).toBe(scene);
      files.add(frame.place);
      expect(frame.sprites.length, scene).toBeGreaterThan(0);
      expect(frame.sprites.filter(s => s.actor === "tess").length).toBeLessThanOrEqual(1);
      for (const s of frame.sprites) {
        files.add(s.key);
        if (["turtle", "bat", "ranger", "pup"].includes(s.actor)) {
          expect(s.x - s.width/2, scene + s.key).toBeGreaterThanOrEqual(0);
          expect(s.x + s.width/2).toBeLessThanOrEqual(1000);
          expect((s.y + frame.top) * frame.scale).toBeLessThan(view.height - (view === wide ? 128 : 220));
        }
      }
      for (const p of Object.values(frame.contacts)) {
        expect(p.y).toBeGreaterThan(0);
        expect(p.y).toBeLessThan(.8);
      }
    }
    for (const file of files) expect(existsSync("public/" + file + ".webp"),file).toBe(true);
  });
  it("shows a stable final pose with reduced motion and leaves every count to C", () => {
    for (const [name] of scenes) {
      const input = cue(name);
      expect(stageFrame(sample, input, wide, 0, true)).toEqual(stageFrame(sample, input, wide, 850, true));
      expect(stageFrame({...sample,phase:"load"}, input, wide, 900).sprites).toHaveLength(0);
    }
    expect(at("capacity").sprites.filter(s => s.key === "crystal")).toHaveLength(10);
    expect(at("order").sprites.some(s => s.key === "crystal")).toBe(false);
  });
  it("stands the ranger beside the brake without a floating glove and respects the supplied normalized base", () => {
    const input = cue("stopped");
    input.contacts.brake = {x:.45,y:.66};
    for (const view of [wide, upright]) for (const t of [120, 400, 690]) {
      const frame = stageFrame(sample, input, view, t);
      expect(frame.sprites.find(s => s.actor === "hand")).toBeUndefined();
      expect(frame.sprites.find(s => s.key === "glove")).toBeUndefined();
      expect(frame.contacts.brake.x).toBeCloseTo(.45);
      expect(frame.contacts.brake.y).toBeCloseTo(.66);
      expect(frame.contacts["brake-knob"].y).toBeLessThan(frame.contacts.brake.y);
    }
    expect(part("brake","cart",28000)).toEqual(part("brake","cart",1000));
    expect(part("arrival", "otto").key).toBe("east/otto-worried");
    expect(part("brake", "otto").key).toBe("east/otto-worried");
    expect(part("stopped", "otto").key).toBe("otto");
    expect(part("traffic", "otto").key).toBe("east/otto-worried");
    expect(part("traffic", "tess").key).toBe("east/tess-worried");
    expect(part("tess", "tess").key).toBe("east/tess-worried");
    expect(part("theft", "tess").key).toBe("east/tess-worried");
    expect(part("home", "tess").key).toBe("tess");
  });
  it("opens before the crabs run, rolls the spare and lifts Dad with the elevator", () => {
    expect(part("open","crab-red",720)).toEqual(part("open","crab-red",0));
    expect(part("open","gate",720).y).toBeLessThan(part("open","gate",0).y);
    const start = part("returned","spare-wheel",0), end = part("returned","spare-wheel");
    expect(end.x - start.x).toBeCloseTo((end.angle-start.angle)*42.5);
    expect(part("lift","dad").y - part("lift","dad",0).y).toBeCloseTo(-156);
    expect(part("lift","lift").y - part("lift","lift",0).y).toBeCloseTo(-156);
    expect(part("home","dad").key).toBe("east/dad");
  });
  it("changes the affected part only, then blocks before sending the cart back", () => {
    expect(part("stripped","plate").y).toBeGreaterThan(part("clatter","plate").y);
    expect(part("strike","left",750).angle).not.toBe(0);
    expect(part("strike","right",750).angle).toBeCloseTo(0);
    expect(part("mend","right",750).angle).not.toBe(0);
    expect(part("exposed","left")).toBeUndefined();
    expect(part("exposed","core").key).toBe("east/core");
    expect(part("reverse","roller").angle).toBeLessThan(0);
    expect(part("incoming","roller").angle).toBeGreaterThan(0);
    expect(part("guard","guard",480)).toBeDefined();
    expect(part("guard","cart",480).x).toBeLessThan(part("guard","cart",1200).x);
    expect(part("clear","cart")).toBeUndefined();
    expect(part("pass","pass")).toBeDefined();
    expect(part("whistle","bird")).toBeDefined();
  });
});

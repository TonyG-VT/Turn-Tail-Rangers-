import { afterEach, expect, it, vi } from "vitest";
import { Journey } from "../src/journey";
import type { Millbrook } from "../src/main";
import { start } from "../src/battle";
import { story } from "../src/screens";

vi.mock("../src/sound", () => ({
  image: (name: string) => name,
  sound: { hush: vi.fn() },
  preferences: {},
}));
afterEach(() => vi.unstubAllGlobals());

function game() {
  const g = {
    mode: "scene", area: "village", fight: start(),
    avatar: { x: 500, z: 600 }, pet: { x: 505, z: 600 },
    seen: new Set(), keys: new Set(),
    cancelWalk: vi.fn(), setArea: vi.fn(),
    ui: { render: vi.fn(), fade: vi.fn() },
  } as unknown as Millbrook;
  g.j = new Journey(g);
  return g;
}

it("ignores a preview-only pointer on the title but allows explicit preview resume", async () => {
  const storage = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => storage.get(key),
    setItem: (key: string, value: string) => storage.set(key, value),
  });
  const a = game();
  await a.j.boot();
  a.j.slot = "preview";
  a.j.run.page = "story";
  a.j.save();
  storage.set("turntail-beyond-current", "preview");
  const b = game();
  await b.j.boot();
  expect(story(b, "")).not.toContain("Continue");
  b.j.act("resumePreview");
  expect(b.j.slot).toBe("preview");
  expect(b.j.run.session).toBe(a.j.run.session);
});

it("resumes the child's saved game after a newer scene preview or presentation", async () => {
  const a = game();
  await a.j.boot();
  a.j.run.page = "starter";
  a.j.run.skin = 1;
  a.j.save();
  for (const slot of ["preview", "demo", "sample"] as const) {
    a.j.slot = slot;
    a.j.run.skin = 0;
    a.j.run.page = "story";
    a.j.save();
    vi.stubGlobal("localStorage", { getItem: () => slot });
    const b = game();
    await b.j.boot();
    expect(story(b, "")).toContain("Continue");
    b.j.act("resume");
    expect(b.j.slot).toBe("home");
    expect(b.j.run).toMatchObject({ page: "starter", skin: 1 });
  }
});

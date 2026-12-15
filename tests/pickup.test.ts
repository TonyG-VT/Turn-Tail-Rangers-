import { expect, it, vi } from "vitest";
import { Range } from "../src/range";
import type { Trail } from "../src/trail";
import { createExpedition } from "../src/expedition";

vi.mock("../src/sound", () => ({ sound: { fx: vi.fn() } }));

function search(index: number) {
  const field = new Range({
    s: createExpedition("fox"),
    keys: new Set(),
    g: { j: { slot: "preview" } },
    save: vi.fn(),
  } as unknown as Trail);
  field.draw = vi.fn();
  field.goto(index);
  field.m.phase = "search";
  field.world();
  field.camera = { x: 100, y: 65, k: 0.9 };
  return field;
}

it("collects each tapped token on arrival across all 18 fields", () => {
  for (let index = 0; index < 18; index++) {
    const field = search(index);
    for (let i = 0; i < 3; i++) {
      const item = field.nodes.find((n) => n.id === "item" + i)!;
      const { x, y, k } = field.camera;
      // Third tap falls on the glow, just outside the old 57-unit box.
      field.point((item.x - x + (i === 2 ? 60 : 0)) * k, (item.y - y - 54) * k);
      expect(field.m.items).toHaveLength(i);
      for (let j = 0; j < 150 && field.path.length; j++) field.move(16);
      field.move(16);
      expect(field.m.items).toEqual([0, 1, 2].slice(0, i + 1));
    }
    expect(field.m.phase).toBe("flip");
  }
});

it("leaves tokens alone on ordinary walks or a cancelled approach", () => {
  const field = search(0);
  field.visit("item0");
  field.move(16);
  const item = field.nodes.find((n) => n.id === "item0")!;
  field.walk(item.x + 106, item.y);
  field.move(2000);
  expect(field.m.items).toEqual([]);
});

import { expect, it, vi } from "vitest";
import { readiness, submitWork, work } from "../src/academy";
import { createExpedition } from "../src/expedition";
import { handleWork, school } from "../src/trailUI";

vi.mock("../src/sound", () => ({ image: (id: string) => id }));

it("keeps berries in sync across steps, direct taps, retries and guided answers", () => {
  const s = createExpedition("fox");
  const w = (s.work = work(readiness[1], "ready"));
  w.counts[0] = 5;
  const change = (id: string, left: number, index = 0) => {
    handleWork(w, id, index);
    expect(w.counts[0]).toBe(left);
    expect(new Set(w.touched).size).toBe(5 - left);
    expect(school(s).match(/src="berry"[^>]*class="dim"/g) ?? []).toHaveLength(
      5 - left,
    );
  };
  change("plus", 5);
  change("minus", 4);
  change("minus", 3);
  change("touch", 2, 1);
  expect(submitWork(w)).toBe("miss");
  change("touch", 3, 1);
  change("plus", 4);
  change("touch", 3, 0);
  change("minus", 2);
  expect(w.touched).toContain(0);
  change("minus", 1);
  change("minus", 0);
  change("minus", 0);
  change("guide", 3);
  expect(submitWork(w)).toBe("ok");
});

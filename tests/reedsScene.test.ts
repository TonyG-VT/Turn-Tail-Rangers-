import { expect, it, vi } from "vitest";
import {
  arrive,
  atCreek,
  creekLine,
  enterReeds,
  type Reeds,
} from "../src/reeds";
import { reedsScene } from "../src/reedsScene";
import type { Run } from "../src/journey";
import type { Friend } from "../src/battle";

vi.mock("../src/sound", () => ({ image: (id: string) => id }));

function play(r: Reeds, ...actions: string[]) {
  return actions.reduce(
    (state, action) =>
      action === "arrive"
        ? arrive(state, "turtle")
        : atCreek(state, action, "turtle"),
    r,
  );
}

const fork = enterReeds(0);
const jump = play(fork, "planks", "arrive");
const decision = arrive(jump, "turtle");
function scene(r: Reeds, t = 0, starter: Friend = "turtle") {
  return reedsScene({ starter, skin: 0 } as Run, r, "", creekLine(r, t));
}

it("keeps six loose candidates and a question through every unsubmitted answer", () => {
  const tilted = play(fork, "high", "arrive", "tilt");
  for (let n = 0; n <= 6; n++) {
    const state = play(tilted, ...Array(n).fill("stone"));
    const page = scene(state);
    expect(page).toContain("6 + ? = 10");
    expect(page).not.toMatch(/6 \+ \d|6 \/ 10|6 \+ 4 = 10|four more stones/);
    expect(page.match(/viewBox="-82 -62 164 132"/g) ?? []).toHaveLength(6 - n);
    expect(page).toContain("waterThread");
    const checked = scene(play(state, "check"));
    if (n === 4) {
      expect(checked).toContain("6 + 4 = 10 ✓");
      expect(checked).not.toContain("waterThread");
    } else {
      expect(checked).toContain("6 + ? = 10");
      expect(checked).toContain(
        n < 4
          ? "Try adding more stones."
          : "There are too many stones. Take one out.",
      );
      expect(checked).toContain(n < 4 ? "stoneRim level" : "stoneRim tipped");
    }
  }
});
it("places the leaf on a pad before the swimmer and keeps aim above the party", () => {
  const lunge = scene(jump);
  expect(lunge.indexOf("resident leaf onPad")).toBeGreaterThan(0);
  expect(lunge.indexOf("resident leaf onPad")).toBeLessThan(
    lunge.indexOf("resident swimmer"),
  );
  const aimed = scene(play(decision, "leaf", "strike", "bite"));
  expect(aimed).toContain('class="aimLines"');
  expect(aimed).toContain("M285 354");
  expect(aimed).toContain("Choose who Pebble hits");
  expect(aimed).toContain("Tips the leaf, and they lose 1 ♥");
  expect(aimed).toContain("They lose 3 ♥<br>You lose 2 ♥");
});

it("shows the exact preview, keeps the old hearts until impact, and never narrates a partial heal as three", () => {
  const aim = play(decision, "swimmer", "strike", "bite");
  expect(scene(aim)).toContain("The swimmer gets 3 ♥ back");
  expect(scene(play(aim, "shove"))).toContain("They lose 3 ♥<br>No splash");
  expect(scene(play(aim, "flame"))).toContain("You block the splash");
  const paid = play(aim, "go");
  const start = scene(paid);
  expect(start).toMatch(/beforeSplash.*10\/10/);
  expect(start).toMatch(/afterSplash.*8\/10/);
  expect(start).toContain('data-impact="strike"');
  expect(start).not.toContain("brookLine");
  expect(scene(paid, 0.51)).toContain('data-cue="reedHeal"');
  const partial = play(aim, "split", "leaf", "go");
  expect(scene(partial, 0.8)).toContain("The leaf gave the swimmer 2 ♥");
  expect(scene(partial, 0.8)).not.toContain("brookLine");
  const sizzle = arrive(jump, "fox");
  const alone = play(sizzle, "swimmer", "strike", "flame", "go", "arrive");
  expect(scene(alone, 0, "fox")).toMatch(/data-act="brook:guard"[^>]+disabled/);
});
it("keeps pool and book as siblings and gives the call the stage to itself", () => {
  const page = play(
    {
      ...fork,
      phase: "pool",
      tilted: true,
      fitted: 4,
      mark: "turtle",
      pins: "repair",
    },
    "book",
  );
  expect(scene(page).replace(/>\s+</g, "><")).toContain(
    '</div></div></div><div class="fieldPage paperPanel">',
  );
  const call = play(page, "invite");
  expect(scene(call)).not.toContain("brookLine");
  expect(scene(call)).toContain('data-phase="call"');
  const invited = scene(play(call, "arrive"));
  expect(invited).toContain('data-cue="poolDive"');
  expect(invited).toContain("Pebble will stay with you.");
});

it("demonstrates the leaf retreat with a whole caption and returns no rewards", () => {
  const miss = [
    "swimmer",
    ...Array(5).fill(["strike", "bite", "go", "arrive"]).flat(),
  ];
  const demo = play(decision, ...miss, "retry", ...miss, "example");
  const html = scene(demo);
  expect(html).toContain('data-cue="reedShow1"');
  expect(html).toContain("Step 1: Hit the one with the leaf");
  expect(html).toContain("foe leaf retreat");
  expect(html).not.toContain('data-act="brook:go"');
  expect(demo.pins).toBeUndefined();
});

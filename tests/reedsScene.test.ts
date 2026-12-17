import { expect, it, vi } from "vitest";
import {
  arrive,
  atCreek,
  creekLine,
  enterReeds,
  type Reeds,
} from "../src/reeds";
import { reedsScene } from "../src/reedsScene";
import { stoneRim } from "../src/reedsArt";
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
      const cue = n < 4 ? "poolShort" : "poolOver";
      expect(checked).toContain(`data-cue="${cue}"`);
      expect(checked).toContain(
        n < 4 ? "Try adding more stones." : "Tap Undo until you have ten.",
      );
      expect(checked).not.toContain("Take one out.");
      expect(checked).toContain(n < 4 ? "stoneRim level" : "stoneRim tipped");
    }
  }
});
it("places all six candidates on the lower rim and seats four without moving them", () => {
  const positions = (n: number, sealed = false) =>
    Array.from(
      stoneRim(n, true, sealed).matchAll(
        /translate\(([\d.]+) ([\d.]+)\) scale\([\d.]+ [\d.]+\) rotate\(/g,
      ),
      ([, x, y]) => [Number(x), Number(y)],
    );
  for (let n = 1; n <= 6; n++) {
    const stones = positions(n);
    expect(stones).toHaveLength(n + 6);
    expect(stones.filter(([, y]) => y > 310)).toHaveLength(n);
    for (const [i, [x, y]] of stones.entries()) {
      for (const [a, b] of stones.slice(i + 1))
        expect(Math.hypot(a - x, b - y)).toBeGreaterThan(80);
    }
  }
  expect(positions(4, true)).toEqual(positions(4));
});

it.each(["fight", "repair"] as const)(
  "lets either award tile open its own preview after %s",
  (pins) => {
    const reward: Reeds = { ...fork, phase: "pins", pins };
    const page = scene(reward);
    expect(page).toContain("See your pins");
    for (const pin of ["shell", "hook"] as const) {
      expect(page).toContain(
        `<button class="earnedPin" data-act="brook:${pin}"`,
      );
      const preview = play(reward, pin);
      expect(preview).toMatchObject({ phase: "strap", selected: pin, pins });
      expect(preview.worn).toBeUndefined();
      const screen = scene(preview);
      expect(screen).not.toContain("Put it on");
      expect(screen).toContain("Unavailable here");
      expect(screen.includes('data-act="brook:wear"')).toBe(pin === "shell");
      if (pin === "hook") expect(screen).toContain("Try the shell pin.");
      // Saved hook equipment and its battle effect are still supported.
      expect(play(preview, "wear", "pool")).toMatchObject({ worn: pin, pins });
    }
  },
);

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

it("shows and announces the worn shell at the first damaging splash, even if the leaf heals", () => {
  const ready = arrive({ ...jump, pins: "fight", worn: "shell" }, "turtle");
  const guarded = play(ready, "guard", "arrive");
  expect(guarded.reply?.shell).toBeFalsy();
  const aim = play(guarded, "swimmer", "strike", "bite");
  expect(scene(aim)).not.toContain('class="brookPin"');
  const paid = play(aim, "go");
  expect(paid.reply).toMatchObject({ hurt: 0, absorb: 0, saved: 2, healed: 3 });
  expect(paid.fight?.hp).toBe(10);
  expect(creekLine(paid, 0.38)).toBeUndefined();
  expect(creekLine(paid, 0.39)).toBe("shellSave");
  const page = scene(paid, 0.6);
  expect(page).toContain('data-cue="shellSave"');
  expect(page).toContain('class="brookPin"');
  expect(page).toContain("The leaf gave the swimmer 3 ♥");
  expect(page).not.toContain(" shield");
  const next = play(
    JSON.parse(JSON.stringify(paid)),
    "arrive",
    "strike",
    "bite",
    "go",
  );
  expect(next.fight?.hp).toBe(8);
  expect(scene(next, 0.6)).not.toContain('class="brookPin"');
  expect(creekLine(next, 0.6)).toBe("reedHeal");
});

it("reads the pin again on rematches and keeps the shell through a fully shielded splash", () => {
  const pool: Reeds = { ...fork, phase: "pool", pins: "fight", worn: "shell" };
  const ready = play(pool, "rematch", "swimmer", "strike", "flame", "go");
  expect(ready.reply).toMatchObject({ hurt: 0, absorb: 2, shell: false });
  const hit = play(ready, "arrive", "strike", "bite", "go");
  expect(hit.reply).toMatchObject({ hurt: 0, absorb: 1, saved: 1 });
  expect(creekLine(hit, 0.39)).toBe("shellOne");
  expect(scene(hit)).toMatch(/beforeSplash.*10\/10 · 1 shield/);
  const hook = play(
    { ...pool, worn: "hook" },
    "rematch",
    "leaf",
    "strike",
    "bite",
    "go",
  );
  expect(hook.fight?.hp).toBe(8);
  expect(hook.reply?.shell).toBeFalsy();
  // B9c copied no pin into an in-progress creek fight.
  const lost: Reeds = {
    ...decision,
    worn: "shell",
    fight: { ...decision.fight!, hp: 0, outcome: "lost" },
  };
  const again = play(lost, "retry", "leaf", "strike", "bite", "go");
  expect(again.reply).toMatchObject({ hurt: 0, saved: 2 });
});

it("shows the exact preview, keeps the old hearts until impact, and never narrates a partial heal as three", () => {
  const aim = play(decision, "swimmer", "strike", "bite");
  expect(scene(aim)).toContain("The swimmer gets 3 ♥ back");
  expect(scene(play(aim, "shove"))).toContain(
    "They lose 3 ♥<br>They can't splash you",
  );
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

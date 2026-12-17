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

it("hides countable hints until Help on M2 and waits for a typed answer", () => {
  const tilted = play(fork, "high", "arrive", "tilt");
  const page = scene(tilted);
  expect(page).toContain("6 + ? = 10");
  expect(page).toContain("stoneHeap");
  expect(page).not.toMatch(/poolGap|stoneTray|brook:stone|6 \+ 4/);
  expect(page).toMatch(/brook:check"[^>]*disabled/);
  expect(scene(play(tilted, "help")).match(/class="poolGap lit"/g)).toHaveLength(4);
  const placing = play(tilted, "help", "help", "stone");
  expect(scene(placing)).toContain('data-act="brook:undo0"');
  expect(scene(placing)).toContain('data-act="brook:stone"');
  const attempt = play(placing, "digit4");
  expect(scene(attempt)).toContain("6 + 4 = 10");
  expect(scene(attempt)).toContain("waterThread");
  const fixed = scene(play(attempt, "check", "arrive"));
  expect(fixed).toContain("6 + 4 = 10 ✓");
  expect(fixed).not.toContain("waterThread");
});

it("shows five loose stones with four gaps on M1 and one bounce on overflow", () => {
  const r = atCreek(play(fork, "high", "arrive"), "tilt", "turtle", { lastAlone: false });
  const page = scene(r);
  expect(page.match(/class="poolGap"/g)).toHaveLength(4);
  expect(page.match(/viewBox="-82 -62 164 132"/g)).toHaveLength(5);
  expect(page).toContain("Outside");
  expect(page).toContain("brook:stone");
  const overflow = scene(play(r, "digit9", "digit9", "check"));
  expect(overflow.match(/class="stoneBounce"/g)).toHaveLength(1);
  expect(overflow.match(/class="stoneIn"/g)).toHaveLength(4);
});
it("fits four on the lower rim and seats them without moving them", () => {
  const positions = (n: number, sealed = false) =>
    Array.from(
      stoneRim(n, true, sealed).matchAll(
        /translate\(([\d.]+) ([\d.]+)\) scale\([\d.]+ [\d.]+\) rotate\(/g,
      ),
      ([, x, y]) => [Number(x), Number(y)],
    );
  for (let n = 1; n <= 4; n++) {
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
  "shows the shell and lets the child put it on at the %s award",
  (pins) => {
    const reward: Reeds = { ...fork, phase: "pins", pins };
    const page = scene(reward);
    expect(page).toContain('data-act="brook:wear"');
    expect(page).toContain("protects two hearts");
    expect(page).not.toMatch(/Hook|Unavailable|Brack|strap|two pins/);
    const worn = play(reward, "wear");
    expect(worn.worn).toBe("shell");
    expect(scene(worn)).toContain("You're wearing it");
    expect(scene(worn)).not.toContain('data-act="brook:wear"');
    expect(scene(play(worn, "pool"))).toContain('data-act="bag"');
  },
);

it("puts the six dotted faces on the die and hides actions until it lands", () => {
  const roll = atCreek(decision, "run", "turtle", { forcedRoll: 3 });
  expect(scene(roll)).toContain('class="creekDie" data-face="3"');
  expect(scene(roll)).not.toContain('data-act="brook:');
  expect(scene(roll, 1)).toContain("They caught you!");
  expect(scene(decision)).toContain("Win a shell pin");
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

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

it.each(["3", "10"])("removes the submitted %s from the equation during the pool hint", (digits) => {
  const typed = play(fork, "high", "arrive", "tilt", ...[...digits].map(n => "digit" + n));
  expect(scene(typed)).toContain(`6 + ${digits} = 10`);
  const checking = play(typed, "check");
  const miss = arrive(checking, "turtle");
  expect(miss.miss).toBe(digits === "3" ? "short" : "over");
  expect(miss.board?.answers).toEqual([Number(digits)]);
  for (const state of [checking, miss, arrive(miss, "turtle")]) {
    expect(scene(state)).toContain("6 + ? = 10");
    expect(scene(state)).not.toContain(`6 + ${digits} = 10`);
  }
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

it.each([1, 2, 3, 4, 5, 6])("shows four, five and six as examples before rolling %i", (face) => {
  const roll = atCreek(decision, "run", "turtle", { forcedRoll: face });
  const page = scene(roll);
  const examples = page.match(/class="winningFaces">(.+?)<\/div>/)![1];
  const pipCounts = [...examples.matchAll(/<span>(.+?)<\/span>/g)].map(
    ([, pips]) => pips.match(/<i /g)?.length,
  );
  expect(pipCounts).toEqual([4, 5, 6]);
  expect(page).toContain(`class="creekDie" data-face="${face}"`);
  expect(page).not.toContain('data-act="brook:');
  expect(scene(roll, 1)).toContain(face < 4 ? "They caught you!" : "You got away!");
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

it("shows and announces the worn shell at the first damaging splash, even if the leaf heals", () => {
  const ready = arrive({ ...jump, pins: "fight", worn: "shell" }, "turtle");
  const guarded = play(ready, "guard", "arrive");
  expect(guarded.reply?.shell).toBeFalsy();
  const aim = play(guarded, "swimmer", "strike", "bite");
  // The portrait always wears the shell. Only a save flashes it in the stage.
  const stage = (html: string) => html.split('<div class="brookStage">')[1];
  expect(scene(aim)).toContain('class="pinPortrait"');
  expect(stage(scene(aim))).not.toContain('class="brookPin"');
  const paid = play(aim, "go");
  expect(paid.reply).toMatchObject({ hurt: 0, absorb: 0, saved: 2, healed: 3 });
  expect(paid.fight?.hp).toBe(10);
  expect(creekLine(paid, 0.38)).toBeUndefined();
  expect(creekLine(paid, 0.39)).toBe("shellSave");
  const page = scene(paid, 0.6);
  expect(page).toContain('data-cue="shellSave"');
  expect(stage(page)).toContain('class="brookPin"');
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
  expect(stage(scene(next, 0.6))).not.toContain('class="brookPin"');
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

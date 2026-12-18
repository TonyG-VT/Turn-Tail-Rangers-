import { expect, it } from "vitest";
import { existsSync } from "node:fs";
import {
  request,
  all,
  transfer,
  shape,
  reverse,
  options,
  submit,
  help,
  outside,
  evidence,
  mastery,
  generate,
  tier,
  lesson,
  pairKey,
  type Step,
  type Evidence,
  type Pair,
  type Task,
} from "../src/learning";
import {
  aim,
  aimBrack,
  flip,
  needsRefill,
  opening,
  start,
  resolve,
  rushing,
  switchBrack,
  type Friend,
  type Fight,
} from "../src/battle";
import lines from "../src/lines.json";

const base = (step: Step = 0, id = "test") =>
  request(step, step === 1 ? "lift" : "mirror", id, 8, [], false);
function fill(t: Task) {
  const expected = shape(t);
  for (let i = 0; i < expected.need; i++) transfer(t, expected.extra - i - 1);
}
it("keeps identities and totals for all 36 pairs in both orientations", () => {
  expect(all).toHaveLength(36);
  expect(new Set(all.map(String)).size).toBe(36);
  for (const [a, b] of all)
    for (const rev of [true, false]) {
      const t = base(2);
      t.pair = [a, b];
      if (rev) reverse(t);
      const { base: n, extra, need, left } = shape(t);
      expect(n + need).toBe(10);
      expect(extra - need).toBe(a + b - 10);
      expect(left).toBeGreaterThan(0);
      const choices = options(t);
      expect(new Set(choices).size).toBe(choices.length);
      expect(choices.filter((x) => x === a + b)).toHaveLength(1);
      expect(choices.every((x) => x > 0 && x <= 20)).toBe(true);
      transfer(t, 0);
      transfer(t, 0);
      expect(t.moved).toEqual([0]);
      transfer(t, 0, true);
      fill(t);
      expect(t.moved.length).toBe(10 - n);
      submit(t, a + b);
      const e = evidence(t, "A");
      expect(e.strategy && !e.transfer && e.independent).toBe(true);
      expect(e.total).toBe(10 + left);
      for (const choice of choices.filter((x) => x !== a + b)) {
        const trial = base();
        trial.pair = [a, b];
        trial.reverse = rev;
        fill(trial);
        submit(trial, choice);
        expect(trial.stage).toBe("count");
        expect(lines).toHaveProperty(trial.prompt);
        for (let i = 0; i < extra; i++) outside(trial, i);
        expect(trial.stage).toBe("sum");
        submit(trial, a + b);
        expect(evidence(trial, "test").independent).toBe(false);
      }
    }
});
it("requires evidence before suggesting double counting and preserves recovery", () => {
  const t = base();
  transfer(t, 0);
  transfer(t, 1);
  submit(t, 15);
  expect(t.prompt).toBe("gloveTwo");
  outside(t, 0);
  outside(t, 2);
  outside(t, 2);
  expect(t.touched).toEqual([2]);
  outside(t, 3);
  outside(t, 4);
  submit(t, 13);
  submit(t, 13);
  const row = evidence(t, "test");
  expect(row.responses.map((r) => r.answer)).toEqual([15, 3, 13]);
  expect([row.initial, row.independent, row.strategy]).toEqual([
    false,
    false,
    false,
  ]);
  const plain = base();
  submit(plain, 15);
  expect(plain.prompt).not.toBe("gloveTwo");
  const direct = base();
  submit(direct, 13);
  expect(evidence(direct, "a")).toMatchObject({
    independent: true,
    strategy: false,
  });
  const last = base(2);
  submit(last, 12);
  expect(last.stage).toBe("sum");
  fill(last);
  submit(last, 12);
  expect(evidence(last, "test").transfer).toBe(false);
});
it("bounds the lesson after repeated errors and never awards mastery for guided work", () => {
  const rows: Evidence[] = [];
  for (let i = 0; i < 8; i++) {
    const t = base((i % 3) as Step, String(i));
    fill(t);
    for (let n = 0; n < 3; n++) {
      submit(t, 10);
      for (let j = 0; j < 9; j++) outside(t, j);
    }
    expect(t.stage).toBe("small");
    submit(t, 0);
    expect(t.stage).toBe("shown");
    submit(t, shape(t).total);
    rows.push(evidence(t, "a"));
  }
  expect(mastery(rows)).toBe("Practicing");
  expect(tier(rows, 3)).toBe(1);
  const t = base();
  help(t);
  help(t);
  submit(t, 13);
  expect(evidence(t, "b").mode).toBe("demonstrated");
});
it("requires a fresh strategy, a changed layout and a return after at least 24 hours", () => {
  const rows = Array.from({ length: 6 }, (_, i) => {
    const t = base((i % 3) as Step, String(i));
    fill(t);
    submit(t, shape(t).total);
    return evidence(t, "day1", 100);
  });
  expect(mastery([])).toBe("Not started");
  expect(mastery(Array(12).fill(rows[0]))).toBe("Practicing");
  expect(tier(rows.slice(0, 2))).toBe(2);
  expect(mastery(rows)).toBe("Proficient");
  // A new representation requires separate evidence, independent of the boss scene.
  rows[5].transfer = true;
  rows[5].session = "day2";
  rows[5].at = 86400099;
  expect(mastery(rows)).toBe("Proficient");
  rows[5].at++;
  expect(mastery(rows)).toBe("Mastered");
  expect(mastery(rows.map((x) => ({ ...x, transfer: false })))).toBe(
    "Proficient",
  );
});
it("uses local audio, a connected skill graph, deterministic items and no reversed repeats", () => {
  for (const id in lines)
    expect(existsSync("public/snd/" + id + ".mp3"), id).toBe(true);
  for (const [a, b] of all) expect(lines).toHaveProperty("q" + a + b);
  const ids = new Set(lesson.skills.map((x) => x.id));
  expect(ids.has(lesson.primary)).toBe(true);
  for (const s of lesson.skills)
    for (const key of [
      ...s.prerequisiteIds,
      ...s.foundationIds,
      ...s.corequisiteIds,
    ])
      expect(ids.has(key)).toBe(true);
  for (const level of [1, 2, 3] as const)
    for (let k = 0; k < 100; k++) {
      const h: Pair[] = [];
      for (let i = 0; i < 3; i++) {
        const p = generate(k + i, level, h);
        expect(generate(k + i, level, h)).toEqual(p);
        expect(h.map(pairKey)).not.toContain(pairKey(p));
        h.push(p);
      }
    }
});
it("allows two strategies with every starter and a guardian win with every spark bonus", () => {
  for (const pet of ["bat", "turtle", "fox"] as Friend[])
    for (const route of ["mirror", "spring"] as const) {
      for (const boss of [true, false])
        for (let b = 1; b <= 8; b++) {
          let f = boss
            ? aimBrack(start(true, 0, "pup", true), "boss")
            : opening(aim(start(false, 0, pet)));
          f = resolve(f, "strike", "bite").next;
          if (boss) {
            for (const move of ["flame", "bite", "bite"] as const)
              f = resolve(aimBrack(f, "bell"), "strike", move).next;
            expect(f.bell).toBe(0);
            f = aimBrack(switchBrack(f, pet), "boss");
          }
          f = flip(f, route, b);
          for (let i = 0; i < 12 && !f.outcome; i++) {
            const action = rushing(f)
              ? "guard"
              : boss && f.hp <= 2 && f.snack && f.enemy > 5
                ? "snack"
                : "strike";
            f = resolve(f, action, "bite").next;
          }
          expect(f.outcome, JSON.stringify(f)).toBe(
            !boss && route === "mirror" ? "reflected" : "won",
          );
        }
    }
});
it("checks the guardian tree through defeat or victory for all starters and both targets", () => {
  for (const pet of ["bat", "turtle", "fox"] as Friend[]) {
    const seen = new Set(),
      ends = new Set();
    const go = (f: Fight) => {
      if (f.outcome) {
        ends.add(f.route + " " + f.outcome);
        return;
      }
      // Every visit below considers both targets. Round number and the
      // turn on which Mirror lit no longer determine Brack's warning.
      const key = JSON.stringify([
        f.hp,
        f.enemy,
        f.bell,
        Math.min(2, f.bounces ?? 0),
        f.shield,
        f.snack,
        f.route,
        f.friend,
        f.leap,
        f.benchLeap,
        f.switched,
      ]);
      if (seen.has(key)) return;
      seen.add(key);
      if (needsRefill(f)) {
        go(flip(f, "mirror", 2));
        go(flip(f, "spring", 2));
        return;
      }
      if (!f.switched) go(switchBrack(f, pet));
      for (const h of ["strike", "guard", "snack"] as const)
        for (const a of ["flame", "bite"] as const)
          for (const aimBell of f.bell ? [true, false] : [false]) {
            if (
              (h === "guard" && a !== "bite") ||
              (a === "flame" &&
                (!f.leap || (f.friend === "pup" && !aimBell))) ||
              (h === "snack" && (!f.snack || f.hp === f.max))
            )
              continue;
            const { next: n } = resolve(
              aimBrack(f, aimBell ? "bell" : "boss"),
              h,
              a,
            );
            if (
              n.hp < 0 ||
              n.hp > n.max ||
              n.enemy < 0 ||
              n.bell < 0 ||
              (n.outcome === "won" &&
                (!rushing(f) || h !== "guard" || !n.enemy)) ||
              n.enemy + n.bell > f.enemy + f.bell ||
              n.shield < 0
            )
              throw Error(JSON.stringify(n));
            go(n);
          }
    };
    go(start(true, 0, "pup", true));
    expect(ends).toEqual(
      new Set([
        "undefined lost",
        "mirror lost",
        "spring lost",
        "mirror won",
        "spring won",
      ]),
    );
  }
});

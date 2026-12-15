import { expect, it } from "vitest";
import {
  lessons,
  refs,
  work,
  summary,
  verified,
  signature,
  readiness,
  question,
  submitWork,
  result,
  nextTask,
  answer,
  pathway,
  tierLevel,
  nextIndex,
  reviewTask,
  isAdd,
  two,
  type RecordRow,
  type Problem,
} from "../src/academy";
import { clash, turn, penalty, mates, type Mate } from "../src/mining";
import {
  setDirection,
  railStep,
  newRide,
  goodSide,
  secretSide,
  routes,
} from "../src/rail";
import {
  places,
  jobs,
  stops,
  createExpedition,
  reward,
} from "../src/expedition";
import catalog from "../src/grade1.json";
import vt from "../src/catalog.json";
import lines from "../src/lines.json";
import { existsSync } from "node:fs";
it("ships all opening refs and maps all 357 campaign skills", () => {
  const refs1 = catalog.references;
  expect(refs1).toHaveLength(357);
  expect(new Set(refs1.map((x) => x.id)).size).toBe(357);
  expect(new Set(refs1.map((x) => x.lesson)).size).toBe(118);
  expect(
    refs1.filter((x) => x.stage === "playable" && x.adventure<=2).map((x) => x.code),
  ).toEqual(refs.flat());
  expect(new Set(lessons.flat().map((q) => q.ref))).toEqual(
    new Set(refs.flat()),
  );
  expect(lessons.map((l) => l.length)).toEqual([11, 16, 11, 10, 12, 11]);
  for (const x of refs1)
    for (const id of x.vtIds)
      expect(vt[1].vt.some((i) => i.id === id)).toBe(true);
  expect(refs1.find((x) => x.code === "AA.2")!.vtIds).toEqual([
    vt[1].vt.find((x) => x.standard === "1.NBT.2.b")!.id,
  ]);
});
it("connects each stop and side quest to an illustrated place, with packaged speech", () => {
  const spoken = new Set(Object.values(lines));
  for (const k of Object.keys(lines))
    expect(existsSync("public/snd/" + k + ".mp3"), k).toBe(true);
  for (const q of [...lessons.flat(), ...readiness])
    expect(spoken.has(q.label), q.label).toBe(true);
  for (const p of Object.values(places)) {
    for (const [target] of p.doors)
      expect(!!places[target] || target === "lodge").toBe(true);
    for (const file of [p.ground, ...p.locals.map((x) => x[0])])
      expect(existsSync("public/" + file + ".webp"), file).toBe(true);
  }
  for (const [id, actor, goal, text] of stops) {
    expect(
      places[id].locals.some((x) => x[0] === actor) ||
        ["switch", "cart", "lever"].includes(actor),
      goal,
    ).toBe(true);
    expect(spoken.has(text), text).toBe(true);
  }
  expect(jobs).toHaveLength(12);
  for (const [title, room, actor, speaker, request, dest, item, res] of jobs) {
    expect(
      places[room].locals.some((x) => x[0] === actor),
      title,
    ).toBe(true);
    expect(spoken.has(request) && spoken.has(res)).toBe(true);
    expect(!!places[dest] || dest === "lodge").toBe(true);
    expect(existsSync("public/" + item + ".webp")).toBe(true);
  }
});
function independent(q: Problem, swap = false) {
  if (isAdd(q)) return [10 - (swap ? q.b : q.a), q.a + q.b - 10, q.a + q.b];
  if (q.form === "part") return [q.a - q.b];
  if (q.lesson === 0) return [10 - q.a];
  if (q.form === "tens") return [q.a / 10];
  if (q.form === "exchange")
    return [(q.a - (q.a % 10)) / 10 - 1, (q.a % 10) + 10];
  if (["unpack", "digits", "build"].includes(q.form))
    return [(q.a - (q.a % 10)) / 10, q.a % 10];
  return [q.a];
}
function verify(q: Problem, swap = false) {
  const counts = independent(q, swap);
  expect(answer(q, swap)).toEqual(counts);
  if (isAdd(q)) {
    expect(counts[0] + counts[1]).toBe(swap ? q.a : q.b);
    expect(q.a >= 1 && q.a <= 9 && q.b >= 1 && q.b <= 9 && q.a + q.b > 10).toBe(
      true,
    );
  }
  if (two(q)) expect(10 * counts[0] + counts[1]).toBe(q.a);
  const t = work(q, "test");
  t.swap = swap;
  t.counts = counts.slice();
  expect(submitWork(t)).toBe("ok");
  expect(submitWork(t)).toBe("closed");
  expect(t.inputs.length).toBe(1);
  for (let i = 0; i < counts.length; i++) {
    const bad = work(q, "test");
    bad.counts = counts.slice();
    bad.swap = swap;
    bad.counts[i]++;
    expect(submitWork(bad)).toBe("miss");
    bad.counts = counts;
    expect(submitWork(bad)).toBe("ok");
    const e = result(bad, "attempt", "one", 40);
    expect(e.initial || e.strategy || e.independent).toBe(false);
  }
  return result(t, "trial", "first", 10);
}
it("solves all authored tasks and a long adaptive run, preserving quantities", () => {
  for (const q of [...readiness, ...lessons.flat()]) verify(q);
  for (let a = 1; a < 10; a++)
    for (let b = 11 - a; b < 10; b++)
      for (const reverse of [false, true])
        verify(question(1, "sum", a, b), reverse);
  for (let l = 0; l < 6; l++) {
    const seq: RecordRow[] = [];
    for (let i = 0; i < 105; i++) {
      const q = nextTask(l, seq, i);
      expect(refs[l]).toContain(q.ref);
      seq.push(verify(q));
    }
    expect(pathway(seq, l).full).toBe(true);
    expect(summary(seq)).not.toBe("Mastered");
  }
});
it("distinguishes possible double counting, missed ones and swapping digits", () => {
  const w = work(question(1, "sum", 8, 5), "test");
  w.counts = [2, 3, 15];
  w.steps = ["move:0", "move:1"];
  submitWork(w);
  expect(w.errors).toEqual(["Possible double count"]);
  const x = work(question(4, "build", 34), "test");
  x.counts = [4, 3, 0];
  submitWork(x);
  x.counts = [3, 0, 0];
  submitWork(x);
  expect(x.errors).toEqual(["Reversed places", "Missed loose ones"]);
  x.counts = [3, 4, 0];
  submitWork(x);
  const r = result(x, "x", "s", 1);
  expect(reviewTask(4, [r], 1).ref).toEqual("AA.4");
  expect(reviewTask(4, [r], 1).a).not.toBe(34);
});
it("compacts only demonstrated practice, requires delayed work and all refs for mastery", () => {
  for (const [l, lesson] of lessons.entries()) {
    const rows = lesson.map((q) => verify(q));
    expect(nextIndex(l, [], 1)).toBe(1);
    expect(tierLevel(rows)).toBe(3);
    expect(summary(rows)).toBe("Proficient");
    const last = rows.at(-1)!;
    last.session = "second";
    last.at = 86400009;
    expect(summary(rows)).toBe("Proficient");
    last.at++;
    expect(summary(rows), String(l)).toBe("Mastered");
    expect(summary(rows.map((r) => ({ ...r, transfer: false })))).not.toBe(
      "Mastered",
    );
    expect(summary(rows.map((r) => ({ ...r, strategy: false })))).not.toBe(
      "Mastered",
    );
    expect(summary(Array(10).fill(rows[0]))).not.toBe("Mastered");
    for (const ref of refs[l]) expect(verified(rows, ref)).toBe(true);
  }
});
it("survives each rail trip, banks pickups once per fork and reaches both secret tracks", () => {
  for (let i = 0; i < routes.length; i++) {
    const r = newRide(i);
    let steps = 0;
    while (!r.cleared && ++steps < 5000) {
      setDirection(r, secretSide(r) || goodSide(r));
      railStep(r, 1 / 60, false, false, i > 1);
    }
    expect(r.cleared).toBe(true);
    expect(r.mistakes).toBe(0);
    expect(r.vault).toBe([1, 4].includes(i));
    expect(r.bank).toBeGreaterThan(0);
    const n = structuredClone(r);
    railStep(r, 1 / 30, true, false, true);
    expect(n).toEqual(r);
  }
  const r = newRide(2);
  r.assist = false;
  setDirection(r, -goodSide(r));
  while (!r.mistakes) railStep(r, 1 / 60, false, false, true);
  expect([r.pos, r.section, r.gems]).toEqual([0, 0, 0]);
  setDirection(r, -goodSide(r));
  r.gate = true;
  while (!r.section) railStep(r, 1 / 60, false, false, true);
  expect(r.mistakes).toBe(1);
});
it("preserves earned rewards and makes charged moves, losses and guarding real", () => {
  const s = createExpedition("fox");
  reward(s, "a", 15, 3);
  reward(s, "a", 15, 3);
  expect(s.coins).toBe(13);
  const fail = clash("clatter", "claw", false);
  penalty(fail);
  expect(fail.hp).toBe(7);
  expect(fail.round).toBe(2);
  for (let i = 0; i < 4; i++) penalty(fail);
  expect(fail.lost).toBe(true);
  for (const enemy of ["clatter", "foreman"] as const) {
    let b = clash(enemy, "claw", true);
    b.target = enemy === "clatter" ? "main" : "left";
    b = turn(b, "mirror", true);
    const hp = b.hp;
    b = turn(b, "guard", false);
    expect(b.hp).toBe(hp);
    expect(b.reflects).toBe(1);
    expect(b.left).toBe(0);
    b.charge = true;
    b = turn(b, "ram", false);
    if (!b.won) {
      b = turn(b, "mirror", false);
      b = turn(b, "guard", false);
    }
    expect(b.won).toBe(true);
  }
  for (const m of Object.keys(mates) as Mate[]) {
    const x = clash("clatter", m, false);
    expect(turn(x, "hit", true).specials).toEqual([m]);
    expect(x.specials).toHaveLength(0);
  }
});

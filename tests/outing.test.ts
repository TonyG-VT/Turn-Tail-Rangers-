import { test, expect } from "vitest";
import { reachable, layout, rotate, suggestion, fixed } from "../src/creek";
import { spar, startDuel, type Move } from "../src/rival";
import { navigation, pos } from "../src/navigation";
import grades from "../src/catalog.json";
import { lesson } from "../src/learning";
test("both layouts have a path through the island and one around it", () => {
  for (const roof of [true, false]) {
    const m = layout(roof);
    expect(reachable(m).has(3)).toBe(false);
    for (const i of roof ? [10, 11, 11, 11, 7] : [10, 11, 11, 7])
      m[i] = rotate(m[i]);
    expect(reachable(m).get(3)).toEqual([8, 9, 10, 11, 7, 3]);
    for (const i of roof ? [4, 1] : [4, 1, 2]) m[i] = rotate(m[i]);
    expect(reachable(m).get(3)).toEqual([8, 4, 0, 1, 2, 3]);
  }
});
test("every rotation has a working hint, including after a detour", () => {
  const m = layout(false);
  let n = 0;
  function check(i: number) {
    if (i === 12) {
      for (const dest of [0, 3]) {
        const j = suggestion(m, dest);
        if (j === -1 && !reachable(m).has(dest)) throw Error("incomplete path");
        if (j !== -1 && (fixed(j) || reachable(m).has(dest)))
          throw Error("invalid hint");
        n++;
      }
      return;
    }
    const prev = m[i];
    do {
      check(i + 1);
      if (fixed(i)) break;
      m[i] = rotate(m[i]);
    } while (m[i] !== prev);
  }
  check(0);
  expect(n).toBe(16384);
});
test("each friend can beat Rumble and lose, no charge can be spent twice", () => {
  for (const who of ["pup", "turtle", "fox", "bat"] as const) {
    let d = startDuel(who);
    const next = (a: Move, b = false) => (d = spar(d, a, b));
    next("pounce", true);
    expect(next("parry", true).round).toBe(1);
    for (let i = 0; i < 9 && d.hp && d.hearts; i++) {
      const options: Move[] = [
        "pounce",
        "parry",
        "rest",
        "pounce",
        "parry",
        "rest",
      ];
      const a = options[d.round % 6];
      if (a === "parry" && !d.charge) next("rest");
      else if (a === "pounce" && d.charge < 2) next("parry");
      else next(a);
    }
    expect(d.hp, who).toBe(0);
    d = startDuel(who);
    next("rest");
    next("rest");
    expect(d.hearts).toBe(0);
    expect(next("parry").round).toBe(2);
  }
});
test("all the Lodge destinations can be approached on foot", () => {
  const map = navigation("lodge");
  for (const [x, y] of [
    [740, 805],
    [914, 589],
    [1255, 611],
    [397, 471],
    [770, 438],
  ])
    expect(map.valid(x, y)).toBe(true);
  expect(map.valid(1444, 320)).toBe(false);
});
test("complete K–5 math snapshots, with the lesson anchored to the correct primary skill", () => {
  expect(grades.map((g) => g.vt.length)).toEqual([24, 23, 27, 33, 34, 34]);
  expect(grades.map((g) => g.ref.flatMap((t) => t.items).length)).toEqual([
    369, 357, 354, 414, 401, 392,
  ]);
  expect(grades.flatMap((g) => g.ref).length).toBe(277);
  for (const g of grades) {
    expect(new Set(g.vt.map((s) => s.id)).size).toEqual(g.vt.length);
    for (const x of g.vt)
      expect(
        [
          x.name,
          x.domain,
          x.standard,
          x.description,
          ...x.prior,
          ...x.next,
          ...x.together,
        ].every((v) => typeof v === "string"),
      ).toBe(true);
  }
  const s = lesson.skills.find((s) => s.id === lesson.primary)!;
  expect(grades[1].vt.find((x) => x.id === s.nerdySkillIds[0])?.standard).toBe(
    "1.OA.6",
  );
  expect(
    grades[1].ref.flatMap((t) => t.items).find((x) => x.code === "P.12")?.name,
  ).toBe("Make ten to add");
});
import { resolveSkill, role, skills } from "../src/scope";
test("every lesson reference resolves to the correct grade and preserves strategy scope", () => {
  for (const node of lesson.skills) {
    const grade = grades[node.grade];
    for (const id of node.nerdySkillIds)
      expect(grade.vt.some((v) => v.id === id)).toBe(true);
    for (const code of node.ixlCodes)
      expect(grade.ref.some((g) => g.items.some((x) => x.code === code))).toBe(
        true,
      );
  }
  expect(role(1, "P.12", "ref")).toBe("Lesson focus");
  expect(role(1, "P.11", "ref")).toBe("Supporting skill");
  expect(role(5, "P.12", "ref")).toBe("");
  expect(role(0, "S.6", "ref")).toBe("Prerequisite");
  const primary = skills.find((s) => s.standard === "1.OA.6")!;
  expect(role(1, primary.id, "vt")).toBe("Partial coverage");
  const prior = primary.prior.find((s) => s.includes("Find Pairs"))!;
  expect(resolveSkill(prior, 1)?.standard).toBe("K.OA.4");
  expect(resolveSkill("unlisted", 5)).toBeUndefined();
});

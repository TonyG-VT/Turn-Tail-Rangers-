import { expect, it } from "vitest";
import {
  all,
  taskFor,
  openTask,
  check,
  logTask,
  nextStep,
  status,
  groups,
  ids,
  route,
  prior,
  explain,
  due,
  type Book,
} from "../src/fieldBook";
import { valley } from "../src/valley";
import grade from "../src/grade1.json";
import { lessons } from "../src/academy";
function complete(
  b: Book,
  code: string,
  n: number,
  guide = false,
  later = false,
) {
  const s = openTask(b, code, later ? "review" : "trail"),
    t = taskFor(s);
  for (const z of t.steps) {
    if (guide) explain(s, z);
    if (z.fill) s.count = +z.options[z.key];
    if (z.build) {
      s.tiles = z.options[z.key].split(" ");
      if (
        s.tiles.length !== z.build.size ||
        s.tiles.some((t) => !z.build!.tiles.includes(t))
      )
        throw Error("Unbuildable " + code);
    }
    if (!check(s, z, z.key)) throw Error("Rejected " + code);
    nextStep(s, t);
  }
  const at = later ? 100000000 : n + 1;
  const e = logTask(b, s, later ? "next" : "today", at);
  if (!e || logTask(b, s, later ? "next" : "today", at))
    throw Error("Log error " + code);
}
it("indexes all the authored deliveries and the new routes without losing references", () => {
  const catalog = new Set(grade.references.map((x) => x.code));
  expect(
    new Set([...all.map((x) => x.code), ...lessons.flat().map((q) => q.ref)]),
  ).toEqual(catalog);
  expect(catalog.size).toBe(357);
  expect(grade.references.every((x) => x.stage === "playable")).toBe(true);
  expect(new Set(grade.references.map((r) => r.id)).size).toBe(357);
  expect(ids.length + lessons.length).toBe(118);
  expect(valley.length).toBe(18);
  expect(
    ids.reduce((v, k) => v + route({}, k).quota, lessons.flat().length),
  ).toBe(1307);
  for (const k of ids)
    expect(valley[+k.slice(0, 2) - 3].tasks[k.charCodeAt(2) - 65]).toBeTruthy();
  for (const r of all)
    if (prior(r.code)) expect(catalog.has(prior(r.code)), r.code).toBe(true);
});
it("supports independent mastery only with new, delayed work on every new reference", () => {
  let b: Book = {},
    l: string[] = [];
  for (let x of all) {
    for (let n = 0; n < 10; n++) complete(b, x.code, n);
    if (status(b[x.code], 10) === "Mastered")
      throw Error("Early mastery " + x.code);
    complete(b, x.code, 10, false, true);
    if (status(b[x.code], 100000000) !== "Mastered") l.push(x.code);
  }
  expect(l).toEqual([]);
}, 60000);
it("supports every full route with assistance and suggests follow-ups without mastery", () => {
  const b: Book = {};
  for (const l of ids) {
    const cap = route(b, l).quota;
    for (let n = 0; n < cap; n++) {
      const r = route(b, l);
      if (r.finished) throw Error("Skipped " + l);
      complete(b, r.code, n, true);
    }
    expect(route(b, l).finished, l).toBe(true);
    expect(
      groups[l].every((k) => b[k].alone === 0 && b[k].total >= 2 && !b[k].best),
    ).toBe(true);
  }
  expect(due(b, 100)).toHaveLength(345);
}, 60000);
it("lets independent work shorten each route while still checking every reference", () => {
  const b: Book = {};
  for (const l of ids) {
    const cap = route(b, l).quota;
    let n = 0;
    while (n < cap && !route(b, l).finished) {
      complete(b, route(b, l).code, n);
      n++;
    }
    expect(n, l).toBeLessThan(cap);
    expect(groups[l].every((k) => b[k].alone >= 2)).toBe(true);
  }
}, 60000);
import { calls, dispatch } from "../src/fieldwork";
it("brings back later companions to earlier trails and puts missed skills first in a mixed delivery", () => {
  for (const q of calls)
    expect(valley.findIndex((v) => v.join === q.helper)).toBeGreaterThan(q.at);
  const b: Book = {};
  for (const [i, k] of ["A.1", "A.2", "A.4", "A.7"].entries())
    complete(b, k, i, i === 3);
  expect(dispatch(b, 4)).toEqual(["A.7", "A.1", "A.4"]);
  expect(dispatch(b, 4)).toEqual(dispatch(b, 4));
});

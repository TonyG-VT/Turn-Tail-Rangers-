import { afterEach, expect, it, vi } from "vitest";
import {
  answer,
  freshProblem,
  lessons,
  nextTask,
  question,
  readiness,
  signature,
  submitWork,
  sumKey,
  work,
} from "../src/academy";
import { check, logTask, openTask, taskFor, type Book } from "../src/fieldBook";
import { request } from "../src/learning";
import { ProblemSession } from "../src/problemSession";

afterEach(() => {
  vi.unstubAllGlobals();
});

it("keeps readiness out of the grade book but avoids those problems in practice", () => {
  const answered = readiness.map(signature);
  const basket = nextTask(0, [], 0);
  expect(basket).toEqual(readiness[0]);
  const followUp = freshProblem(basket, [], answered);
  expect(followUp).toMatchObject({ ref: "F.3", form: "frame", what: "rolls" });
  expect(followUp.a).not.toBe(7);
  expect(followUp.a).toBeGreaterThanOrEqual(1);
  expect(followUp.a).toBeLessThanOrEqual(9);
  expect(freshProblem(question(0, "missing", 7), [], answered).a).not.toBe(7);
  expect(freshProblem(question(2, "read", 14), [], answered).a).not.toBe(14);

  const w = work(followUp, "bridge");
  expect(submitWork(w)).toBe("miss");
  expect(w.q).toBe(followUp);
  w.counts = answer(followUp);
  expect(submitWork(w)).toBe("ok");
  expect(w.errors).toHaveLength(1);
});

it("keeps all six lessons' forms, examples and references while varying repeated quantities", () => {
  const answered = readiness.map(signature);
  for (const q of lessons.flat()) {
    const picked = freshProblem(q, [], answered);
    expect(picked).toMatchObject({
      lesson: q.lesson,
      form: q.form,
      ref: q.ref,
      what: q.what,
      example: q.example,
      transfer: q.transfer,
    });
    expect(answered).not.toContain(signature(picked));
    answered.push(signature(picked));
  }
});

it("shares reversed sums between practice and adaptive glove charges, keeping the fixed demo", () => {
  const example = lessons[1][0];
  const picked = freshProblem(example, [], [sumKey(example.b, example.a)]);
  expect(picked.example).toBe(true);
  expect(signature(picked)).not.toBe(signature(example));
  const base = request(0, "mirror", "r", 11, [], true);
  const [a, b] = base.pair;
  const answered = [signature(question(1, "bond", b, a)), sumKey(8, 5)];
  const adaptive = request(0, "mirror", "r", 11, [], true, 1, answered);
  expect(sumKey(...adaptive.pair)).not.toBe(sumKey(a, b));
  expect(request(0, "mirror", "r", 11, [], false, 1, answered).pair).toEqual([
    8, 5,
  ]);
});

it("skips the Bramblewood gate problem after reload and a new preview, keeping profiles separate", () => {
  const storage = new Map<string, string>();
  vi.stubGlobal("sessionStorage", {
    getItem: (key: string) => storage.get(key),
    setItem: (key: string, value: string) => storage.set(key, value),
  });
  const before = new ProblemSession("preview");
  const b: Book = {};
  const gate = openTask(b, "A.1", "hinge", before.answered);
  const x = taskFor(gate).steps[0];
  expect(x.options[x.key]).toBe("9");
  expect(check(gate, x, x.key)).toBe(true);
  const entry = logTask(b, gate, "first", 1)!;
  before.remember(entry.sig);

  const after = new ProblemSession("preview");
  const preview: Book = {};
  const lesson = openTask(preview, "A.1", "trail", after.answered);
  const y = taskFor(lesson).steps[0];
  expect(y.ask).toBe(x.ask);
  expect(y.options[y.key]).not.toBe("9");
  expect(preview["A.1"].total).toBe(0);
  expect(new ProblemSession("home").answered).toEqual([]);
  after.restart();
  expect(new ProblemSession("preview").answered).toEqual([]);
});

it("uses all ten feather counts before reusing the oldest when storage is unavailable", () => {
  vi.stubGlobal("sessionStorage", undefined);
  const session = new ProblemSession("preview");
  const counts: string[] = [];
  for (let i = 0; i <= 10; i++) {
    const b: Book = {};
    const lesson = openTask(b, "A.1", "trail", session.answered);
    const x = taskFor(lesson).steps[0];
    counts.push(x.options[x.key]);
    check(lesson, x, x.key);
    session.remember(logTask(b, lesson, "today", i)!.sig);
  }
  expect(new Set(counts.slice(0, 10)).size).toBe(10);
  expect(counts[10]).toBe(counts[0]);
});

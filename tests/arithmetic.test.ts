import assert from "node:assert/strict";
import { it } from "vitest";
import { make } from "../src/arithmetic";
import type { Step } from "../src/fieldTask";
import grade from "../src/grade1.json";

const courses = grade.references.filter(
  (r) => r.adventure >= 5 && r.adventure <= 11,
);
const times = (count: number) => Array.from({ length: count }, (_, i) => i);
const numbers = (s: string) => (s.match(/\d+/g) || []).map(Number);
const plain = (s: Step) =>
  (s.model || "")
    .replace(/<svg.*?<\/svg>/g, "")
    .replace(/<br>/g, "\n")
    .replace(/<[^>]+>/g, "")
    .trim();
const key = (s: Step) => s.options[s.key];
// A small independent balance checker. The test never evaluates JavaScript from problem text.
function value(expr: string) {
  return expr
    .trim()
    .split(" ")
    .reduce(
      (obj, part) => {
        if (part === "+") obj.sign = 1;
        else if (part === "−") obj.sign = -1;
        else {
          assert.match(part, /^\d+$/);
          obj.sum += obj.sign * Number(part);
        }
        return obj;
      },
      { sum: 0, sign: 1 },
    ).sum;
}
function holds(eq: string) {
  const [l, r] = eq.split(" = ");
  return value(l) === value(r);
}
function isValid(s: Step, valid: (opt: string) => boolean) {
  assert.deepStrictEqual(
    s.options.filter(valid),
    [key(s)],
    s.ask + " " + s.options.map((o) => o.slice(0, 30)).join(" | "),
  );
}
it("generates 120 reproducible draws per target with usable interaction keys, demos, and bounded equations", () => {
  assert.equal(courses.length, 161);
  for (const c of courses) {
    const seen = new Set<string>();
    for (const n of times(120)) {
      const a = make(c.code, n);
      const txt = JSON.stringify(a);
      assert.equal(txt, JSON.stringify(make(c.code, n)));
      assert.doesNotMatch(txt, /undefined|NaN|\$\{|Infinity|\[object Object\]/);
      assert.ok(
        a.example &&
          a.concept &&
          a.form &&
          a.steps.length > 0 &&
          a.steps.length <= 3,
      );
      seen.add(JSON.stringify(a.steps.map((s) => [s.ask, s.model, s.options])));
      for (const step of a.steps) {
        assert.ok(step.ask && step.worked && step.coach);
        assert.ok(
          step.options.length >= 2 && step.options.length <= 5 && key(step),
        );
        assert.equal(new Set(step.options).size, step.options.length);
        if (step.labels) assert.equal(step.labels.length, step.options.length);
        if (step.fill)
          assert.ok(+key(step) >= 0 && +key(step) <= step.fill.capacity);
        for (const answer of [key(step), ...(step.accept || [])]) {
          if (step.build) {
            const terms = answer.split(" ");
            assert.equal(terms.length, step.build.size);
            assert.ok(terms.every((x) => step.build?.tiles.includes(x)));
          }
          if (!answer.startsWith("<")) {
            const cap =
              c.adventure < 8 || ["Y.1", "Y.2", "Z.1", "Z.2"].includes(c.code)
                ? 10
                : 20;
            assert.ok(
              numbers(answer).every((x) => x >= 0 && x <= cap),
              c.code + " " + answer,
            );
          }
          if (answer.includes(" = ")) assert.ok(holds(answer), answer);
        }
        for (const m of step.worked.matchAll(
          /\d+ [−+] \d+ = \d+(?: [−+] \d+)?/g,
        ))
          assert.ok(holds(m[0]), m[0]);
      }
    }
    assert.ok(
      seen.size >= 8,
      c.code + ": only " + seen.size + " distinct tasks",
    );
  }
}, 20000);

it("independently solves displayed equations, missing parts, true and false cards, signs and sorted facts", () => {
  for (const { code } of courses)
    for (const n of times(120)) {
      const task = make(code, n);
      for (const s of task.steps) {
        const board = plain(s).split("\n").at(-1)!;
        if (
          /^\d+ [−+] \d+ = \?$/.test(board) &&
          /^\d+$/.test(key(s)) &&
          !["S.6", "S.7", "S.10"].includes(code)
        ) {
          assert.equal(+key(s), value(board.slice(0, -4)), code + " " + board);
        }
        if (task.form === "sort facts") assert.equal(value(board), +key(s));
        if (code.startsWith("Z.") || code === "P.6" || code === "P.1") {
          const solutions = times(21).filter((x) =>
            holds(board.replace("?", String(x))),
          );
          assert.deepEqual(solutions, [+key(s)]);
        }
        if (["Y.1", "Y.4", "Y.6", "Y.7"].includes(code)) isValid(s, holds);
        if (code === "Y.3" || code === "Y.5")
          assert.equal(holds(board), key(s) === "True");
        if (code === "Y.2" || code === "Y.8")
          isValid(s, (x) => holds(board.replace("□", x)));
        if (task.form === "expression") {
          const goal = numbers(board)[0];
          isValid(s, (x) => value(x) === goal);
        }
        if (["M.1", "J.3", "S.2"].includes(code) && s.ask.startsWith("Which")) {
          const base = numbers(board).sort();
          isValid(
            s,
            (x) => numbers(x).sort().join() === base.join() && holds(x),
          );
        }
      }
    }
}, 15000);
it("checks counts against actual SVG marks, cross-outs and jumps, including option pictures", () => {
  for (const n of times(120))
    for (const code of [
      "E.1",
      "E.2",
      "I.1",
      "I.2",
      "E.3",
      "I.3",
      "P.4",
      "O.1",
      "H.1",
      "L.1",
      "R.1",
      "U.1",
      "E.6",
      "I.7",
      "S.3",
      "P.2",
    ]) {
      const s = make(code, n).steps[0];
      const count = (svg: string) =>
        (svg.match(/stroke-linejoin="round"/g) || []).length;
      const removed = (svg: string) =>
        (svg.match(/stroke="#a52c34"/g) || []).length;
      if (s.labels) {
        const [first, second] = numbers(s.ask);
        isValid(s, (x) =>
          code === "I.3"
            ? count(x) === first && removed(x) === second
            : count(x) === first + second &&
              (x.match(/#ffb841/g) || []).length === second,
        );
      } else if (s.ask.includes("jumps")) {
        const arrows = (s.model?.match(/Q15 -10/g) || []).length;
        const [start, distance, finish] = numbers(key(s));
        assert.equal(arrows, distance);
        assert.equal(Math.abs(start - finish), distance);
        assert.equal(s.model!.includes("scale(-1,1)"), start > finish);
      } else assert.equal(count(s.model!) - removed(s.model!), +key(s), s.ask);
    }
});
it("keeps the goal of each named strategy and the stated operand for Q and T facts", () => {
  for (const n of times(120)) {
    for (const index of times(11)) {
      const k = (index + 1) % 11;
      for (const c of ["Q", "T"])
        assert.equal(
          numbers(make(c + "." + (index + 1), n).steps[0].ask)[1],
          k,
        );
    }
    for (const code of ["P.7", "P.8", "P.9"]) {
      const [one, two] = make(code, n).steps;
      const a = numbers(one.ask)[0],
        [x, y] = numbers(two.ask);
      assert.equal(+key(one), a * 2);
      assert.equal(x, a);
      assert.equal(Math.abs(x - y), 1);
      assert.equal(x + y, +key(two));
      if (code === "P.7") assert.equal(y - x, 1);
      if (code === "P.8") assert.equal(x - y, 1);
    }
    for (const code of ["P.10", "P.13", "Q.15", "R.4"]) {
      const steps = make(code, n).steps;
      const [a, b, c] = numbers(steps[0].ask);
      assert.equal(+key(steps.at(-1)!), a + b + c);
      if (code === "P.13") isValid(steps[0], (opt) => value(opt) === 10);
      if (code === "P.10")
        assert.equal(+key(steps[0]), 2 * (a === b || a === c ? a : b));
    }
    for (const code of ["S.6", "S.7", "S.10"]) {
      const [first, second, last] = make(code, n).steps;
      const [t, b] = numbers(first.ask);
      assert.equal(+key(first), code === "S.10" ? 10 - b : t - 10);
      assert.equal(+key(second), code === "S.10" ? t - 10 : b - (t - 10));
      assert.equal(+key(last), t - b);
    }
  }
});
it("solves comparison stories using the relative wording and independently checks changing groups", () => {
  for (const n of times(120)) {
    for (const c of courses.filter((r) => ["W", "N"].includes(r.code[0]))) {
      const s = make(c.code, n).steps[0];
      const [known, change] = numbers(s.ask);
      const result =
        s.ask.includes("How many more") || s.ask.includes("How many fewer")
          ? known - change
          : /That’s \d+ fewer|has \d+ more/.test(s.ask)
            ? known + change
            : known - change;
      isValid(s, (o) => Number(o.split(" = ").at(-1)) === result);
    }
    for (const code of ["O.5", "X.3", "O.6", "X.5", "O.7", "X.7"]) {
      const s = make(code, n).steps[0];
      const [x, y] = numbers(s.ask);
      assert.equal(
        +key(s),
        s.ask.includes("at first")
          ? s.ask.includes("more.")
            ? y - x
            : y + x
          : Math.abs(y - x),
        s.ask,
      );
    }
    for (const code of ["L.3", "H.3", "O.2"]) {
      const [first, second] = make(code, n).steps;
      const x = numbers(first.ask)[0],
        y = numbers(second.ask)[0];
      assert.equal(+key(first), x);
      assert.equal(second.fill!.start, x);
      assert.equal(+key(second), second.ask.includes("Take") ? x - y : x + y);
    }
  }
});

import { it } from "vitest";
import assert from "node:assert/strict";
import { make } from "../src/numberTrails";
import catalog from "../src/grade1.json";
import type { Step } from "../src/fieldTask";

const codes = catalog.references
  .filter((r) => [3, 4, 12, 13, 14, 15].includes(r.adventure))
  .map((r) => r.code);
const answer = (s: Step) => s.options[s.key].replaceAll(" ", "");
const digits = (s: string) => Array.from(s.matchAll(/\d+/g), (m) => +m[0]);
const texts = (s: Step) =>
  [...(s.model || "").matchAll(/<text[^>]*>([^<]+)<\/text>/g)].map((x) => x[1]);
const rows = (n: number, check: (i: number) => void) => {
  for (let i = 0; i < n; i++) check(i);
};

it("Every reference generates distinct, repeatable tasks. All options and constructions are usable", () => {
  assert.equal(new Set(codes).size, codes.length);
  for (const code of codes) {
    const variants = new Set();
    assert.deepEqual(make(code, 5), make(code, 5));
    rows(120, (seed) => {
      const t = make(code, seed);
      const key = code + "/" + seed;
      assert(t.example && t.form && t.concept && t.steps.length, key);
      const json = JSON.stringify(t);
      assert(!/NaN|undefined|Infinity|\[object|\$\{/.test(json), key);
      variants.add(json);
      for (const s of t.steps) {
        assert(s.coach && s.worked && s.ask, key);
        assert(s.options.length >= 2 && s.options.length <= 5, key);
        assert.equal(new Set(s.options).size, s.options.length, key);
        assert(s.options[s.key], key);
        if (s.labels) assert.equal(s.labels.length, s.options.length, key);
        if (s.model)
          assert.equal(
            s.model.split("<svg").length,
            s.model.split("</svg>").length,
            key,
          );
        if (s.fill) assert(+answer(s) <= s.fill.capacity, key);
        if (s.build) {
          for (const v of [s.options[s.key], ...(s.accept ?? [])]) {
            assert.equal(v.split(" ").length, s.build.size, key);
            assert(
              v.split(" ").every((x) => s.build!.tiles.includes(x)),
              key,
            );
          }
        }
      }
    });
    assert(variants.size >= 4, code);
  }
});
it("Number lines and charts agree with the chosen answer. Each feather is counted once", () => {
  rows(160, (i) => {
    for (const code of ["A.1", "A.3", "A.4", "A.5", "B.2", "C.6", "C.14"]) {
      const s = make(code, i).steps[0];
      assert.equal((s.model!.match(/scale\(/g) || []).length, +answer(s), code);
      if (code === "C.6")
        assert.equal(
          (s.model!.match(/<rect/g) || []).length *
            (i % 3 === 0 ? 2 : i % 3 === 1 ? 5 : 10),
          +answer(s),
        );
    }
    for (const code of [
      "A.6",
      "A.7",
      "A.8",
      "A.9",
      "A.10",
      "B.3",
      "B.4",
      "B.5",
      "B.6",
      "B.7",
      "B.8",
      ...Array.from({ length: 13 }, (_, j) => "C." + (j + 1)).filter(
        (x) => x !== "C.6",
      ),
    ]) {
      const s = make(code, i).steps[0];
      const vals = texts(s)
        .slice(code === "C.7" ? 7 : 0)
        .map((x) => (x === "?" ? +answer(s) : +x));
      const d = vals[1] - vals[0];
      assert([1, 2, 5, 10].includes(Math.abs(d)), code);
      if (code === "B.3") assert.equal(d, 1);
      if (code === "B.4") assert.equal(d, -1);
      assert(
        vals.every(
          (x, p) =>
            x === vals[0] + p * d &&
            x >= 0 &&
            x <= (code.startsWith("A") ? 100 : 120),
        ),
        code,
      );
    }
  });
});
it("A comparison is true and the complete set of eligible write-in answers is accepted", () => {
  rows(150, (i) => {
    for (const code of [
      "D.5",
      "D.6",
      "BB.1",
      "BB.2",
      "BB.3",
      "BB.4",
      "BB.5",
      "BB.6",
    ]) {
      const q = make(code, i).steps[0];
      const [a, b] = digits(q.ask);
      const word = q.labels![q.key];
      if (code === "BB.6")
        assert.equal(word, a === b ? "It’s a tie" : a > b ? "Mara" : "Otto");
      else
        assert.equal(
          word,
          a === b ? "equal to" : a > b ? "greater than" : "less than",
        );
    }
    const s = make("BB.7", i).steps[0];
    const [a, b] = digits(s.ask);
    const ok = [
      answer(s),
      ...(s.accept || []).map((v) => v.replaceAll(" ", "")),
    ].map(Number);
    for (let n = 0; n <= 100; n++)
      assert.equal(ok.includes(n), n > Math.min(a, b) && n < Math.max(a, b));
    for (const code of ["BB.8", "BB.9"]) {
      const s = make(code, i).steps[0];
      const [a, b, c] = s.options[0].split(" ").map(Number);
      assert(s.ask.includes("greatest to") ? a > b && b > c : a < b && b < c);
    }
  });
});
it("Regrouped rods preserve the sum. Ten-step moves and every two-digit combination respect their limits", () => {
  rows(240, (i) => {
    for (const code of ["AA.9", "AA.10"]) {
      const [s, t] = make(code, i).steps,
        [rods, cubes] = digits(s.ask);
      assert.equal(+answer(t) * 10 + +answer(s), rods * 10 + cubes);
      assert.equal(Math.abs(+answer(t) - rods), 1);
    }
    for (let j = 1; j <= 5; j++) {
      const s = make("CC." + j, i).steps[0],
        [a, b = 10] = digits(s.ask);
      assert.equal(+answer(s), a + (/less|minus/.test(s.ask) ? -b : b));
      assert(+answer(s) >= 0 && +answer(s) <= 100);
    }
    for (let j = 1; j <= 22; j++) {
      const steps = make("DD." + j, i).steps;
      const s = steps.at(-1)!,
        [a, b] = digits(s.ask);
      assert(a >= 10 && a <= 99 && b >= 1 && b <= 99);
      assert.equal(+answer(s), a + b);
      assert(a + b <= 100);
      if (j <= 4) assert.equal(a % 10, 0);
      if ([1, 2, 5, 6, 7, 9, 10, 11, 20, 21].includes(j)) assert(b < 10);
      if ([3, 4, 12, 13, 14, 15, 16, 17, 18, 19, 22].includes(j))
        assert(b >= 10);
      if ([5, 6, 8, 12, 13, 14].includes(j)) assert((a % 10) + (b % 10) < 10);
      if ([9, 10, 11, 15, 16, 18].includes(j))
        assert((a % 10) + (b % 10) >= 10);
      if ([8, 9].includes(j)) assert(texts(s).includes(String(a + b)));
      if (steps.length > 1 && j !== 21)
        assert.equal(+answer(steps[0]), (a % 10) + (b % 10));
    }
  });
});
it("Unit models start at zero. Clocks use both hands. Dates agree with the day labels", () => {
  rows(120, (i) => {
    for (const j of [8, 9, 10, 11, 12, 13, 14]) {
      const s = make("EE." + j, i).steps[0],
        n = +answer(s);
      if (j === 11 || j === 13)
        assert(s.model!.includes('width="' + n * 36 + '"'));
      else if (j === 12 || j === 14) {
        const [a, b] = digits(s.ask);
        assert.equal(n, s.ask.includes("cuts") ? a - b : a + b);
      } else assert.equal(s.model!.split("<rect").length - 2, n);
    }
    const s = make("FF.7", i).steps[0];
    const hands = Array.from(
      s.model!.matchAll(
        /d="M74 74L([^ ]+) ([^"]+)" stroke="[^"]+" stroke-width="(7|4)"/g,
      ),
    );
    assert.equal(hands.length, 2);
    const [h, m] = digits(answer(s));
    const angle = (v: RegExpMatchArray) =>
      Math.atan2(+v[1] - 74, 74 - Number(v[2])) / Math.PI;
    assert.equal(
      (Math.round(angle(hands[0]) * 12) + 24) % 24,
      (2 * h + m / 30) % 24,
    );
    assert.equal((Math.round(angle(hands[1]) * 30) + 60) % 60, m);
    const date = make("GG.4", i).steps[0];
    const check = new Date(date.ask.split("is ")[1].slice(0, -1));
    assert.equal(
      answer(date),
      [
        "Sunday",
        "Monday",
        "Tuesday",
        "Wednesday",
        "Thursday",
        "Friday",
        "Saturday",
      ][check.getDay()],
    );
  });
});

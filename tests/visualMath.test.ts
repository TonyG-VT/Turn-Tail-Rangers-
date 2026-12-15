import { describe, expect, it } from "vitest";
import { digest } from "../src/fieldBook";
import { make } from "../src/visualMath";
import grade from "../src/grade1.json";

const codes = grade.references
  .filter((x) => x.adventure >= 16)
  .map((r) => r.code);
function ask(code: string, s: number, k = 0) {
  return make(code, s).steps[k];
}
function key(code: string, s: number, k = 0) {
  const q = ask(code, s, k);
  return (q.labels ?? q.options)[q.key];
}
const txt = (model: string) =>
  Array.from(model.matchAll(/<text[^>]*>([^<]+)<\/text>/g), (m) => m[1]);
function verify(ok: boolean, info: string) {
  if (!ok) throw Error(info);
}
describe("Market through Heart of Millbrook", () => {
  it("covers all 77 references, reproducibly with usable response sets", () => {
    expect(codes).toHaveLength(77);
    for (const code of codes) {
      const seen = new Set<string>();
      for (let seed = 0; seed < 120; seed++) {
        const problem = make(code, seed),
          where = code + " #" + seed,
          serialized = JSON.stringify(problem);
        seen.add(JSON.stringify(problem.steps));
        verify(
          serialized === JSON.stringify(make(code, seed)),
          where + " inconsistent",
        );
        verify(
          !/(undefined|NaN|Infinity|<script|onerror=)/i.test(serialized),
          where + " invalid text",
        );
        verify(
          problem.steps.length >= 1 &&
            problem.steps.length <= 3 &&
            problem.example.length > 15,
          where + " missing instruction",
        );
        for (const st of problem.steps) {
          verify(
            new Set(st.options).size === st.options.length &&
              st.options.length >= 2 &&
              st.options.length <= 5,
            where + " options",
          );
          verify(
            st.key >= 0 && st.key < st.options.length && !!st.options[st.key],
            where + " missing key",
          );
          verify(
            !st.labels ||
              (st.labels.length === st.options.length &&
                new Set(st.labels).size === st.labels.length),
            where + " labels",
          );
          verify(
            Object.keys(st.slips ?? {}).every(
              (x) => Number(x) !== st.key && Number(x) < st.options.length,
            ),
            where + " coaching",
          );
          verify(
            st.coach.length > 8 && st.worked.length > 7 && st.ask.length > 8,
            where + " empty question",
          );
          if (st.options.some((x) => x.includes("<svg")))
            verify(!!st.labels, where + " visual choices need labels");
          if (st.fill)
            verify(
              Number(st.options[st.key]) <= st.fill.capacity &&
                Number(st.options[st.key]) >= 0,
              where + " cannot fill",
            );
          if (st.build) {
            const tokens = st.options[st.key].split(" ");
            verify(
              tokens.length === st.build.size &&
                tokens.every((x) => st.build!.tiles.includes(x)),
              where + " cannot build",
            );
          }
        }
      }
      verify(seen.size >= 4, code + " repeats");
    }
  }, 30000);
  it("reconciles the coin artwork with cents, fair trades, affordability, payments and comparison", () => {
    const v: Record<string, number> = {
      penny: 1,
      nickel: 5,
      dime: 10,
      quarter: 25,
    };
    const sum = (labels: string[]) =>
      labels.reduce((a, b) => a + (v[b] ?? parseInt(b)), 0);
    for (let s = 0; s < 120; s++) {
      for (const i of [3, 4, 5, 6, 10, 11]) {
        const c = "HH." + i,
          st = ask(c, s),
          value = sum(txt(st.model!));
        expect(Number(key(c, s, i < 10 ? 1 : 0))).toBe(value);
        if (i === 11)
          expect(key(c, s, 1)).toBe(
            value >= Number(ask(c, s, 1).ask.match(/\d+/)![0]) ? "Yes" : "No",
          );
        if (i === 10) {
          const p = ask(c, s, 1);
          expect(Number(key(c, s, 1))).toBe(
            value +
              Number(p.ask.match(/\d+/)![0]) *
                (p.ask.includes("spend") ? -1 : 1),
          );
        }
      }
      const trade = ask("HH.7", s);
      const want = sum(
        txt(trade.model!).map((l) => (l === "half" ? "0" : l)),
      ).valueOf();
      const tradeValue =
        (trade.say!.match(/half dollar/g)?.length ?? 0) * 50 +
        (trade.say!.replaceAll("half dollar", "").match(/dollar/g)?.length ??
          0) *
          100;
      expect(
        trade.options.map((t) => sum(txt(t)) === (tradeValue || want)),
      ).toEqual([true, false, false]);
      const amounts = txt(ask("HH.12", s).model!);
      const diff = sum(amounts.slice(1, 5)) - sum(amounts.slice(6));
      expect(key("HH.12", s)).toBe(
        diff === 0 ? "They're equal" : diff > 0 ? "Bag A" : "Bag B",
      );
    }
  });
  it("reconstructs matching animal totals, chart ordering and bar lengths", () => {
    for (let s = 0; s < 120; s++) {
      for (const i of [1, 6, 10, 14]) {
        const q = ask("II." + i, s);
        expect(q.labels![q.key]).toBe(q.say);
      }
      const table = ask("II.1", s).model!;
      const labels = txt(table);
      const counts = labels.filter((t) => /^\d+$/.test(t)).map(Number);
      expect(new Set(counts).size).toBe(3);
      const bars = ask("II.14", s).options[0];
      expect(
        Array.from(
          bars.matchAll(/width="(\d+)" height="27"/g),
          (m) => Number(m[1]) / 28,
        ),
      ).toEqual(counts);
      for (const i of [2, 4, 8])
        expect(
          make("II." + i, s).steps.map((t) => Number(t.options[t.key])),
        ).toEqual(counts);
      const q = ask("II.12", s);
      expect(Number(key("II.12", s))).toBe(
        counts[["fish", "birds", "snails"].findIndex((n) => q.ask.includes(n))],
      );
    }
  });
  it("confirms unique shape comparisons, polyhedron counts, repeating patterns, and part conservation", () => {
    const sides: Record<string, number> = {
      triangle: 3,
      square: 4,
      rectangle: 4,
      rhombus: 4,
      pentagon: 5,
      hexagon: 6,
      octagon: 8,
    };
    const faces: Record<string, number[]> = {
      cube: [8, 12, 6],
      "rectangular prism": [8, 12, 6],
      "triangular prism": [6, 9, 5],
      "square pyramid": [5, 8, 5],
    };
    for (let s = 0; s < 120; s++) {
      const shape = ask("KK.5", s),
        group = shape.labels!.map((n) => sides[n]);
      expect(group[shape.key]).toBe(
        shape.ask.includes("most") ? Math.max(...group) : Math.min(...group),
      );
      const solid = ask("LL.5", s);
      expect(Number(key("LL.5", s))).toBe(
        faces[solid.say!][
          ["vertices", "edges", "faces"].findIndex((f) => solid.ask.includes(f))
        ],
      );
      const repeat = ask("JJ.2", s);
      expect(repeat.say!.replaceAll(",", "")).toBe(
        [key("JJ.2", s), key("JJ.2", s)].join(" "),
      );
      for (const i of [6, 7, 8, 9]) {
        const code = "NN." + i,
          step = ask(code, s, 2);
        expect(+key(code, s, 2) * (step.ask.includes("halves") ? 2 : 4)).toBe(
          Number(step.ask.match(/\d+/)![0]),
        );
      }
    }
  });
});

// Distinct evidence has to be mathematically available for delayed mastery.
// Ignore cosmetic color changes and decorative palette swaps in the test.
it("can produce at least seven distinct evidence items for each visual skill", () => {
  for (const code of codes) {
    const evidence = new Set();
    for (let s = 0; s < 120 && evidence.size < 7; s++) {
      const item = make(code, s);
      for (const step of item.steps)
        step.model = step.model?.replaceAll(/#[a-f0-9]{6}/gi, "#");
      evidence.add(digest(item));
    }
    expect(evidence.size, code).toBeGreaterThanOrEqual(7);
  }
});
it("keeps hand-cut and unequal banner feedback true, including the diagonal pieces", () => {
  for (const i of [3, 4, 5])
    for (let s = 8; s < 12; s++) {
      const q = ask("NN." + i, s);
      expect(key("NN." + i, s)).toBe("No");
      expect(q.worked).toContain(s === 11 ? "smaller" : "bigger");
    }
});

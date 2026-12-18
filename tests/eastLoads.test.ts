import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  lessons,
  pathway,
  refs,
  summary,
  tierLevel,
  verified,
  type RecordRow,
} from "../src/academy";
import type { EastState, LoadStart } from "../src/east/contract";
import {
  checkLoad,
  editLoad,
  firstLoads,
  isCorrectLoad,
  loadEquality,
  loadItem,
  loadItems,
  nextCombatLoad,
  openLoad,
  practiceLoad,
  readyToCheck,
  reviewLoad,
  type LoadContext,
  type LoadJob,
} from "../src/east/loads";
import { loadKeyAction, loadView } from "../src/east/loadView";
import { dispatch, stamp } from "../src/east/route";
import { nextLoadReview, reviewIntervals } from "../src/problemSession";

const DAY = 86400000;
const PAIR: [string, string] = ["fox", "pup"];

function startOf(
  item: string,
  overrides: Partial<LoadStart> = {},
): LoadStart {
  return {
    stop: 3,
    item,
    source: "story",
    parked: true,
    pair: [...PAIR],
    attempt: 1,
    warnedCost: 0,
    ...overrides,
  };
}

function runEdits(job: LoadJob, ...edits: string[]): LoadJob {
  return edits.reduce((cur, cmd) => editLoad(cur, cmd), job);
}

function enterValues(job: LoadJob, values: number[]): LoadJob {
  let cur = job;
  for (let i = 0; i < values.length; i++) {
    cur = editLoad(cur, "field:" + i);
    for (const ch of String(values[i])) {
      cur = editLoad(cur, "digit:" + ch);
    }
  }
  return cur;
}

function solveByHand(
  item: string,
  overrides: Partial<LoadStart> = {},
  ctx: LoadContext = {},
  submitAt = 1500,
): LoadJob {
  const p = loadItem(item);
  let job = openLoad(startOf(item, overrides), ctx);
  job = enterValues(job, p.answer);
  return checkLoad(job, submitAt);
}

describe("Eastbank 44 crystal loads", () => {
  it("exposes exactly 44 authored Eastbank entries matching lessons[2..5] and cuts Mara's bench", () => {
    expect(loadItems).toHaveLength(44);
    expect(loadItems.map((p) => p.q)).toEqual(lessons.slice(2, 6).flat());
    expect(() => loadItem("MTE")).toThrow(RangeError);
    // First-trip map covers all eight IXL skills AA.1..AA.8 with lift stop 18 as loading C04.
    expect(firstLoads).toEqual({
      3: "A03",
      5: "A04",
      7: "B01",
      15: "C03",
      16: "C06",
      18: "C04",
      20: "D04",
      22: "D08",
    });
    const firstRefs = Object.values(firstLoads).map((id) => loadItem(id).q.ref);
    expect(new Set(firstRefs)).toEqual(new Set(refs.slice(2, 6).flat()));
    expect(loadItem(firstLoads[18]).form).toBe("split");
    expect(loadItem(firstLoads[16]).form).toBe("read");
  });

  it("drives all 44 items by hand through child input commands and verifies keys, HTML and JSON round-trip", () => {
    const book: RecordRow[] = [];
    let clock = 1000;
    for (const p of loadItems) {
      let job = openLoad(startOf(p.item, { source: "practice" }), {
        session: "s1",
        at: clock,
        book,
      });
      // Untouched fields prevent submission; view exposes metadata without leaking hidden answers.
      expect(job.draft.fields.every((v) => v === null)).toBe(true);
      expect(readyToCheck(job)).toBe(false);
      expect(checkLoad(job, clock + 100)).toBe(job);

      const initialHtml = loadView(job);
      expect(initialHtml).toContain(`data-item="${p.item}"`);
      expect(initialHtml).toContain(`data-source="practice"`);
      expect(initialHtml).toContain(`data-empty="true"`);
      expect(loadEquality(job)).toBeNull();
      if (p.form === "read" || p.form === "rods") {
        expect(initialHtml).toContain(`data-hidden="true"`);
        expect(initialHtml).not.toContain(`<strong>${p.total}</strong>`);
      }

      // Free replay never adds help.
      job = editLoad(job, "listen");
      expect(job.help).toEqual([]);

      // Drive digits through child commands and check.
      job = enterValues(job, p.answer);
      expect(readyToCheck(job)).toBe(true);
      const checked = checkLoad(job, clock + 4000);
      expect(checked.outcome).toBe("accepted");
      expect(checked.submission?.values).toEqual(p.answer);
      expect(checked.evidence?.accepted).toBe(true);
      expect(checked.evidence?.item).toBe(p.item);
      expect(checked.evidence?.effectId).toBe("east/load/" + p.item);
      expect(checked.evidence?.first).toEqual(p.answer);
      expect(checked.evidence?.correction).toBeNull();
      expect(checked.evidence?.duration).toBe(4000);
      expect(loadEquality(checked)).not.toBeNull();

      // Must round-trip cleanly through JSON for Lane A storage.
      expect(JSON.parse(JSON.stringify(checked))).toEqual(checked);
      // Terminal once accepted.
      expect(editLoad(checked, "digit:1")).toBe(checked);
      expect(checkLoad(checked, clock + 5000)).toBe(checked);

      book.push(checked.evidence!);
      clock += 10000;
    }
    expect(book).toHaveLength(44);
  });

  it("requires a parked cart and positive attempt, and integrates with Lane A dispatch", () => {
    expect(() => openLoad(startOf("A03", { parked: false }))).toThrow(RangeError);
    expect(() => openLoad(startOf("A03", { attempt: 0 }))).toThrow(RangeError);

    let job = openLoad(startOf("A03", { stop: 3 }), { session: "s1", at: 10 });
    const state: EastState = {
      version: 1,
      profile: "home",
      stop: 3,
      phase: "load",
      map: "east",
      active: "fox",
      waiting: "pup",
      roster: ["fox", "pup"],
      grown: [],
      crumb: { id: "pup", name: "Crumb" },
      marks: { fox: 9, pup: 4 },
      gear: {
        jacket: true,
        shell: "worn",
        magnet: false,
        lining: false,
        padding: false,
        trim: false,
        pass: false,
        snacks: 0,
        charms: 0,
        forked: false,
      },
      purse: { coins: 10, xp: 0, crystals: 0 },
      rewards: [],
      job,
      lastActionId: 0,
    };
    const editStamp = stamp(state);
    job = enterValues(job, [1, 1]);
    const drafted = dispatch(state, { ...editStamp, type: "load", result: job });
    expect(drafted.job?.outcome).toBe("editing");
    expect(drafted.lastActionId).toBe(1);
    const checkStamp = stamp(drafted);
    job = checkLoad(job, 2500);
    expect(job.outcome).toBe("accepted");
    const next = dispatch(drafted, { ...checkStamp, type: "load", result: job });
    expect(next.job).toBeUndefined();
    expect(next.stop).toBe(4);
    expect(next.rewards).toContain("load:3");
    expect(next.lastActionId).toBe(2);
    // Duplicate stamped command rejected.
    expect(dispatch(next, { ...checkStamp, type: "load", result: job })).toBe(next);
  });

  it("keeps untouched blank distinct from deliberate zero, supports erase, reset, overfill and keyboard controls", () => {
    let job = openLoad(startOf("B01", { stop: 7 }), { session: "s1", at: 100 });
    // Enter 2 in tens, leave ones blank -> cannot check.
    job = editLoad(job, "digit:2");
    expect(job.draft.fields).toEqual([2, null]);
    expect(readyToCheck(job)).toBe(false);

    // Tab switches to field 1; deliberate 0 enables check.
    expect(loadKeyAction(job, "Tab")).toBe("field:1");
    job = editLoad(job, "field:1");
    expect(loadKeyAction(job, "0")).toBe("digit:0");
    job = editLoad(job, "digit:0");
    expect(job.draft.fields).toEqual([2, 0]);
    expect(readyToCheck(job)).toBe(true);
    expect(loadKeyAction(job, "Enter")).toBe("check");
    expect(loadKeyAction(job, "r")).toBe("listen");

    // Erase 0 returns to null (untouched).
    job = editLoad(job, "erase");
    expect(job.draft.fields).toEqual([2, null]);
    expect(readyToCheck(job)).toBe(false);

    // Overfill via add buttons and digits is allowed without stopping at the answer.
    job = runEdits(job, "add:0", "add:0", "add:0", "add:1", "add:1");
    expect(job.draft.fields).toEqual([5, 2]);
    const miss = checkLoad(job, 500);
    expect(miss.outcome).toBe("editing");
    expect(miss.submission?.values).toEqual([5, 2]);
    expect(miss.submission?.error).toBe("other");
    expect(miss.draft.cue).toEqual(["row35.3"]);
    // Check stays disabled until child changes an entry.
    expect(readyToCheck(miss)).toBe(false);

    // Reset clears fields while keeping help & attempt history.
    const reset = editLoad(miss, "reset");
    expect(reset.draft.fields).toEqual([null, null]);
    expect(reset.help.length).toBeGreaterThan(0);
    expect(reset.draft.attempts).toHaveLength(1);
  });

  it("accepts any valid regrouped tens and ones on AA.8 packing items (D03, D06, D09)", () => {
    // D09 (50): 5 tens + 0 ones, 4 tens + 10 ones, 3 tens + 20 ones, 0 tens + 50 ones all valid.
    for (const pair of [
      [5, 0],
      [4, 10],
      [3, 20],
      [2, 30],
      [1, 40],
      [0, 50],
    ]) {
      const p = loadItem("D09");
      expect(isCorrectLoad(p, pair)).toBe(true);
      let job = openLoad(startOf("D09", { source: "practice" }));
      job = enterValues(job, pair);
      const done = checkLoad(job, 2000);
      expect(done.outcome).toBe("accepted");
      expect(loadEquality(done)).toBe(`50 = ${pair[0] * 10} + ${pair[1]}`);
    }
    // Wrong totals still fail on D09, D03, D06.
    for (const [id, good, bad] of [
      ["D03", [4, 13], [4, 3]],
      ["D06", [5, 11], [6, 2]],
      ["D09", [4, 10], [4, 9]],
    ] as const) {
      let job = openLoad(startOf(id, { source: "practice" }));
      job = enterValues(job, [...bad]);
      expect(checkLoad(job, 1000).outcome).toBe("editing");
      let ok = openLoad(startOf(id, { source: "practice" }));
      ok = enterValues(ok, [...good]);
      expect(checkLoad(ok, 1000).outcome).toBe("accepted");
    }
    // Non-AA.8 pack (A03=11, C03=34) requires standard max-tens grouping.
    expect(isCorrectLoad(loadItem("A03"), [0, 11])).toBe(false);
    expect(isCorrectLoad(loadItem("C03"), [2, 14])).toBe(false);
  });

  it("diagnoses 7 and 50 at C06 (52) and 10 at A06 (19) only when touches support the cause", () => {
    // C06 = 52 (5 carts, 2 loose). Bare 7 or 50 with no touches -> general hint row73.5.
    const bare7 = checkLoad(enterValues(openLoad(startOf("C06", { stop: 16 })), [7]), 1000);
    expect(bare7.submission?.error).toBe("other");
    expect(bare7.draft.cue).toEqual(["row73.5"]);

    const bare50 = checkLoad(enterValues(openLoad(startOf("C06", { stop: 16 })), [50]), 1000);
    expect(bare50.submission?.error).toBe("other");
    expect(bare50.draft.cue).toEqual(["row73.5"]);

    // Touch all 5 carts + 2 loose and submit 7 -> singles (row73.1).
    let touchedAll = openLoad(startOf("C06", { stop: 16 }));
    touchedAll = runEdits(
      touchedAll,
      "touch:0",
      "touch:1",
      "touch:2",
      "touch:3",
      "touch:4",
      "touch:5",
      "touch:6",
    );
    touchedAll = enterValues(touchedAll, [7]);
    const singles = checkLoad(touchedAll, 1200);
    expect(singles.submission?.error).toBe("singles");
    expect(singles.draft.cue).toEqual(["row73.1"]);

    // Touch only the 5 carts and submit 50 -> loose (row73.2).
    let cartsOnly = openLoad(startOf("C06", { stop: 16 }));
    cartsOnly = runEdits(cartsOnly, "touch:0", "touch:1", "touch:2", "touch:3", "touch:4");
    cartsOnly = enterValues(cartsOnly, [50]);
    const loose = checkLoad(cartsOnly, 1200);
    expect(loose.submission?.error).toBe("loose");
    expect(loose.draft.cue).toEqual(["row73.2"]);

    // Open one cart to inspect 10 inside -> counts as help, then retry 52 succeeds (helped).
    let retry = editLoad(loose, "open:2");
    expect(retry.draft.opened).toBe(2);
    expect(retry.help.length).toBeGreaterThanOrEqual(2);
    retry = runEdits(retry, "erase", "erase");
    retry = enterValues(retry, [52]);
    const solved = checkLoad(retry, 2400);
    expect(solved.outcome).toBe("accepted");
    expect(solved.evidence?.independent).toBe(false);
    expect(solved.evidence?.strategy).toBe(false);
    expect(solved.evidence?.first).toEqual([50]);
    expect(solved.evidence?.correction).toEqual([52]);
    expect(loadEquality(solved)).toBe("50 + 2 = 52");

    // Reversed digits 25 on C06 -> row73.3.
    const rev = checkLoad(enterValues(openLoad(startOf("C06", { stop: 16 })), [25]), 900);
    expect(rev.submission?.error).toBe("reversed");
    expect(rev.draft.cue).toEqual(["row73.3"]);

    // Ambiguous A06 (19): 1+9 = 10 and 1*10 = 10. Disambiguated ONLY by touches.
    const a06Bare = checkLoad(enterValues(openLoad(startOf("A06")), [10]), 500);
    expect(a06Bare.submission?.error).toBe("other");
    expect(a06Bare.draft.cue).toEqual(["row73.5"]);

    let a06Cart = openLoad(startOf("A06"));
    a06Cart = enterValues(editLoad(a06Cart, "touch:0"), [10]);
    expect(checkLoad(a06Cart, 500).submission?.error).toBe("loose");

    let a06All = openLoad(startOf("A06"));
    for (let i = 0; i < 10; i++) a06All = editLoad(a06All, "touch:" + i);
    a06All = enterValues(a06All, [10]);
    expect(checkLoad(a06All, 500).submission?.error).toBe("singles");
  });

  it("handles AA.8 open at Foreman's hall (D08): any cart, no auto-solve, 8/4, 9/14, 9/4 and combat retirement", () => {
    // Opening any cart (e.g. cart 6 of 9) does not fill fields or record help.
    let job = openLoad(startOf("D08", { stop: 22, source: "combat", warnedCost: 4 }));
    job = editLoad(job, "open:6");
    expect(job.draft.opened).toBe(6);
    expect(job.draft.fields).toEqual([null, null]);
    expect(job.help).toEqual([]);
    expect(readyToCheck(job)).toBe(false);

    // Pouring moves the 10 crystals visually without auto-filling fields.
    job = editLoad(job, "pour");
    expect(job.draft.movedOpen).toBe(true);
    expect(job.draft.fields).toEqual([null, null]);

    // Wrong 8 and 4 in combat -> missed, closes board, records exchange error, no further edits.
    const missed84 = checkLoad(enterValues(job, [8, 4]), 3000);
    expect(missed84.outcome).toBe("missed");
    expect(missed84.draft.cue).toEqual([]);
    expect(missed84.submission?.error).toBe("exchange");
    expect(missed84.evidence?.accepted).toBe(false);
    expect(missed84.evidence?.errors).toEqual(["exchange"]);
    expect(missed84.evidence?.method).toBe("grouped");
    expect(editLoad(missed84, "digit:1")).toBe(missed84);

    // Safe practice checks all three AA.8 errors: 8,4 (lost), 9,14 (doubled), 9,4 (unchanged).
    const safe84 = checkLoad(
      enterValues(openLoad(startOf("D08", { source: "practice" })), [8, 4]),
      1000,
    );
    expect(safe84.submission?.error).toBe("exchange");
    expect(safe84.draft.cue).toEqual(["row73.4"]);

    const safe914 = checkLoad(
      enterValues(openLoad(startOf("D08", { source: "practice" })), [9, 14]),
      1000,
    );
    expect(safe914.submission?.error).toBe("exchange");
    expect(safe914.draft.cue).toEqual(["row73.4"]);

    const safe94 = checkLoad(
      enterValues(openLoad(startOf("D08", { source: "practice" })), [9, 4]),
      1000,
    );
    expect(safe94.submission?.error).toBe("unchanged");
    expect(safe94.draft.cue).toEqual(["row47.5"]);

    // Correct 8 and 14 accepted with equality 94 = 80 + 14.
    const ok = checkLoad(
      enterValues(editLoad(openLoad(startOf("D08", { stop: 22, source: "combat", warnedCost: 2 })), "open:2"), [8, 14]),
      2500,
    );
    expect(ok.outcome).toBe("accepted");
    expect(ok.evidence?.independent).toBe(true);
    expect(loadEquality(ok)).toBe("94 = 80 + 14");

    // Combat fallback sequences match CHAPTER2.md §2 and never repeat failed quantity back to back.
    const clatter: string[] = [];
    for (let i = 0; i < 6; i++) {
      const next = nextCombatLoad("C03", clatter);
      if (i > 0) expect(next).not.toBe(clatter.at(-1));
      clatter.push(next);
    }
    expect(clatter.slice(0, 4)).toEqual(["C03", "C05", "C09", "C03"]);

    const foreman: string[] = [];
    for (let i = 0; i < 6; i++) {
      const next = nextCombatLoad("D08", foreman);
      if (i > 0) expect(next).not.toBe(foreman.at(-1));
      foreman.push(next);
    }
    expect(foreman.slice(0, 5)).toEqual(["D08", "D11", "D02", "D05", "D08"]);
  });

  it("fades pictures by independent work, keeps models for AA.2/AA.5/AA.6/AA.8, starts AA.7 plain, and restores on Help", () => {
    // AA.1 pack: full -> reduced -> plain; step back on miss; Help restores full.
    const a1Book: RecordRow[] = [];
    const j1 = openLoad(startOf("A03"), { book: a1Book });
    expect(j1.draft.picture).toBe("full");
    a1Book.push(checkLoad(enterValues(j1, [1, 1]), 1000).evidence!);

    const j2 = openLoad(startOf("A05"), { book: a1Book });
    expect(j2.draft.picture).toBe("reduced");
    a1Book.push(checkLoad(enterValues(j2, [1, 6]), 2000).evidence!);

    const j3 = openLoad(startOf("A07"), { book: a1Book });
    expect(j3.draft.picture).toBe("plain");
    // Help brings full picture back, persists across resume, and prevents independent credit.
    const helped = editLoad(j3, "help");
    expect(helped.draft.picture).toBe("full");
    expect(helped.help).toEqual(["row35.3"]);
    const resumed = openLoad(startOf("A07"), { resume: JSON.parse(JSON.stringify(helped)) });
    expect(resumed.draft.picture).toBe("full");
    expect(resumed.help).toEqual(["row35.3"]);
    const solvedHelped = checkLoad(enterValues(resumed, [1, 7]), 3000);
    expect(solvedHelped.outcome).toBe("accepted");
    expect(solvedHelped.evidence?.independent).toBe(false);
    expect(solvedHelped.evidence?.strategy).toBe(false);
    a1Book.push(solvedHelped.evidence!);

    // After a helped attempt, next AA.1 steps back to full.
    const j4 = openLoad(startOf("A09"), { book: a1Book });
    expect(j4.draft.picture).toBe("full");

    // AA.7 digits always starts plain; Help brings picture back.
    const d04 = openLoad(startOf("D04", { stop: 20 }));
    expect(d04.draft.picture).toBe("plain");
    expect(editLoad(d04, "help").draft.picture).toBe("full");

    // AA.2, AA.5, AA.6, AA.8 open never drop to plain (models stay visible in reduced).
    for (const [firstId, secondId, thirdId] of [
      ["A04", "A02", "A06"],
      ["C04", "C07", "C08"],
      ["C06", "C02", "C11"],
      ["D08", "D02", "D11"],
    ] as const) {
      const b: RecordRow[] = [];
      const f1 = solveByHand(firstId, { source: "practice" }, { book: b }, 1000);
      expect(f1.draft.picture).toBe("full");
      b.push(f1.evidence!);
      const f2 = solveByHand(secondId, { source: "practice" }, { book: b }, 2000);
      expect(f2.draft.picture).toBe("reduced");
      b.push(f2.evidence!);
      const f3 = openLoad(startOf(thirdId, { source: "practice" }), { book: b });
      expect(f3.draft.picture).toBe("reduced");
    }
  });

  it("marks A01 as a warm-up (not AA.1 teen evidence) and keeps it from penalizing AA.1 mastery", () => {
    const a01 = solveByHand("A01", { source: "wild", stop: 3 }, { session: "s1", at: 100 }, 500);
    expect(a01.evidence?.warmup).toBe(true);
    expect(a01.evidence?.example).toBe(true);
    expect(a01.evidence?.independent).toBe(false);
    expect(a01.evidence?.strategy).toBeNull();
    expect(summary([a01.evidence!])).toBe("Introduced");
    expect(verified([a01.evidence!], "AA.1")).toBe(false);

    // Solving A01 after independent AA.1/AA.2 work never drops tier or prevents mastery.
    const book: RecordRow[] = [];
    for (const id of ["A03", "A04", "A05", "A02", "A07", "A06"]) {
      book.push(solveByHand(id, { source: "practice" }, { session: "day1", at: 1000, book }, 2000).evidence!);
    }
    book.push(solveByHand("A01", { source: "wild" }, { session: "day1", at: 3000, book }, 3500).evidence!);
    expect(summary(book)).toBe("Proficient");
    // Fresh transfer item A10 at >= 24h in day2 achieves Mastered.
    book.push(
      solveByHand("A10", { source: "practice" }, { session: "day2", at: 1000 + DAY, book }, 2000 + DAY).evidence!,
    );
    expect(summary(book)).toBe("Mastered");
    expect(tierLevel(book)).toBe(3);
  });

  it("blocks B10 (30) from double-crediting or manufacturing delayed mastery and enforces 1/7/21/42 review intervals", () => {
    const book: RecordRow[] = [];
    // Solve B01 (example), B02 (30), B03 (40), B04 (50), B05 (60), B06 (70), B07 (80) on day 1.
    for (const id of ["B01", "B02", "B03", "B04", "B05", "B06", "B07"]) {
      book.push(
        solveByHand(id, { source: "practice" }, { session: "day1", at: 1000, book }, 2000).evidence!,
      );
    }
    expect(summary(book)).toBe("Proficient");

    // On day 2 (>= 24h later), solving B10 (same 30 as B02!) is accepted but NOT fresh independent
    // and CANNOT manufacture delayed mastery (and does not erase B02's earlier credit).
    const b10 = solveByHand(
      "B10",
      { source: "practice" },
      { session: "day2", at: 1000 + DAY, book },
      2500 + DAY,
    );
    expect(b10.outcome).toBe("accepted");
    expect(b10.evidence?.independent).toBe(false);
    expect(b10.evidence?.strategy).toBeNull();
    book.push(b10.evidence!);
    expect(summary(book)).toBe("Proficient");

    // Even if a caller forged strategy:true on a duplicate quantity, academy.summary still refuses it.
    expect(summary([...book.slice(0, -1), { ...b10.evidence!, strategy: true }])).toBe("Proficient");

    // A genuinely fresh transfer item (B08 = 90) at < 24h stays Proficient, and at >= 24h achieves Mastered.
    const tooEarly = solveByHand(
      "B08",
      { source: "practice" },
      { session: "day2", at: 1000 + DAY - 5000, book },
      1000 + DAY - 1,
    );
    expect(summary([...book, tooEarly.evidence!])).toBe("Proficient");

    const onTime = solveByHand(
      "B08",
      { source: "practice" },
      { session: "day2", at: 1000 + DAY, book },
      2000 + DAY,
    );
    expect(onTime.evidence?.independent).toBe(true);
    expect(summary([...book, onTime.evidence!])).toBe("Mastered");
    expect(pathway([...book, onTime.evidence!], 3).complete).toBe(true);

    // Practice deduplication & review picking & intervals (1, 7, 21, 42 days).
    expect(practiceLoad(3, book)?.item).toBe("B08");
    expect(reviewLoad("B02", book)).toBe("B06");
    expect(reviewLoad("C04", [])).toBe("C07");
    expect(reviewLoad("D04", [])).toBe("D07");
    expect(reviewIntervals).toEqual([1, 7, 21, 42]);
    expect(nextLoadReview(0, 0)).toBe(1 * DAY);
    expect(nextLoadReview(0, 1)).toBe(7 * DAY);
    expect(nextLoadReview(0, 2)).toBe(21 * DAY);
    expect(nextLoadReview(0, 3)).toBe(42 * DAY);
    expect(nextLoadReview(0, 9)).toBe(42 * DAY);
  });

  it("supports worked example A01 outside combat/stones, split bundling, and blocks dodger bots from winning", () => {
    // Worked example A01 steps 1 -> 2 -> 3 -> back.
    let job = openLoad(startOf("A03"));
    job = editLoad(job, "show");
    expect(job.draft.exampleStep).toBe(1);
    expect(job.draft.cue).toEqual(["row74.1"]);
    expect(loadView(job)).toContain('data-example-step="1"');
    // Normal edits blocked while worked example is active.
    expect(editLoad(job, "digit:1")).toBe(job);
    job = editLoad(job, "next");
    expect(job.draft.exampleStep).toBe(2);
    expect(job.draft.cue).toEqual(["row74.2"]);
    job = editLoad(job, "next");
    expect(job.draft.exampleStep).toBe(3);
    expect(job.draft.cue).toEqual(["row74.3"]);
    expect(loadView(job)).toContain("10 = 10 + 0");
    job = editLoad(job, "back");
    expect(job.draft.exampleStep).toBe(0);
    expect(job.help).toEqual(["row74.1", "row74.2", "row74.3"]);

    // Worked example unavailable in combat or on D06 stones.
    const combat = openLoad(startOf("C03", { stop: 15, source: "combat", warnedCost: 2 }));
    expect(editLoad(combat, "show")).toBe(combat);
    const stones = openLoad(startOf("D06", { source: "practice" }));
    expect(editLoad(stones, "show")).toBe(stones);
    expect(editLoad(stones, "help").draft.cue).toEqual(["row93.1"]);

    // Split (C04 = 43): bundling 10 crystals records method:"grouped" without filling fields.
    let split = openLoad(startOf("C04", { stop: 18 }));
    for (let i = 0; i < 10; i++) split = editLoad(split, "touch:" + i);
    split = editLoad(split, "pack");
    expect(split.draft.bundles).toHaveLength(1);
    expect(split.draft.fields).toEqual([null, null]);
    split = editLoad(split, "unpack");
    expect(split.draft.bundles).toHaveLength(0);
    split = editLoad(split, "together");
    expect(split.draft.bundles).toHaveLength(1);
    expect(split.draft.fields).toEqual([null, null]);

    // Dodger bot: touching, opening, pouring, bundling, asking help, worked example without entering answer never wins.
    for (const id of Object.values(firstLoads)) {
      let d = openLoad(startOf(id, { source: "practice" }));
      d = runEdits(d, "listen", "help", "together", "touch:0", "open:0", "pour", "reset", "field:1", "field:0");
      expect(readyToCheck(d)).toBe(false);
      expect(checkLoad(d, 1000).outcome).toBe("editing");
    }
  });

  it("emits only spoken.json cue IDs and embeds zero spoken sentences in loadView", () => {
    const allowedCues = new Set([
      "row35.3", "row35.4", "row37.2", "row38.3", "row42.2", "row43.2", "row43.3",
      "row45.3", "row46.3", "row47.5", "row47.5s", "row47.5b", "row73.1", "row73.2", "row73.3", "row73.4",
      "row73.5", "row73.6", "row74.1", "row74.2", "row74.3", "row91.1", "row91.2",
      "row93.1", "row98.1", "row102.1", "row104.1", "row106.1", "row108.1",
      "row110.1", "row113.1", "row114.1", "row117.1", "row119.1", "row123.1",
      "row125.1", "row125.2", "row126.1", "row126.2", "row127.1", "row131.1",
      "row133.1", "row136.1", "row137.1", "row139.1", "row140.1",
    ]);
    const spokenPath =
      "/Users/tony.guillaro/ai-runs/turntail/ch2-plan-2026-12-18/checks/spoken.json";
    const spokenMap = existsSync(spokenPath)
      ? new Map(
          (
            JSON.parse(readFileSync(spokenPath, "utf8")) as {
              lines: { id: string; text: string }[];
            }
          ).lines.map((l) => [l.id, l.text]),
        )
      : null;

    for (const p of loadItems) {
      const opened = openLoad(startOf(p.item, { source: "practice" }));
      const helped = editLoad(opened, "help");
      const together = editLoad(opened, "together");
      for (const id of [...opened.draft.cue, ...helped.draft.cue, ...together.draft.cue]) {
        expect(allowedCues.has(id), `${p.item}:${id}`).toBe(true);
        if (spokenMap) expect(spokenMap.has(id), `${p.item}:spoken:${id}`).toBe(true);
      }

      // Without a caption resolver, caption text stays empty and only cue IDs appear.
      const bareHtml = loadView(opened);
      expect(bareHtml).toContain(`data-cue="${opened.draft.cue.join(" ")}"`);
      expect(bareHtml).toContain('aria-live="polite"></p>');
      if (spokenMap) {
        for (const id of opened.draft.cue) {
          expect(bareHtml).not.toContain(spokenMap.get(id)!);
        }
      }
    }
  });

  it("lays C04's 43 crystals as an organic loose pile and syncs plus steppers into number boxes", () => {
    // LEAD-NOTES #3: no neat rows of 10 or 11 on C04.
    const lift = openLoad(startOf("C04", { stop: 18 }));
    const liftHtml = loadView(lift);
    const coords = [...liftHtml.matchAll(/left:([\d.]+)%;top:([\d.]+)%/g)].map((m) => [
      Number(m[1]),
      Number(m[2]),
    ]);
    expect(coords).toHaveLength(43);
    // Count distinct rounded y bands (5% buckets): must not collapse into 4 even rows of 11.
    const yCounts = new Map<number, number>();
    for (const [, y] of coords) {
      const band = Math.round(y / 5);
      yCounts.set(band, (yCounts.get(band) ?? 0) + 1);
    }
    expect(Math.max(...yCounts.values())).toBeLessThan(10);

    // LEAD-NOTES #5: tapping + on Full carts and Loose crystals fills the number boxes too.
    let pack = openLoad(startOf("A03", { stop: 3 }));
    pack = editLoad(pack, "add:0");
    pack = editLoad(pack, "add:1");
    expect(pack.draft.fields).toEqual([1, 1]);
    expect(readyToCheck(pack)).toBe(true);
    const packHtml = loadView(pack);
    expect(packHtml).toContain('data-x="field:0" data-empty="false" data-value="1"');
    expect(packHtml).toContain('data-x="field:1" data-empty="false" data-value="1"');
    expect(checkLoad(pack, 2000).outcome).toBe("accepted");

    // LEAD-NOTES #14: wrong pack/split number returns row35.3 ("Each cart holds ten crystals.").
    let wrongPack = openLoad(startOf("A03", { stop: 3 }));
    wrongPack = editLoad(editLoad(editLoad(wrongPack, "digit:1"), "field:1"), "digit:2");
    const packMiss = checkLoad(wrongPack, 2100);
    expect(packMiss.draft.cue).toEqual(["row35.3"]);

    // LEAD-NOTES #15: unchanged on open-cart returns row47.5 before opening, row73.4 after opening.
    let d08Unopened = openLoad(startOf("D08", { stop: 22, source: "practice" }));
    d08Unopened = editLoad(editLoad(editLoad(d08Unopened, "digit:9"), "field:1"), "digit:4");
    expect(checkLoad(d08Unopened, 2200).draft.cue).toEqual(["row47.5"]);
    let d08Opened = openLoad(startOf("D08", { stop: 22, source: "practice" }));
    d08Opened = editLoad(d08Opened, "open:0");
    d08Opened = editLoad(editLoad(editLoad(d08Opened, "digit:9"), "field:1"), "digit:4");
    expect(checkLoad(d08Opened, 2300).draft.cue).toEqual(["row73.4"]);

    // LEAD-NOTES #17: later reduced open-cart board uses short prompt row47.5s + row47.5b.
    const prior = checkLoad(
      editLoad(editLoad(editLoad(editLoad(editLoad(editLoad(openLoad(startOf("D08", { source: "practice" })), "open:0"), "pour"), "digit:8"), "field:1"), "digit:1"), "digit:4"),
      2400,
    );
    const laterOpen = openLoad(startOf("D11", { source: "practice" }), { book: [prior.evidence!] });
    expect(laterOpen.draft.picture).toBe("reduced");
    expect(laterOpen.draft.cue).toEqual(["row47.5s", "row47.5b"]);
  });
});

import { expect, it } from "vitest";
import {
  attempt,
  boardAction,
  chapterTask,
  mistake,
  modelStep,
  resumeChapter,
  type MathAttempt,
} from "../src/gloveLesson";
import {
  evidence,
  gateRefill,
  rescueTask,
  shape,
  tier,
  type Task,
} from "../src/learning";
import lines from "../src/lines.json";

function act(t: Task, ...actions: string[]) {
  for (const a of actions) boardAction(t, a);
}
function check(t: Task, n: number) {
  act(t, ...[...String(n)].map((x) => "digit:" + x), "check");
}
const gate = () => chapterTask(0, "mirror", "play", 1);
const lift = (last?: boolean) => chapterTask(1, "lift", "play", 1, last);
const brack = (last?: boolean) => chapterTask(2, "spring", "play", 1, last);

it("steps back from each moment's own default, even after a fully drawn lift", () => {
  expect(gate().boardLevel).toBe("M1");
  expect(lift().boardLevel).toBe("S2");
  expect(lift(true).boardLevel).toBe("S2");
  expect(brack().boardLevel).toBe("S3");
  expect(brack(false).boardLevel).toBe("S2");
  const t = lift(false);
  expect(t.boardLevel).toBe("S1");
  act(t, "swap", "spark:4", "spark:3", "back:3", "spark:3", "spark:2");
  expect(t.swapped).toBe(true);
  expect(t.prompt).toBe("extra");
  expect(shape(t)).toMatchObject({ base: 8, extra: 5, left: 3 });
  expect(mistake(t, 15)[0]).toBe("double-count");
  check(t, 13);
  expect(attempt(t)).toMatchObject({ alone: true, answers: [13], help: [] });
  expect(brack(attempt(t).alone).boardLevel).toBe("S3");
});

it.each([0, 2] as const)(
  "keeps a separate record and reminder through two wraps at step %i",
  (step) => {
    const log: MathAttempt[] = [];
    const answers =
      step === 0 ? [3, 2, 5, 1, 2, 5, 1, 2] : [12, 14, 11, 15, 14, 11, 15, 14];
    const prompts =
      step === 0
        ? ["pair", "pair8", "pair5", "pair9"]
        : ["bellSparks", "bell95", "bell83", "bell87"];
    for (const [i, right] of answers.entries()) {
      const t = chapterTask(
        step,
        "mirror",
        "play",
        1,
        undefined,
        structuredClone(log),
      );
      const q = prompts[i ? 1 + ((i - 1) % 3) : 0];
      expect(t.boardLevel).toBe(step ? (i ? "S2" : "S3") : "M1");
      expect(t.prompt).toBe(log.at(-1)?.hint ?? q);
      expect(t.queued).toEqual(i ? [q] : []);
      expect(t.hints).toEqual([]);
      const solved = structuredClone(t);
      check(solved, right);
      expect(attempt(solved)).toMatchObject({
        alone: true,
        answers: [right],
        outcome: "solved",
      });
      expect(lines).toHaveProperty(solved.prompt);
      expect(evidence(solved, "play").outside).toBe(
        step === 0 ? 1 : right - 10,
      );
      check(t, 99);
      expect(attempt(t)).toMatchObject({
        outcome: "miss",
        alone: false,
        answers: [99],
      });
      log.push(attempt(t));
    }
    expect(new Set(log.map((x) => x.id)).size).toBe(answers.length);
  },
);

it("uses the typed Gate answer independently of practice, overfill or erased digits", () => {
  const t = gate();
  act(t, "spark:3", "spark:1", "spark:2", "spark:0", "check");
  expect(t.prompt).toBe("gateExtra2");
  expect(t.responses).toEqual([]);
  expect(t.hints).toEqual([]);
  act(t, "digit:9", "digit:9", "digit:3", "erase", "erase");
  check(t, 4);
  expect(attempt(t)).toMatchObject({
    mistakes: ["counted-the-start"],
    hint: "hintEmpty",
    alone: false,
  });
  const early = gate();
  act(early, "spark:3");
  check(early, 3);
  expect(early.modeling).toBe(true);
  const row = evidence(early, "play");
  modelStep(early);
  modelStep(early);
  expect(early.moved).toEqual([3, 0, 1]);
  expect(row).toMatchObject({
    grouped: [3],
    outside: 1,
    independent: true,
    strategy: false,
    demonstratedSkills: [],
  });
});

it("counts the original addition on Gate Help and skips one-spark or full gaps", () => {
  const t = gate();
  act(t, "tip", "tip");
  expect(t.moved).toEqual([0]);
  act(t, "spark:3", "tip");
  expect(t.moved).toEqual([]);
  expect(t.locked).toBe(true);
  for (let i = 1; i <= 3; i++) {
    act(t, "back:0", "spark:3", "digit:9");
    modelStep(t);
    expect(t.moved.length).toBe(i);
  }
  act(t, "tip", "tip", "back:1");
  expect(t.prompt).toBe("helpHowMany");
  expect(t.moved).toHaveLength(3);
  check(t, 3);
  expect(attempt(t).alone).toBe(false);
  const one = gate();
  one.pair = [9, 2];
  act(one, "tip", "tip");
  expect(one.hints).toEqual(["helpSpots", "helpTogether"]);
  const full = gate();
  act(full, "spark:0", "spark:1", "spark:2", "tip");
  expect(full.hints).toEqual(["helpTogether"]);
  expect(full.moved).toEqual([]);
});

it("uses tie priority on 9 + ?, 5 + ?, 9 + 5 and 8 + 3", () => {
  const t = gate();
  t.pair = [9, 2];
  check(t, 0);
  expect(attempt(t)).toMatchObject({
    mistakes: ["stopped-short"],
    hint: "hintFill",
  });
  const five = gate();
  five.pair = [5, 6];
  check(five, 5);
  expect(five.stage).toBe("done");
  const b = brack();
  b.pair = [9, 5];
  expect(mistake(b, 15)).toEqual(["double-count", "hintOnceAgain"]);
  b.pair = [8, 3];
  expect(mistake(b, 10)).toEqual(["only-ten", "hintLeftGlove"]);
  expect(mistake(b, 1)).toEqual(["only-the-rest", "hintAddTenGlove"]);
  expect(mistake(b, 12)).toEqual(["one-off", "hintSlowAgain"]);
  expect(mistake(b, 8)).toEqual(["other", "hintPlanGlove"]);
});

it("opens the pile on Help, fixes the split, and counts each outside spark once", () => {
  const t = brack();
  act(t, "swap", "pile", "spark:0");
  expect(t.moves).toEqual([]);
  act(t, "tip", "pile", "swap", "spark:3");
  expect(t.support).toBe("S2");
  expect(t.moved).toEqual([0]);
  act(t, "tip", "back:0");
  expect(t.support).toBe("S1");
  expect(t.prompt).toBe("helpCountOnGlove");
  expect(t.moved).toEqual([0, 1, 2]);
  act(t, "tip", "spark:3", "spark:3", "tip", "spark:0");
  expect(t.touched).toEqual([3]);
  act(t, "spark:4");
  expect(t.prompt).toBe("total2");
  act(t, "tip", "spark:4", "spark:3");
  expect(t.stage).toBe("sum");
  check(t, 12);
  expect(evidence(t, "play")).toMatchObject({
    strategy: null,
    independent: false,
    boardLevel: "S3",
  });
});

it("preserves automatic help, previous answers, and the full wheel on resume", () => {
  const t = lift();
  check(t, 3);
  expect(t.prompt).toBe("hintAddTenWheel");
  check(t, 15);
  expect(t.autoHelp).toBe(true);
  act(t, "tip", "pile", "pile", "pile");
  expect(t.moved).toEqual([0, 1]);
  expect(t.hints).toEqual(["helpFillWheel"]);
  expect(mistake(t, 3)[1]).toBe("hintFullWheel");
  const saved = structuredClone(t);
  resumeChapter(saved);
  act(saved, "tip", "tip", "spark:2", "spark:4", "spark:3");
  expect(saved.prompt).toBe("total3");
  check(saved, 13);
  expect(attempt(saved)).toMatchObject({
    outcome: "solved",
    answers: [3, 15, 13],
    alone: false,
  });
});

it("skips missing strategy observations when deciding the next tier", () => {
  const a = lift();
  act(a, "pile", "pile");
  check(a, 13);
  const b = brack();
  check(b, 12);
  const seen = evidence(a, "play"),
    unobserved = evidence(b, "play");
  expect(unobserved.strategy).toBeNull();
  expect(tier([seen, unobserved, seen])).toBe(tier([seen, seen]));
});

it("migrates older drafts with their moves, digits and help, leaving reversed drafts intact", () => {
  const t = gateRefill("mirror", "play", 1);
  t.prompt = "gateCheck";
  t.moved = [1, 3];
  t.hints = ["few"];
  resumeChapter(t);
  expect(t).toMatchObject({
    prompt: "pair",
    moved: [1, 3],
    digits: "",
    boardLevel: "M1",
  });
  check(t, 3);
  expect(attempt(t).alone).toBe(false);
  const wheel = rescueTask(1, "lift", "play", 1);
  wheel.digits = "1";
  wheel.prompt = "retryTotal";
  resumeChapter(wheel);
  expect(wheel).toMatchObject({
    boardLevel: "S1",
    digits: "1",
    prompt: "tenWheel",
  });
  const other = rescueTask(2, "spring", "play", 1);
  other.reverse = true;
  const snapshot = structuredClone(other);
  resumeChapter(other);
  expect(other).toEqual(snapshot);
});

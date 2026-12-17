// Pure domain rules. No rendering or game objects enter this module.
import lesson from "./lesson.json";
import { fact, sumKey } from "./academy";
export { lesson };
export type Pair = [number, number];
export type Step = 0 | 1 | 2;
export type Move = "mirror" | "spring" | "lift";
export type Level = 1 | 2 | 3;
export type Response = {
  pair?: Pair;
  kind: "sum" | "remainder" | "warmup" | "overfill" | "short" | "makeTen";
  answer: number;
  moved: number[];
  reverse: boolean;
  correct: boolean;
  pattern?: string;
};
export type Evidence = {
  id: string;
  skill: string;
  step: Step;
  pair: Pair;
  level: Level;
  move: Move;
  responses: Response[];
  hints: string[];
  moves: string[];
  duration: number;
  initial: boolean;
  independent: boolean;
  strategy: boolean;
  transfer: boolean;
  mode: "independent" | "guided" | "demonstrated";
  at: number;
  session: string;
  total: number;
  reverse: boolean;
  outside: number;
  grouped: number[];
  demonstratedSkills?: ("P.11" | "P.12")[];
};
export type Task = {
  makeTen?: boolean;
  // Rescue tasks use a keypad. "" means no answer yet, "0" is an answer.
  digits?: string;
  id: string;
  step: Step;
  pair: Pair;
  level: Level;
  move: Move;
  reverse: boolean;
  moved: number[];
  moves: string[];
  touched: number[];
  responses: Response[];
  hints: string[];
  prompt: string;
  returning?: boolean;
  stage: "sum" | "count" | "small" | "shown" | "done";
  duration: number;
  seed: number;
};
export const all: Pair[] = [];
for (let a = 1; a <= 9; a++)
  for (let b = 1; b <= 9; b++) if (a + b > 10) all.push([a, b]);
export const shape = ({
  pair: [a, b],
  reverse,
}: Pick<Task, "pair" | "reverse">) => {
  const [base, extra] = reverse ? [b, a] : [a, b];
  const need = 10 - base;
  return { base, extra, need, left: extra - need, total: base + extra };
};
export function tier(history: Evidence[], start: Level = 1) {
  let right = 0,
    wrong = 0,
    tier = Number(start);
  for (const r of history) {
    right = r.strategy ? right + 1 : 0;
    wrong = r.initial ? 0 : wrong + 1;
    if (right >= 2) {
      tier = Math.min(3, tier + 1);
      right = 0;
    }
    if (wrong >= 2) {
      tier = Math.max(1, tier - 1);
      wrong = 0;
    }
  }
  return tier as Level;
}
export const pairKey = ([a, b]: Pair) => Math.min(a, b) * 10 + Math.max(a, b);
export function generate(
  seed: number,
  level: Level,
  history: Pair[],
  answered: readonly string[] = [],
) {
  const rules = lesson.skills.find((x) => x.id === lesson.primary)!
    .difficultyTiers[level - 1];
  const possible = all.filter(
    ([a, b]) =>
      a >= rules.min && a <= rules.max && b >= (rules.secondMinimum ?? 1),
  );
  const used = new Set(history.map(pairKey));
  const facts = new Set(answered.map(fact));
  const unseen = possible.filter(([a, b]) => !facts.has(sumKey(a, b)));
  const pool = unseen.length ? unseen : possible;
  const fresh = pool.filter((p) => !used.has(pairKey(p)));
  const options = fresh.length ? fresh : pool;
  return options[(Math.imul(seed + 7, 2654435761) >>> 0) % options.length];
}
function askTotal(step: Step, pair: Pair) {
  return step === 0 && pair[0] === 8 && pair[1] === 5
    ? "firstGlove"
    : "q" + pair.join("");
}
export function request(
  step: Step,
  move: Move,
  session: string,
  seed: number,
  history: Evidence[],
  adaptive: boolean,
  start: Level = 1,
  answered: readonly string[] = [],
): Task {
  const level = adaptive ? tier(history, start) : ([1, 2, 3] as Level[])[step];
  const pair = adaptive
    ? generate(
        seed + step,
        level,
        history.map((i) => i.pair),
        answered,
      )
    : (lesson.examples[step] as Pair);
  return {
    id: session + "-" + step,
    step,
    move,
    pair,
    level,
    seed,
    reverse: false,
    moved: [],
    touched: [],
    moves: [],
    hints: [],
    responses: [],
    prompt: askTotal(step, pair),
    stage: "sum",
    duration: 0,
  };
}
// B5 asks for the ten-frame itself. A saved older sum still uses its own
// wording, pair, pieces and answer, even at the Gate.
export function gateRefill(
  move: "spring" | "mirror",
  session: string,
  seed: number,
): Task {
  return {
    ...request(0, move, session, seed, [], false),
    makeTen: true,
    pair: [7, 4],
    prompt: "pair",
  };
}
export function rescueTask(
  step: 1 | 2,
  move: Move,
  session: string,
  seed: number,
): Task {
  const t = request(step, move, session, seed, [], false);
  t.pair = step === 1 ? [8, 5] : [7, 5];
  return resumeRescueTask(t);
}
function question(t: Task) {
  if (t.makeTen)
    return t.pair[0] === 6 ? "gateSix" : t.pair[0] === 8 ? "gateEight" : "pair";
  if (t.digits !== undefined) {
    const [a, b] = t.pair;
    if (t.step === 1 && a === 8 && b === 5) return "liftSparks";
    if (t.step === 2 && a === 7 && b === 5) return "bellSparks";
  }
  return askTotal(t.step, t.pair);
}
// Placeholder variants until the checked math set arrives.
export function retryQuestion(t: Task) {
  if (t.step === 1) return;
  const variants: Pair[] =
    t.step === 0
      ? [
          [6, 5],
          [8, 3],
        ]
      : [
          [8, 4],
          [6, 6],
        ];
  t.responses.at(-1)!.pair = t.pair;
  t.pair = variants.find((p) => pairKey(p) !== pairKey(t.pair))!;
  t.reverse = false;
  t.moved = [];
  t.touched = [];
  t.stage = "sum";
  if (t.step === 0) t.makeTen = true;
  else t.digits = "";
  t.prompt = question(t);
}
// Keep a pre-rescue save's pair, pieces and help history. A former
// multiple-choice demonstration returns to its actual sum on the keypad.
export function resumeRescueTask(t: Task) {
  if (t.step === 0) return t;
  if (t.stage === "done") t.prompt = solvedRescue(t);
  if (t.digits !== undefined) return t;
  t.digits = "";
  if (t.stage === "shown" || t.stage === "small") t.stage = "sum";
  if (t.stage === "sum") t.prompt = question(t);
  return t;
}
export function enterDigit(t: Task, n: number) {
  if (
    t.stage !== "sum" ||
    t.digits === undefined ||
    t.digits.length >= 2 ||
    !Number.isInteger(n) ||
    n < 0 ||
    n > 9
  )
    return;
  t.digits = (t.digits === "0" ? "" : t.digits) + n;
}
export function eraseDigit(t: Task) {
  if (t.stage === "sum" && t.digits) t.digits = t.digits.slice(0, -1);
}
export function checkTotal(t: Task) {
  if (t.stage !== "sum" || !t.digits) return;
  const n = Number(t.digits);
  t.digits = "";
  submit(t, n);
}
export function checkGlove(t: Task) {
  if (!t.makeTen || t.stage !== "sum") return;
  const filled = shape(t).base + t.moved.length;
  const correct = filled === 10;
  record(
    t,
    "makeTen",
    filled,
    correct,
    correct ? undefined : "Incomplete group",
  );
  if (correct) t.stage = "done";
  else hint(t, "gateCheck");
}
export function options(t: Task) {
  const { extra, total, left } = shape(t);
  const list = [
    ...new Set([total, 10, 10 + extra, total - 1, total + 1, left]),
  ].filter((x) => x <= 20);
  const k = (t.seed + t.step + 2) % list.length;
  return list.slice(k).concat(list.slice(0, k));
}
export function hint(t: Task, prompt: string) {
  t.prompt = prompt;
  t.hints.push(prompt);
}
const record = (
  t: Task,
  kind: Response["kind"],
  answer: number,
  correct: boolean,
  pattern?: string,
) => {
  t.responses.push({
    kind,
    answer,
    moved: [...t.moved],
    reverse: t.reverse,
    correct,
    pattern,
  });
};
function show(t: Task) {
  const { need } = shape(t);
  t.moved = Array.from({ length: need }, (_, i) => i);
  t.moves.push("Companion fills the frame");
  t.stage = "shown";
  hint(t, "together");
}
function recover(t: Task, prompt: string) {
  const errors = t.responses.filter(
    (r) => !r.correct && r.kind !== "warmup",
  ).length;
  if (errors >= 4 || t.stage === "shown") {
    show(t);
    return;
  }
  if (errors === 3 && !t.hints.includes("smaller")) {
    t.stage = "small";
    hint(t, "smaller");
    return;
  }
  hint(
    t,
    errors === 2 && t.moved.length !== shape(t).need ? "guideTen" : prompt,
  );
}
function totalPrompt(t: Task) {
  if (t.digits !== undefined) return "retryTotal";
  const { left } = shape(t);
  return t.step === 0 && left === 3 ? "gloveThree" : "total" + left;
}
export function transfer(t: Task, i: number, undo = false) {
  const { need, extra } = shape(t);
  if (t.stage !== "sum" || !Number.isInteger(i) || i < 0 || i >= extra) return;
  if (undo) {
    t.prompt = question(t);
    t.moved = t.moved.filter((n) => n !== i);
    t.moves.push("Returned spark #" + (i + 1));
    return;
  }
  if (t.moved.includes(i)) return;
  if (t.moved.length === need) {
    if (t.makeTen) return hint(t, "gateExtra");
    if (t.digits !== undefined) return hint(t, "extra");
    record(t, "overfill", need + 1, false, "Too many for ten");
    recover(t, "extra");
    return;
  }
  t.moved.push(i);
  t.moves.push("Moved spark #" + (i + 1));
  if (t.makeTen) t.prompt = question(t);
  else if (t.moved.length === need) t.prompt = totalPrompt(t);
}
export function reverse(t: Task) {
  if (t.makeTen || t.stage !== "sum") return;
  t.reverse = !t.reverse;
  t.moved = [];
  t.touched = [];
  t.moves.push("Switch groups");
  t.prompt = question(t);
}
export function outside(t: Task, i: number) {
  if (
    t.stage !== "count" ||
    !Number.isInteger(i) ||
    t.touched.includes(i) ||
    t.moved.includes(i) ||
    i < 0 ||
    i >= shape(t).extra
  )
    return;
  t.touched.push(i);
  t.moves.push("Counted spark #" + (i + 1));
  if (t.touched.length === shape(t).left) {
    if (t.digits === undefined) record(t, "remainder", t.touched.length, true);
    t.stage = "sum";
    t.prompt = totalPrompt(t);
  }
}
export function help(t: Task) {
  if (t.stage === "done") return;
  if (t.makeTen) return hint(t, "few");
  if (t.digits !== undefined) {
    if (t.stage === "count") return hint(t, "guideSplit");
    const { need, extra } = shape(t);
    if (t.moved.length < need) {
      if (!t.hints.length) return hint(t, "qHelp");
      // Model just the missing moves. The child still counts and enters a total.
      for (let i = 0; i < extra && t.moved.length < need; i++)
        if (!t.moved.includes(i)) t.moved.push(i);
      t.moves.push("Companion models the split");
      t.hints.push("watch");
    }
    t.stage = "count";
    t.touched = [];
    return hint(t, "guideSplit");
  }
  if (t.hints.length >= 2 || t.stage === "small") {
    show(t);
    return;
  }
  if (t.moved.length !== shape(t).need) {
    hint(t, "qHelp");
    if (t.hints.length > 1) show(t);
    return;
  }
  t.touched = [];
  t.stage = "count";
  hint(t, "guideSplit");
}
// A saved board from before chapter one may have a different sum.
// Only use a numbered recording when it matches the actual pieces.
function solvedRescue(t: Task) {
  const { total } = shape(t);
  if (t.step === 1) return total === 13 ? "liftPower" : "liftWorking";
  if (total !== 12) return "gloveWorking";
  return t.move === "mirror" ? "bellMirror" : "bellSpring";
}

export function submit(t: Task, n: number) {
  if (t.makeTen || t.stage === "done" || t.stage === "count") return;
  if (t.stage === "small") {
    record(t, "warmup", n, n === 1);
    if (n !== 1) {
      show(t);
      return;
    }
    t.stage = "sum";
    hint(t, "watch");
    t.moved = Array.from({ length: shape(t).need }, (_, i) => i);
    t.moves.push("Companion models the split");
    return;
  }
  const { need, extra, total, left } = shape(t);
  const full = t.moved.length === need;
  if (total === n) {
    if (!full && t.step === 2 && t.digits === undefined) {
      record(t, "short", n, true, "Total without a full group");
      if (t.responses.filter((r) => r.kind === "short").length >= 3) show(t);
      else if (t.responses.filter((r) => r.kind === "short").length === 2)
        hint(t, "guideTen");
      else t.prompt = "showTen";
      return;
    }
    record(t, "sum", n, true);
    t.stage = "done";
    t.prompt =
      t.digits !== undefined
        ? solvedRescue(t)
        : t.move === "lift"
          ? "liftPower"
          : !full
            ? "direct"
            : "success";
    return;
  }
  const double = n === 10 + extra && full;
  const reason = double
    ? "Possible double count"
    : n === 10
      ? "Only ten"
      : n === left
        ? "Only the rest"
        : Math.abs(n - total) === 1
          ? "One off"
          : !full
            ? "Incomplete group"
            : "Check total";
  record(t, "sum", n, false, reason);
  if (t.digits !== undefined && !full) return hint(t, "guideTen");
  if (full || n === 10 || n === left || Math.abs(n - total) === 1) {
    if (!full) {
      t.moved = Array.from({ length: need }, (_, i) => i);
      t.moves.push("Companion models the split");
    }
    t.stage = "count";
    t.touched = [];
    const respond = t.digits === undefined ? recover : hint;
    respond(
      t,
      double
        ? need === 2
          ? t.step === 0
            ? "gloveTwo"
            : "doubleTwo"
          : "double"
        : n === 10
          ? "stopTen"
          : n === left
            ? "remaining"
            : "count",
    );
  } else recover(t, "few");
}
export function evidence(t: Task, session: string, at = Date.now()): Evidence {
  if (t.stage !== "done") throw Error("pending");
  const {
    id,
    step,
    pair,
    move,
    level,
    moves,
    responses,
    hints,
    duration,
    reverse,
  } = structuredClone(t);
  const d = shape(t),
    initial = responses[0]?.correct === true;
  const independent =
    initial && !hints.length && responses.every((r) => r.correct);
  const strategy = independent && t.moved.length === d.need;
  return {
    id,
    skill: lesson.primary,
    step,
    pair,
    move,
    level,
    moves,
    responses,
    hints,
    duration,
    reverse,
    initial,
    independent,
    strategy,
    ...(t.digits !== undefined
      ? {
          demonstratedSkills: strategy
            ? (["P.11", "P.12"] as ("P.11" | "P.12")[])
            : [],
        }
      : {}),
    transfer: false,
    mode: independent
      ? "independent"
      : hints.includes("together") || hints.includes("watch")
        ? "demonstrated"
        : "guided",
    at,
    session,
    total: d.total,
    outside: d.left,
    grouped: [...t.moved],
  };
}
export function mastery(history: Evidence[]) {
  const list = [
    ...new Map(
      history.filter((x) => x.skill === lesson.primary).map((r) => [r.id, r]),
    ).values(),
  ];
  const recent = list.slice(-6).filter((e) => e.strategy);
  const p = lesson.mastery;
  if (
    recent.length >= p.mastered &&
    recent.some((x) => x.transfer) &&
    recent.some((x) =>
      list.some(
        (y) =>
          y.strategy &&
          x.session !== y.session &&
          x.at - y.at >= p.hours * 3600000,
      ),
    )
  )
    return "Mastered";
  const last = list.slice(-4).filter((x) => x.strategy);
  if (
    last.length >= p.proficient &&
    last.filter((x) => x.level >= 2 || x.transfer).length >= 2
  )
    return "Proficient";
  return list.length ? "Practicing" : "Not started";
}
export function recommend(rows: Evidence[]) {
  const misses = rows.map((e) => e.responses.find((r) => !r.correct)?.pattern);
  const often = (s: string[]) =>
    misses.filter((x) => x && s.includes(x)).length >= 2;
  if (mastery(rows) === "Mastered")
    return "Try making ten in an addition story problem.";
  if (rows.at(-1)?.strategy && rows.at(-2)?.strategy)
    return "Check again after a day with new numbers and real objects.";
  if (often(["Too many for ten", "Incomplete group"]))
    return "Practice pairs that make ten with a ten-frame.";
  if (often(["Possible double count", "Only ten"]))
    return "Split a group in two. Point to each part and put it back together.";
  if (misses.some(Boolean))
    return "Count on from ten, touching only the sparks outside the glove.";
  return "Show the split on a new problem, then revisit it tomorrow.";
}

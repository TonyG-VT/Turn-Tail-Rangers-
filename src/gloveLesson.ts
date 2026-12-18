// Chapter one keeps failed asks separate from the solved rows that pay rewards.
import {
  enterDigit,
  eraseDigit,
  request,
  shape,
  type BoardLevel,
  type Move,
  type Pair,
  type Step,
  type Task,
} from "./learning";

export type MathAttempt = {
  id: string;
  step: Step;
  pair: Pair;
  boardLevel: BoardLevel;
  alone: boolean;
  answers: number[];
  help: string[];
  mistakes: string[];
  outcome: "miss" | "solved";
  hint?: string;
};

const sets: Record<Step, Pair[]> = {
  0: [
    [7, 4],
    [8, 3],
    [5, 6],
    [9, 2],
  ],
  1: [[8, 5]],
  2: [
    [7, 5],
    [9, 5],
    [8, 3],
    [8, 7],
  ],
};

function prompt(t: Task) {
  const [a, b] = t.pair;
  if (t.step === 0) return a === 7 ? "pair" : "pair" + a;
  if (t.step === 1) return "liftSparks";
  return a === 7 ? "bellSparks" : "bell" + a + b;
}

export function chapterTask(
  step: Step,
  move: Move,
  session: string,
  seed: number,
  lastAlone?: boolean,
  attempts: MathAttempt[] = [],
): Task {
  const misses = attempts.filter(
    (x) => x.step === step && x.outcome === "miss",
  );
  const index = misses.length ? 1 + ((misses.length - 1) % 3) : 0;
  const level =
    step === 0
      ? "M1"
      : step === 1
        ? lastAlone === false
          ? "S1"
          : "S2"
        : index || lastAlone === false
          ? "S2"
          : "S3";
  const t: Task = {
    ...request(step, move, session, seed, [], false),
    pair: [...sets[step][index]],
    makeTen: step === 0,
    digits: "",
    boardLevel: level,
    support: level,
  };
  t.id += "-" + misses.length;
  const hint = misses.at(-1)?.hint;
  t.prompt = hint ?? prompt(t);
  t.queued = hint ? [prompt(t)] : [];
  return t;
}

// Keep older drafts intact. A visible B9c tray stays visible, including
// reversed pre-B10 splits, with the original draft number and paid help.
export function resumeChapter(t: Task) {
  if (t.boardLevel || t.stage === "done") return;
  const [a, b] = t.pair;
  if (
    t.step === 0
      ? !t.makeTen
      : t.step === 1
        ? a !== 8 || b !== 5
        : a !== 7 || b !== 5
  )
    return;
  if (t.reverse) return; // keep the original hand and its matching legacy cues
  t.boardLevel = t.support = t.makeTen ? "M1" : "S1";
  t.digits ??= "";
  if (t.stage === "count") {
    t.locked = true;
    t.prompt = "count";
  } else if (t.prompt === "retryTotal") {
    t.prompt = t.step === 1 ? "tenWheel" : "tenGlove";
  } else if (t.prompt === "gateExtra") t.prompt = "gateExtra2";
  else if (["gateCheck", "few", "qHelp", "guideTen"].includes(t.prompt))
    t.prompt = prompt(t);
}

export function award(
  t: { step: Step; boardLevel?: BoardLevel },
  outside: number,
) {
  return t.boardLevel && t.step === 2 ? 2 : outside;
}

export function mistake(t: Task, answer: number): [string, string] {
  const { base, extra, need, left, total } = shape(t);
  if (t.makeTen) {
    if (answer === need + 1) return ["counted-the-start", "hintEmpty"];
    if (answer === need - 1) return ["stopped-short", "hintFill"];
    if (answer === base) return ["said-the-start", "hintAdd"];
    if (answer === 10) return ["used-the-total", "hintAdd"];
    if (answer === base + 10) return ["added-instead", "hintAdd"];
    return ["other", "hintAdd"];
  }
  const lift = t.step === 1;
  const full = lift && t.moved.length === need;
  if (answer === 10)
    return ["only-ten", lift ? "hintLeftWheel" : "hintLeftGlove"];
  if (answer === left)
    return [
      "only-the-rest",
      full ? "hintFullWheel" : lift ? "hintAddTenWheel" : "hintAddTenGlove",
    ];
  if (answer === 10 + extra)
    return ["double-count", lift ? "hintOnce" : "hintOnceAgain"];
  if (Math.abs(total - answer) === 1)
    return ["one-off", lift ? "hintSlow" : "hintSlowAgain"];
  return [
    "other",
    full ? "hintFullWheel" : lift ? "hintPlanWheel" : "hintPlanGlove",
  ];
}

function addOne(t: Task) {
  let i = 0;
  while (t.moved.includes(i)) i++;
  t.moved.push(i);
}

// One game-clock beat per addition. A demonstration counts the entire
// original gap, even when the child already moved one or more sparks.
export function modelStep(t: Task) {
  if (!t.modeling) return;
  const { need } = shape(t);
  if (t.moved.length < need) addOne(t);
  if (t.moved.length === need) {
    t.modeling = false;
  }
}

export function boardHelp(t: Task) {
  const gaps = shape(t).need - t.moved.length;
  t.autoHelp = false;
  t.queued = [];
  if (t.makeTen) {
    if (t.locked) t.prompt = "helpHowMany";
    else if (gaps && !t.glow) {
      t.glow = true;
      t.prompt = "helpSpots";
    } else if (gaps > 1 && !t.hints.includes("helpOne")) {
      addOne(t);
      t.prompt = "helpOne";
    } else {
      t.moved = [];
      t.locked = t.modeling = true;
      t.prompt = "helpTogether";
    }
  } else if (t.locked) {
    if (t.stage !== "count") t.touched = [];
    t.stage = "count";
    t.prompt = "count";
  } else if (t.support === "S3") {
    t.support = "S2";
    t.prompt = "helpGlove";
  } else if (gaps && !t.hints.length) {
    t.glow = true;
    t.prompt = t.step === 1 ? "helpFillWheel" : "helpFillGlove";
  } else {
    for (let i = 0; i < gaps; i++) addOne(t);
    t.support = "S1";
    t.locked = true;
    t.glow = false;
    t.prompt = t.step === 1 ? "helpCountOn" : "helpCountOnGlove";
  }
  t.hints.push(t.prompt);
  t.moves.push("Help · " + t.prompt);
}

function check(t: Task) {
  if (!t.digits) return;
  const { need, total } = shape(t);
  const answer = Number(t.digits);
  const correct = answer === (t.makeTen ? need : total);
  const [pattern, hint] = correct ? [] : mistake(t, answer);
  t.responses.push({
    kind: t.makeTen ? "makeTen" : "sum",
    answer,
    correct,
    pattern,
    moved: [...t.moved],
    reverse: false,
  });
  t.queued = [];
  t.digits = "";
  if (!correct) {
    t.prompt = hint!;
    t.autoHelp = t.step === 1 && t.responses.length >= 2;
    return;
  }
  t.stage = "done";
  const suffix = t.pair[0] === 7 ? "" : t.pair.join("");
  t.prompt = t.makeTen
    ? "gloveWorking"
    : t.step === 1
      ? "liftPower"
      : (t.move === "spring" ? "bellSpring" : "bellMirror") + suffix;
  if (t.makeTen && t.moved.length < need) t.modeling = true;
}

// Returns true for a new spoken cue, including a repeat of the same words.
export function boardAction(t: Task, action: string): boolean {
  if (t.stage === "done" || t.modeling) return false;
  const [cmd, val] = action.split(":");
  const n = Number(val);
  if (cmd === "tip") {
    boardHelp(t);
    return true;
  }
  const { need, extra, left } = shape(t);
  const valid = Number.isInteger(n) && n >= 0 && n < extra;
  if (t.stage === "count") {
    if (
      cmd !== "spark" ||
      !valid ||
      t.moved.includes(n) ||
      t.touched.includes(n)
    )
      return false;
    t.touched.push(n);
    t.moves.push("Counted spark #" + (n + 1));
    if (t.touched.length !== left) return false;
    t.stage = "sum";
    t.prompt = "total" + left;
    return true;
  }
  if (cmd === "digit") enterDigit(t, n);
  else if (cmd === "erase") eraseDigit(t);
  else if (cmd === "check" && t.digits) {
    check(t);
    return true;
  } else if (!t.locked && t.support !== "S3") {
    if (cmd === "swap" && t.support === "S1") {
      t.swapped = !t.swapped;
      t.moves.push("Switch panels");
    } else if (cmd === "back" && valid && t.moved.includes(n)) {
      t.moved.splice(t.moved.indexOf(n), 1);
      t.moves.push("Returned spark #" + (n + 1));
      t.prompt = prompt(t);
      return true;
    } else if (
      (cmd === "pile" && t.support === "S2") ||
      (cmd === "spark" && t.support !== "S2" && valid && !t.moved.includes(n))
    ) {
      if (t.moved.length === need) {
        t.prompt = t.makeTen
          ? "gateExtra2"
          : t.support === "S2"
            ? t.step === 1 ? "tenWheel" : "tenGlove"
            : "extra";
        return true;
      }
      if (cmd === "pile") addOne(t);
      else t.moved.push(n);
      t.moves.push("Moved spark #" + (t.moved.at(-1)! + 1));
      if (!t.makeTen && t.moved.length === need) {
        t.prompt = t.step === 1 ? "tenWheel" : "tenGlove";
        return true;
      }
    }
  }
  return false;
}

export function attempt(t: Task): MathAttempt {
  const right = t.stage === "done";
  const answers = t.responses.filter(
    (r) => r.kind === "makeTen" || r.kind === "sum",
  );
  return {
    id: t.id,
    step: t.step,
    pair: [...t.pair],
    boardLevel: t.boardLevel ?? (t.makeTen ? "M1" : "S1"),
    alone: right && answers.length === 1 && !t.hints.length,
    answers: answers.map((r) => r.answer),
    help: [...t.hints],
    mistakes: answers.flatMap((r) => (r.pattern ? [r.pattern] : [])),
    outcome: right ? "solved" : "miss",
    hint: right || !answers.length ? undefined : mistake(t, answers.at(-1)!.answer)[1],
  };
}

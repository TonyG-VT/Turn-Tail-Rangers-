// Pure lesson and assessment rules. Views supply movement and submit explicitly.
export const objectives = [
  "Pairs that make ten",
  "Make ten to add",
  "Teens and groups of ten",
  "Whole tens",
  "Tens and ones",
  "Represent a number",
];
export const refs = [
  ["F.3", "F.4"],
  ["P.11", "P.12"],
  ["AA.1", "AA.2"],
  ["AA.3"],
  ["AA.4", "AA.5", "AA.6"],
  ["AA.7", "AA.8"],
];
export type Form =
  | "frame"
  | "missing"
  | "part"
  | "sum"
  | "bond"
  | "story"
  | "build"
  | "read"
  | "rods"
  | "digits"
  | "tens"
  | "exchange"
  | "unpack";
export type Problem = {
  lesson: number;
  ref: string;
  form: Form;
  a: number;
  b: number;
  label: string;
  what: string;
  transfer: boolean;
  example?: boolean;
};
export type RecordRow = Problem & {
  demonstratedSkills?: string[];
  // New Eastbank records can include a closed combat miss or warm-up marker.
  item?: string;
  accepted?: boolean;
  warmup?: boolean;
  id: string;
  session: string;
  at: number;
  initial: boolean;
  independent: boolean;
  strategy: boolean | null;
  errors: string[];
  inputs: number[][];
  hints: number;
  steps: string[];
  duration: number;
  source: string;
};
export type Work = {
  q: Problem;
  counts: number[];
  swap: boolean;
  hints: number;
  errors: string[];
  inputs: number[][];
  steps: string[];
  touched: number[];
  time: number;
  selected: number;
  guided: boolean;
  source: string;
  done: boolean;
};
export const work = (q: Problem, source: string): Work => ({
  q,
  counts: [0, 0, 0],
  swap: false,
  hints: q.example ? 1 : 0,
  errors: [],
  inputs: [],
  steps: [],
  touched: [],
  time: 0,
  selected: 0,
  guided: false,
  source,
  done: false,
});
export function cartQuestion(a: number, what: string) {
  const loose = a % 10;
  const add = loose === 1 ? what.slice(0, -1) : "ones";
  return `Count ten ${what} for each cart${loose ? ", then add the loose " + add : ""}. How many in all?`;
}

export function question(
  lesson: number,
  form: Form,
  a: number,
  b = 0,
  what = "crystals",
  transfer = false,
  example = false,
): Problem {
  const ref =
    refs[lesson][
      lesson === 0
        ? +(form === "missing")
        : lesson === 1
          ? +(form !== "sum")
          : lesson === 2
            ? +["read", "rods"].includes(form)
            : lesson === 4
              ? form === "read" || form === "rods"
                ? 2
                : form === "unpack"
                  ? 1
                  : 0
              : lesson === 5
                ? +(form === "exchange" || form === "build")
                : 0
    ];
  const t = Math.floor(a / 10),
    u = a % 10;
  const label = {
    frame: `The tray holds ten. You have ${a} ${a === 1 ? what.slice(0, -1) : what}. How many more will fill it?`,
    missing: `What number goes with ${a} to make ten?`,
    part: `You have ${a} berries. Give your friend ${b}. How many will you have left?`,
    sum: `You found ${a} ${what}. Your friend found ${b} more. How many do you have altogether?`,
    bond: `Split ${b} so you can make ten with ${a}. How many are there altogether?`,
    story: `Nell baked ${a} rolls this morning and ${b} more after lunch. How many rolls did she bake today? Show how you made ten.`,
    build: `Pack ${a} ${what}. Put ten in each cart and leave any extras on the platform.`,
    read: cartQuestion(a, what),
    rods: `Each long block is worth ten. Each small block is worth one. What number do the blocks show?`,
    digits: `How many tens and how many ones are in ${a}?`,
    tens: `You have ${a} crystals. How many carts can you fill if each cart holds ten?`,
    unpack: `You have ${a} crystals. How many full groups of ten can you make? How many crystals will be left?`,
    exchange: `Can you show ${a} another way? Open one full cart and put its ten crystals with the loose ones.`,
  }[form];
  return { lesson, form, a, b, label, what, transfer, example, ref };
}
const defs: Problem[][] = Array.from({ length: 6 }, () => []);
function add(
  l: number,
  f: Form,
  n: number,
  b = 0,
  w?: string,
  t = false,
  ex = false,
) {
  defs[l].push(question(l, f, n, b, w, t, ex));
}
for (const [i, n] of [7, 9, 8, 6, 4, 5, 3, 8, 2, 7, 1].entries())
  add(
    0,
    i < 6 || i === 8 ? "frame" : "missing",
    n,
    0,
    i % 2 ? "sparks" : "rolls",
    i >= 6 && i !== 8,
    i === 1,
  );
for (const [i, [a, b]] of [
  [9, 3],
  [8, 5],
  [9, 6],
  [7, 5],
  [8, 4],
  [8, 6],
  [8, 7],
  [6, 5],
  [9, 4],
  [7, 6],
  [8, 8],
  [6, 8],
  [9, 8],
  [7, 7],
  [6, 9],
  [5, 9],
].entries())
  add(
    1,
    i < 7 ? "sum" : i % 2 ? "story" : "bond",
    a,
    b,
    i % 2 ? "sparks" : "crystals",
    i >= 7,
    i === 0,
  );
for (const [i, n] of [10, 12, 11, 13, 16, 19, 17, 14, 18, 16, 15].entries())
  add(
    2,
    i === 9 ? "rods" : i % 2 ? "read" : "build",
    n,
    0,
    "crystals",
    i === 9,
    i === 0,
  );
for (const [i, n] of [20, 30, 40, 50, 60, 70, 80, 90, 40, 30].entries())
  add(
    3,
    i === 8 ? "digits" : (["build", "tens", "read", "rods"] as Form[])[i % 4],
    n,
    0,
    "crystals",
    i >= 7,
    i === 0,
  );
for (const [i, n] of [24, 32, 34, 43, 46, 52, 57, 63, 71, 80, 89, 96].entries())
  add(
    4,
    (
      [
        "build",
        "read",
        "build",
        "unpack",
        "build",
        "read",
        "unpack",
        "unpack",
        "build",
        "rods",
        "read",
        "rods",
      ] as Form[]
    )[i],
    n,
    0,
    "crystals",
    i >= 9,
    i === 0,
  );
for (const [i, n] of [35, 42, 53, 67, 29, 61, 48, 94, 50, 34, 76].entries())
  add(
    5,
    i % 3 === 1 ? "exchange" : i % 3 === 2 ? "build" : "digits",
    n,
    0,
    i === 5 ? "stones" : "crystals",
    i === 5 || i >= 8,
    i === 0,
  );
export const lessons = defs;
export const readiness = [
  question(0, "frame", 7, 0, "rolls"),
  question(0, "part", 5, 2),
  question(2, "read", 14),
];
export const isAdd = (q: Problem) => ["sum", "story", "bond"].includes(q.form);
export const two = (q: Problem) =>
  ["digits", "build", "unpack", "exchange"].includes(q.form);
export function answer(q: Problem, swap = false) {
  const { a, b, form: f } = q,
    t = Math.floor(a / 10),
    u = a % 10;
  if (isAdd(q)) return [10 - (swap ? b : a), a + b - 10, a + b];
  if (f === "part") return [a - b];
  if (q.lesson === 0) return [10 - a];
  if (f === "tens") return [t];
  if (f === "exchange") return [t - 1, u + 10];
  if (two(q)) return [t, u];
  return [a];
}
export function explanation(q: Problem, swap = false) {
  const { a, b, form: f } = q,
    [m, r, s] = answer(q, swap),
    t = Math.floor(a / 10),
    u = a % 10;
  if (isAdd(q))
    return `Take ${m} from ${swap ? a : b} and put ${m} with ${swap ? b : a}. Now you have ten and ${r} more. That's ${s} altogether.`;
  if (f === "part")
    return `Start with ${a}. Move ${b} away. There are ${m} left.`;
  if (q.lesson === 0)
    return `There are ${a} spots filled. Count the empty spots. ${m} more will make ten.`;
  if (f === "exchange")
    return `One full cart holds ten. Open one and you have ${m} full ${m === 1 ? "cart" : "carts"} and ${r} loose crystals. You still have ${a}.`;
  if (f === "tens")
    return `You can fill ${t} ${t === 1 ? "cart" : "carts"}. That’s ${a} crystals.`;
  return `${t === 1 ? "One group of ten makes ten." : t + " groups of ten make " + t * 10 + "."} ${u ? "Add " + u + " more and you have " + a + "." : "There are no ones left over."}`;
}
export const hints: Record<string, string> = {
  "Possible double count":
    "The ones you moved are already in the ten. Count just the ones you left outside.",
  "Only ten": "You filled the ten. Now count the ones that are still outside.",
  "Only the leftovers": "Remember to count the full group of ten, too.",
  Split:
    "How many empty spaces are in the first group? Take just that many from the other group.",
  "Count on": "Start at ten. Count on once for each one left over.",
  "Missing part": "Count the empty spots, starting with one.",
  Remaining:
    "Move the berries you gave away to one side. Count the ones you kept.",
  "Reversed places":
    "The digit on the left tells you how many tens you have. The digit on the right tells you how many ones.",
  "Counted groups as ones":
    "Open a cart and look inside. Each full cart holds ten crystals.",
  "Missed loose ones":
    "Count by tens first. Then count the loose ones one at a time.",
  Exchange:
    "Open just one full cart. How many more loose crystals will that give you?",
  "Extra cart":
    "A cart with fewer than ten crystals isn't full. Keep those crystals on the platform.",
  "Extra stone cart":
    "Each cart holds ten stones. Try taking one cart away.",
  Groups:
    "Make one group of ten at a time. Count the full groups, then the ones left over.",
  Rods: "Touch each long block and count by tens. Then count each small block as one.",
  Tens: "Count by tens until you reach the number. How many tens did you count?",
};
export function issue(w: Work) {
  const q = w.q,
    [x, y, s] = w.counts,
    [a, b, total] = answer(q, w.swap),
    t = Math.floor(q.a / 10),
    u = q.a % 10;
  if (isAdd(q)) {
    if (x !== a || y !== b) return "Split";
    if (
      s === 10 + (w.swap ? q.a : q.b) &&
      w.steps.some((z) => z.startsWith("move"))
    )
      return "Possible double count";
    return s === 10 ? "Only ten" : s === b ? "Only the leftovers" : "Count on";
  }
  if (q.form === "part") return "Remaining";
  if (q.lesson === 0) return "Missing part";
  if (q.form === "exchange") return "Exchange";
  if (q.form === "tens") return "Tens";
  if (two(q))
    return x === u && y === t
      ? "Reversed places"
      : x === t && y === 0 && u
        ? "Missed loose ones"
        : x > t
          ? "Extra cart"
          : "Groups";
  return x === u * 10 + t
    ? "Reversed places"
    : q.form === "rods"
      ? "Rods"
      : x === t + u
        ? "Counted groups as ones"
        : x === t * 10
          ? "Missed loose ones"
          : "Groups";
}
export function submitWork(w: Work) {
  if (w.done) return "closed";
  const right = answer(w.q, w.swap);
  w.inputs.push(w.counts.slice(0, right.length));
  if (!right.every((n, i) => w.counts[i] === n)) {
    w.errors.push(issue(w));
    if (isAdd(w.q) && w.counts[0] + w.counts[1] !== (w.swap ? w.q.a : w.q.b)) {
      w.counts[0] = 0;
      w.counts[1] = w.swap ? w.q.a : w.q.b;
    }
    w.hints = Math.max(w.hints, Math.min(3, w.errors.length));
    if (w.q.form !== "part") w.touched = [];
    return "miss";
  }
  w.done = true;
  return "ok";
}
export function result(
  w: Work,
  id: string,
  session: string,
  at: number,
): RecordRow {
  const independent = !w.hints && !w.errors.length && !w.guided;
  return {
    ...w.q,
    id,
    at,
    session,
    independent,
    initial: !w.errors.length,
    strategy: independent,
    errors: w.errors,
    inputs: w.inputs,
    hints: w.hints,
    steps: w.steps,
    duration: w.time,
    source: w.source,
  };
}
export const signature = (q: Pick<Problem, "form" | "a" | "b">) =>
  q.form + "-" + (q.b ? [q.a, q.b].sort().join("+") : q.a);
export function summary(allRows: RecordRow[]) {
  const scored = allRows.filter((r) => r.strategy !== null);
  if (!scored.length)
    return allRows.some((r) => r.example) ? "Introduced" : "Not introduced";
  const rows = scored;
  const east = rows[0].lesson >= 2 && allRows.some((r) => r.item);
  const observation = (r: RecordRow) => (east ? r.ref + "/" + r.a : signature(r));
  const firstIndex = new Map<string, number>();
  allRows.forEach((r, idx) => {
    const key = observation(r);
    if (!firstIndex.has(key)) firstIndex.set(key, idx);
  });
  const unique: RecordRow[] = [];
  for (const r of [...rows].reverse())
    if (!unique.some((a) => observation(a) === observation(r))) unique.push(r);
  const good = (n: number) => unique.slice(0, n).filter((r) => r.strategy);
  const last = good(5),
    m = good(7);
  const proficient =
    last.length >= 4 && new Set(last.map((r) => r.form)).size >= 2;
  const mastered =
    proficient &&
    m.length >= 6 &&
    refs[rows[0].lesson].every((k) => verified(rows, k)) &&
    m.some((r) => r.transfer) &&
    new Set(m.map((r) => r.form)).size >= 2 &&
    m.some((r) => {
      if (east && firstIndex.get(observation(r)) !== allRows.indexOf(r))
        return false;
      return rows.some(
        (p) =>
          p.strategy &&
          p.session !== r.session &&
          r.at - p.at >= 86400000 &&
          observation(p) !== observation(r),
      );
    });
  if (
    rows.length >= 6 &&
    rows.slice(-3).filter((r) => !r.strategy).length >= 2 &&
    rows.slice(0, -2).filter((r) => r.strategy).length >= 4
  )
    return "Review recommended";
  return mastered
    ? "Mastered"
    : proficient
      ? "Proficient"
      : rows.some((r) => r.strategy) || rows.length >= 2
        ? "Practicing"
        : rows[0].example
          ? "Introduced"
          : "Learning";
}
export function tierLevel(rows: RecordRow[]) {
  let level = 1,
    hits = 0,
    miss = 0;
  for (const r of rows) {
    if (r.strategy === null) continue;
    hits = r.strategy ? hits + 1 : 0;
    miss = r.initial ? 0 : miss + 1;
    if (hits === 2) {
      level = Math.min(3, level + 1);
      hits = 0;
    }
    if (miss === 2) {
      level = Math.max(1, level - 1);
      miss = 0;
    }
  }
  return level;
}

// A new representation can count as evidence. For picking, prefer
// a new fact even when the same one was answered in a different form.
export const sumKey = (a: number, b: number) => signature({ form: "sum", a, b });
export const fact = (key: string) =>
  key.replace(/^(bond|story)-/, "sum-").replace(/^missing-/, "frame-");

function variant(q: Problem, tier: number, n: number) {
  const l = q.lesson;
  const a =
    l === 0
      ? 1 + (n % 9)
      : l === 1
        ? 9 - (n % (tier === 1 ? 2 : 5))
        : l === 2
          ? 11 + (n % 9)
          : l === 3
            ? 10 * (1 + (n % 9))
            : 20 + (n % 80);
  const b = l === 1 ? 11 - a + (Math.floor(n / 5) % (a - 1)) : 0;
  return question(l, q.form, a, b, q.what, q.transfer);
}

// Only replace an answered problem when starting fresh work. Drafts and
// in-place retries retain the exact quantities that prompted the help.
export function freshProblem(
  q: Problem,
  rows: RecordRow[],
  answered: readonly string[],
): Problem {
  const facts = new Set(answered.map(fact));
  // Once every fact has appeared, prefer a new form to an exact repeat.
  const recency = (p: Problem) => {
    const key = signature(p);
    return facts.has(fact(key)) ? answered.lastIndexOf(key) + 1 : -1;
  };
  let oldest = recency(q);
  if (oldest === -1 || q.form === "part") return q;
  const tier = tierLevel(rows.filter((r) => r.lesson === q.lesson));
  let chosen = q;
  for (let i = 0; i < 100; i++) {
    const candidate = variant(q, tier, i);
    const age = recency(candidate);
    if (age < oldest) {
      chosen = { ...candidate, example: q.example };
      oldest = age;
      if (age === -1) break;
    }
  }
  return chosen;
}

export function nextTask(l: number, rows: RecordRow[], index: number): Problem {
  const local = rows.filter((r) => r.lesson === l);
  const src = lessons[l],
    q = src[index % src.length];
  if (
    index < src.length &&
    !local.slice(-6).some((x) => signature(x) === signature(q))
  )
    return q;
  const tier = tierLevel(local);
  for (let d = 0; d < 100; d++) {
    const n = local.length * 11 + index * 7 + d;
    const p = variant(q, tier, n);
    if (!local.slice(-5).some((x) => signature(x) === signature(p))) return p;
  }
  return { ...q, example: false };
}

// Every catalog reference needs independent, distinct observations of its own.
// A scaffold that restores a hidden representation cannot earn a badge.
export function verified(rows: RecordRow[], ref: string) {
  return (
    new Set(
      rows
        .filter(
          (x) =>
            (x.demonstratedSkills?.includes(ref) ?? x.ref === ref) &&
            x.strategy &&
            !x.example &&
            !x.warmup,
        )
        .map((x) => (x.b ? [x.a, x.b].sort().join("+") : String(x.a))),
    ).size >= 2
  );
}
export function coverage(rows: RecordRow[], l: number) {
  return refs[l].filter((ref) => verified(rows, ref)).length;
}
export function pathway(rows: RecordRow[], l: number) {
  const here = rows.filter((r) => r.lesson === l);
  const state = summary(here);
  const full = coverage(here, l) === refs[l].length;
  return {
    state,
    full,
    complete:
      full &&
      (state === "Proficient" || state === "Mastered") &&
      here.some((r) => r.strategy && r.transfer),
  };
}
export function reviewTask(l: number, rows: RecordRow[], index: number) {
  const here = rows.filter((r) => r.lesson === l),
    last = here.at(-1);
  const unmet = refs[l].find((code) => !verified(here, code));
  const need = last && last.strategy === false && !last.example ? last.ref : unmet;
  const pool = lessons[l].filter(
    (q) => !q.example && (need ? q.ref === need : q.transfer),
  );
  const candidates = pool.filter(
    (q) => !here.some((r) => signature(r) === signature(q)),
  );
  if (candidates.length) return candidates[0];
  const q = pool[index % pool.length] || lessons[l].at(-1)!;
  const setting = lessons[l].indexOf(q);
  return nextTask(l, rows, lessons[l].length + setting);
}
export function nextIndex(l: number, rows: RecordRow[], index: number) {
  const list = lessons[l],
    here = rows.filter((r) => r.lesson === l);
  if (
    index >= list.length ||
    here.length < 2 ||
    !here.slice(-2).every((r) => r.strategy)
  )
    return index;
  // Compact practice only after the learner demonstrates the exact reference.
  while (
    index < list.length - 1 &&
    verified(here, list[index].ref) &&
    !list[index].transfer
  )
    index++;
  return index;
}
export function coached(w: Work) {
  const q = w.q,
    [a, b, c] = answer(q, w.swap);
  if (isAdd(q))
    return w.counts[0] !== a || w.counts[1] !== b
      ? "Move just enough to fill all ten spots."
      : "Now add the sparks outside the tray to the ten inside.";
  if (q.form === "part")
    return "Tap the berries you want to give away. Count the ones you keep.";
  if (q.lesson === 0) return "Tap an empty spot for each one you need.";
  if (q.form === "exchange")
    return "Open one full cart. Leave the others packed.";
  if (q.form === "rods")
    return "Count ten for each long block. Then count the little blocks.";
  if (two(q))
    return w.counts[0] !== a
      ? "Start by making full groups of ten."
      : "Now put the ones that are left on the platform.";
  return "Count by tens first. Then count the loose crystals.";
}

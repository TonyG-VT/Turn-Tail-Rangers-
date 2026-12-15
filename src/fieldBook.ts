import { make as arithmetic } from "./arithmetic.ts";
import { make as numbers } from "./numberTrails.ts";
import { make as visual } from "./visualMath.ts";
import grade from "./grade1.json" with { type: "json" };
import type { FieldTask, Step } from "./fieldTask";
export const all = grade.references.filter((x) => x.adventure >= 3);
export const ids = [...new Set(all.map((x) => x.lesson))].sort();
export const keys = Object.fromEntries(all.map((x) => [x.code, x]));
export const groups = Object.fromEntries(
  ids.map((i) => [i, all.filter((x) => x.lesson === i).map((x) => x.code)]),
);
export function chaptersFor(n: number) {
  return ids.filter((x) => Number(x.slice(0, 2)) === n + 3);
}
export const make = (code: string, seed: number): FieldTask => {
  const n = keys[code].adventure;
  return (n < 5 ? numbers : n < 12 ? arithmetic : n < 16 ? numbers : visual)(
    code,
    seed,
  );
};
export type Entry = {
  seed: number;
  sig: string;
  at: number;
  session: string;
  ind: boolean;
  first: boolean;
  form: string;
  transfer: boolean;
  ms: number;
  help: number;
  tips: string[];
  attempts: string[];
  where: string;
};
export type Score = {
  seen: number;
  total: number;
  correct: number;
  alone: number;
  rows: Entry[];
  next: number;
  due: number;
  days: number;
  best: boolean;
};
export type Book = Record<string, Score>;
export type Job =
  | "dispatch"
  | "hinge"
  | "battle"
  | "trail"
  | "practice"
  | "review"
  | "prerequisite"
  | "post";
export type Study = {
  job: Job;
  code: string;
  seed: number;
  index: number;
  tiles: string[];
  count: number;
  hint: string;
  showDemo: boolean;
  showExample: boolean;
  complete: boolean;
  misses: number;
  help: number;
  ms: number;
  tips: string[];
  attempts: string[];
  challenge: boolean;
  first: boolean;
};
export function empty(): Score {
  return {
    seen: 0,
    total: 0,
    correct: 0,
    alone: 0,
    rows: [],
    next: 0,
    due: 0,
    days: 0,
    best: false,
  };
}
export function status(sc?: Score, now = Date.now()) {
  if (!sc?.seen) return "Not introduced";
  if (!sc.total) return "Introduced";
  const r = sc.rows,
    last = (n: number) => r.slice(-n).filter((a) => a.ind);
  if (
    (r.length >= 3 && last(3).length <= 1) ||
    (sc.due > 0 && sc.due <= now && sc.alone >= 3)
  )
    return "Review recommended";
  if (last(5).length >= 4) {
    const last7 = last(7);
    if (
      last7.length >= 6 &&
      last7.some((x) => x.transfer) &&
      last7.some((x) =>
        r.some(
          (y) =>
            y.ind &&
            x.session !== y.session &&
            x.at - y.at >= 86400000 &&
            x.sig !== y.sig,
        ),
      )
    )
      return "Mastered";
    return "Proficient";
  }
  return sc.alone || sc.total > 1 ? "Practicing" : "Learning";
}
const earlier: Record<string, string> = {
  A: "A.1",
  B: "A.6",
  C: "B.5",
  D: "A.3",
  E: "A.1",
  F: "E.2",
  G: "E.2",
  H: "E.2",
  I: "A.3",
  J: "I.2",
  K: "I.2",
  L: "I.2",
  M: "J.3",
  N: "D.2",
  O: "I.4",
  P: "F.2",
  Q: "G.1",
  R: "H.1",
  S: "J.1",
  T: "K.1",
  U: "L.1",
  V: "M.3",
  W: "N.1",
  X: "O.3",
  Y: "M.3",
  Z: "Y.1",
  AA: "C.14",
  BB: "D.5",
  CC: "C.3",
  DD: "CC.1",
  EE: "A.1",
  FF: "A.3",
  GG: "A.11",
  HH: "C.5",
  II: "D.1",
  JJ: "C.1",
  KK: "A.1",
  LL: "KK.2",
  MM: "KK.2",
  NN: "KK.2",
  OO: "HH.1",
};
export function prior(code: string) {
  const row = keys[code],
    group = groups[row.lesson],
    i = group.indexOf(code);
  const p = i > 0 ? group[i - 1] : earlier[code.split(".")[0]];
  return p === code ? "" : p;
}
export function digest(t: FieldTask) {
  let h = 5381;
  for (const x of t.steps) {
    // Don't count shuffled distractors or style changes as new problems.
    const text =
      x.ask +
      (x.say || "") +
      (x.hear || "") +
      (x.model || "") +
      (x.labels?.[x.key] ?? x.options[x.key]);
    for (const ch of text.replace(/#[a-f0-9]{6}/gi, "#").replace(/\s/g, ""))
      h = Math.imul(h, 33) ^ ch.charCodeAt(0);
  }
  return (h >>> 0).toString(36);
}
function taskAt(code: string, seed: number, challenge: boolean) {
  const t = make(code, seed);
  if (challenge)
    for (const x of t.steps) {
      const a = x.options[x.key];
      if (
        !x.fill &&
        !x.build &&
        !x.accept &&
        !x.labels &&
        /^\d{1,3}$/.test(a) &&
        x.options.every((v) => /^\d+$/.test(v))
      ) {
        x.options = x.options.map((s) => [...s].join(" "));
        x.build = { tiles: Array.from("0123456789"), size: a.length };
      }
    }
  // A fresh attempt in a new format. Test the claim before choosing the solution.
  if (challenge && t.steps.length === 1) {
    let q = t.steps[0];
    for (let d = 1; d <= 24; d++) {
      const other = make(code, seed + d + 121);
      if (other.steps.length === 1 && digest(other) !== digest(t)) {
        q = other.steps[0];
        break;
      }
    }
    if (q.options.length > 1) {
      const pick =
        (Math.floor(seed / 2) + code.length) % 2 === 0
          ? q.key
          : (q.key + 1) % q.options.length;
      const correct =
        pick === q.key || q.accept?.includes(q.options[pick]) === true;
      const proposal = q.build?.tiles.includes("0")
        ? q.options[pick].replaceAll(" ", "")
        : q.options[pick];
      const plain = q.labels?.[pick] ?? proposal.replace(/<[^>]+>/g, " ");
      const question = q.ask
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;");
      t.steps.unshift({
        ask: "Did Pip get this one right?",
        hear: q.hear,
        model:
          "<b>" +
          question +
          "</b>" +
          (q.model || "") +
          '<div style="border:2px dashed #ba7d33;padding:6px;border-radius:12px;background:#fff0bc;max-width:265px;margin:5px auto">Pip picked<br>' +
          proposal +
          "</div>",
        say: [q.ask, q.say, "Pip picked " + plain + ". Is that right?"]
          .filter(Boolean)
          .join(" "),
        options: ["Yes", "No"],
        key: correct ? 0 : 1,
        coach: q.coach,
        worked:
          (correct ? "Pip was right. " : "Pip made a mistake. ") + q.worked,
      });
    }
  }
  return t;
}
export const taskFor = (s: Study) => taskAt(s.code, s.seed, s.challenge);
export function openTask(
  b: Book,
  code: string,
  job: Job,
  answered: readonly string[] = [],
): Study {
  const sc = (b[code] ??= empty());
  // Prefer unseen tasks across the whole sitting, even when Demo controls
  // opened a fresh preview. If a small pool runs out, reuse the oldest.
  const recent = [...sc.rows.slice(-8).map((r) => r.sig), ...answered];
  let seed = sc.next;
  let oldest = recent.length;
  for (let i = 0; i < 120 && oldest >= 0; i++) {
    const sig = digest(make(code, sc.next + i));
    const age = recent.lastIndexOf(sig);
    if (age < oldest) {
      seed = sc.next + i;
      oldest = age;
    }
  }
  sc.next = seed + 1;
  sc.seen++;
  const challenge = sc.rows.slice(-2).filter((x) => x.ind).length === 2;
  const first = taskAt(code, seed, challenge).steps[0];
  return {
    code,
    seed,
    job,
    challenge,
    index: 0,
    tiles: [],
    count: first.fill?.start ?? 0,
    hint: "",
    complete: false,
    showExample: false,
    showDemo: false,
    misses: 0,
    help: 0,
    ms: 0,
    tips: [],
    attempts: [],
    first: true,
  };
}
export function explain(s: Study, x: Step) {
  s.tips.push("Worked solution · " + x.worked);
  s.showDemo = true;
  s.help++;
  s.hint = x.worked;
  s.showExample = false;
  if (x.fill) s.count = Number(x.options[x.key]);
  if (x.build) s.tiles = x.options[x.key].split(" ");
}
export function check(s: Study, x: Step, choice = -1) {
  if (s.complete) return false;
  const a = x.options[x.key],
    constructed = x.build || x.fill;
  const response = x.build
    ? s.tiles.join(" ")
    : x.fill
      ? String(s.count)
      : x.options[choice];
  const ok =
    !!response &&
    (constructed
      ? response === a || !!x.accept?.includes(response)
      : choice === x.key);
  const label = constructed
    ? response
    : x.labels?.[choice] ||
      response?.replace(/<[^>]+>/g, " ").trim() ||
      "Picture " + (choice + 1);
  s.attempts.push(
    s.index + 1 + ". " + String(label).slice(0, 80) + (ok ? " ✓" : " ×"),
  );
  if (ok) {
    s.complete = true;
    return true;
  }
  s.first = false;
  s.showExample = false;
  s.misses++;
  s.hint =
    x.slips?.[constructed ? x.options.indexOf(response) : choice] || x.coach;
  s.tips.push("After a miss · " + s.hint);
  if (s.misses >= 2) explain(s, x);
  else if (x.build) s.tiles = [];
  return false;
}
export function nextStep(s: Study, t: FieldTask) {
  if (!s.complete || s.index === t.steps.length - 1) return false;
  s.index++;
  s.showDemo = false;
  s.showExample = false;
  s.tiles = [];
  s.misses = 0;
  s.complete = false;
  s.hint = "";
  s.count = t.steps[s.index].fill?.start ?? 0;
  return true;
}
export function logTask(b: Book, s: Study, session: string, at: number) {
  const sc = b[s.code],
    t = taskFor(s);
  if (
    !s.complete ||
    s.index !== t.steps.length - 1 ||
    sc.rows.some((x) => x.seed === s.seed)
  )
    return;
  const orig = make(s.code, s.seed),
    sig = digest(orig),
    ind = s.first && !s.help;
  const form =
    t.form +
    (t.steps.length > orig.steps.length
      ? " · check a claim"
      : orig.steps.some((x, i) => !x.build && t.steps[i].build)
        ? " · write"
        : "");
  const transfer =
    ind &&
    sc.rows.some(
      (x) =>
        x.ind &&
        x.sig !== sig &&
        (x.form !== form ||
          (t.steps.length > 1 && s.challenge && x.where !== s.job)),
    );
  const e: Entry = {
    seed: s.seed,
    at,
    session,
    ind,
    first: s.first,
    ms: Math.round(s.ms),
    tips: s.tips,
    sig,
    form,
    transfer,
    where: s.job,
    help: s.help,
    attempts: s.attempts,
  };
  sc.rows = sc.rows
    .filter((x) => x.sig !== sig)
    .slice(-17)
    .concat(e);
  sc.total++;
  sc.correct += +s.first;
  sc.alone += +ind;
  if (!ind) {
    sc.days = 0;
    sc.due = at;
  } else {
    if (
      sc.due &&
      sc.due <= at &&
      sc.rows.some(
        (x) =>
          x !== e && x.ind && x.session !== session && at - x.at >= 86400000,
      )
    )
      sc.days = Math.min(3, sc.days + 1);
    sc.due = at + [1, 7, 21, 42][sc.days] * 86400000;
  }
  if (status(sc, at) === "Mastered") sc.best = true;
  return e;
}
export function due(b: Book, now = Date.now()) {
  return Object.keys(b)
    .filter((k) => keys[k] && b[k].due && b[k].due <= now)
    .sort((a, c) => b[a].due - b[c].due);
}
export function route(b: Book, l: string) {
  const refs = groups[l],
    n = refs.length,
    quota = Math.max(10, n * 3),
    done = refs.reduce((sum, k) => sum + (b[k]?.total || 0), 0);
  const progress = refs.map((code) => {
    const sc = b[code],
      hits = sc?.rows.filter((x) => x.ind).length || 0;
    return {
      code,
      hits,
      seen: sc?.total || 0,
      recent: sc?.rows.at(-1)?.at || 0,
    };
  });
  // Focus first on each distinct reference, then weakest evidence. Guided work always advances.
  const shortest =
    progress.every((x) => x.hits >= 2) &&
    progress.reduce((sum, k) => sum + k.hits, 0) >= Math.max(5, 2 * n);
  const finished =
    shortest || (done >= quota && progress.every((x) => x.seen >= 2));
  const next = progress.sort(
    (a, c) =>
      Math.min(2, a.seen) - Math.min(2, c.seen) ||
      Math.min(a.hits, 3) - Math.min(c.hits, 3) ||
      a.recent - c.recent,
  )[0];
  return { done, finished, quota, code: next.code };
}
export function projectName(l: string) {
  return keys[groups[l][0]].category;
}
export const solution = (q: Step) => q.labels?.[q.key] ?? q.options[q.key];

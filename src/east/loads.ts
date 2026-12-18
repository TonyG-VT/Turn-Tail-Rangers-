import { answer, lessons, nextIndex, pathway, type Problem, type RecordRow } from "../academy.ts";
import type { EastLanes, LoadResult, LoadStart } from "./contract";

// Per LEAD-NOTES.md Finding 17, stop 16 (Express siding) checks the staged load
// (C06, AA.6 read 52) and stop 18 (Rescue Landing lift) loads crystals (C04, AA.5 split 43).
export const firstLoads: Record<number, string> = {
  3: "A03",
  5: "A04",
  7: "B01",
  15: "C03",
  16: "C06",
  18: "C04",
  20: "D04",
  22: "D08",
};

// Every spoken line is referenced solely by its cue ID from checks/spoken.json.
// The numbered slots match src/academy.ts lessons[2..5] (44 Eastbank items).
const prompts: Record<string, string[]> = {
  A01: ["row98.1"],
  A03: ["row35.4"],
  A04: ["row37.2"],
  A05: ["row102.1"],
  A07: ["row104.1"],
  A09: ["row106.1"],
  A11: ["row108.1"],
  B01: ["row38.3"],
  B02: ["row110.1"],
  B05: ["row113.1"],
  B06: ["row114.1"],
  B09: ["row117.1"],
  B10: ["row110.1"],
  C01: ["row119.1"],
  C03: ["row42.2"],
  C04: ["row43.2", "row43.3"],
  C05: ["row123.1"],
  C07: ["row125.1", "row125.2"],
  C08: ["row126.1", "row126.2"],
  C09: ["row127.1"],
  D01: ["row131.1"],
  D03: ["row133.1"],
  D04: ["row46.3"],
  D06: ["row136.1"],
  D07: ["row137.1"],
  D09: ["row139.1"],
  D10: ["row140.1"],
};

const common: Partial<Record<Problem["form"], string[]>> = {
  read: ["row45.3"],
  rods: ["row91.1", "row91.2"],
  exchange: ["row47.5"],
};

const forms = {
  build: "pack",
  unpack: "split",
  exchange: "open",
  digits: "digits",
  tens: "tens",
  read: "read",
  rods: "rods",
} as const;

export type LoadForm = (typeof forms)[keyof typeof forms];

export type LoadItem = {
  item: string;
  form: LoadForm;
  total: number;
  q: Problem;
  answer: number[];
  prompts: string[];
  tens: number;
  ones: number;
  warmup: boolean;
  flexibleSplit: boolean;
};

function entry(q: Problem, item: string): LoadItem {
  const form = forms[q.form as keyof typeof forms];
  const total = q.a;
  const key = answer(q);
  const lines = prompts[item] ?? common[q.form];
  if (!lines || !form) throw new Error("No load prompt for " + item);
  return {
    item,
    form,
    total,
    q,
    answer: key,
    prompts: lines,
    tens: form === "open" ? key[0] : Math.floor(total / 10),
    ones: form === "open" ? key[1] : total % 10,
    warmup: item === "A01",
    // Per LEAD-NOTES.md Finding 6, AA.8 packing items (D03, D06, D09) accept any
    // non-negative (T, U) satisfying 10*T + U = total.
    flexibleSplit: q.ref === "AA.8" && form === "pack",
  };
}

export const loadItems: readonly LoadItem[] = lessons
  .slice(2, 6)
  .flatMap((list, i) =>
    list.map((q, index) => entry(q, "ABCD"[i] + String(index + 1).padStart(2, "0"))),
  );

const items = new Map(loadItems.map((p) => [p.item, p]));

export function loadItem(id: string): LoadItem {
  const p = items.get(id);
  if (!p) throw new RangeError("Unknown Eastbank item " + id);
  return p;
}

export function isCorrectLoad(p: LoadItem, values: readonly number[]): boolean {
  if (values.length !== p.answer.length) return false;
  if (!values.every((n) => Number.isInteger(n) && n >= 0)) return false;
  if (p.flexibleSplit) return values[0] * 10 + values[1] === p.total;
  return p.answer.every((n, i) => n === values[i]);
}

export type Picture = "full" | "reduced" | "plain";

export type Submission = {
  values: number[];
  moves: string[];
  help: string[];
  error: string | null;
  at: number;
};

export type Draft = {
  fields: (number | null)[];
  selected: number;
  moves: string[];
  touched: number[];
  bundles: number[][];
  opened: number | null;
  movedOpen: boolean;
  picture: Picture;
  cue: string[];
  exampleStep: number;
  attempts: Submission[];
  dirty: boolean;
  session: string;
  at: number;
  fresh: boolean;
};

export type LoadEvidence = RecordRow & {
  item: string;
  effectId: string;
  attempt: number;
  stop: number;
  accepted: boolean;
  warmup: boolean;
  first: number[];
  correction: number[] | null;
  help: string[];
  attempts: Submission[];
  method: "grouped" | null;
};

export type LoadJob = LoadStart & {
  draft: Draft;
  help: string[];
  submission?: Submission;
  evidence?: LoadEvidence;
  outcome: LoadResult["outcome"];
};

export type LoadContext = {
  session?: string;
  at?: number;
  book?: RecordRow[];
  resume?: LoadResult;
};

const combatSets = [
  ["C03", "C05", "C09"],
  ["D08", "D11", "D02", "D05"],
];

export function nextCombatLoad(first: string, recent: readonly string[]) {
  const pool = combatSets.find((set) => set.includes(first));
  if (!pool) throw new RangeError("No combat load for " + first);
  return [...pool].sort((a, b) => recent.lastIndexOf(a) - recent.lastIndexOf(b))[0];
}

export function practiceLoad(lesson: number, rows: RecordRow[], index = 0) {
  const list = loadItems.filter((p) => p.q.lesson === lesson);
  const served = new Set(rows.filter((r) => r.accepted).map((r) => r.item));
  const shorten = list.length > 0 && pathway(rows, lesson).complete;
  while (index < list.length) {
    if (shorten) index = nextIndex(lesson, rows, index);
    if (!served.has(list[index].item)) return { item: list[index].item, index };
    index++;
  }
  return null;
}

export function reviewLoad(item: string, rows: RecordRow[]) {
  const { q } = loadItem(item);
  const history = rows.filter((r) => r.ref === q.ref).map((r) => r.a);
  const pool = loadItems.filter(
    (p) =>
      p.q.lesson === q.lesson &&
      !p.q.example &&
      !p.warmup &&
      p.q.ref === q.ref &&
      p.q.form === q.form &&
      p.total !== q.a,
  );
  return pool.sort((a, b) => history.lastIndexOf(a.total) - history.lastIndexOf(b.total))[0]?.item ?? item;
}

export function openLoad(start: LoadStart, context: LoadContext = {}): LoadJob {
  if (!start.parked || !Number.isInteger(start.attempt) || start.attempt < 1) {
    throw new RangeError("A parked cart and a positive attempt are required");
  }
  const old = context.resume;
  if (
    old?.parked &&
    old.stop === start.stop &&
    old.item === start.item &&
    old.attempt === start.attempt &&
    old.source === start.source
  ) {
    return structuredClone(old) as LoadJob;
  }

  const p = loadItem(start.item);
  const { q, prompts: lines, answer: key, form, warmup } = p;
  const seen = (context.book ?? []).filter((r) => r.ref === q.ref && !r.warmup);
  const independentCount = seen.filter((r) => r.strategy === true && !r.example).length;
  const lastScored = [...seen].reverse().find((r) => r.strategy !== null && !r.example);
  const stepBack = lastScored?.strategy === false;
  // Keep models for AA.2, AA.5, AA.6 (read/rods/split) and AA.8 open; AA.7/digits starts plain.
  const keepModel = form === "read" || form === "rods" || form === "split" || form === "open";
  const picture: Picture =
    form === "digits"
      ? "plain"
      : q.example || warmup || stepBack || independentCount === 0
        ? "full"
        : independentCount === 1 || keepModel
          ? "reduced"
          : "plain";

  const promptCues =
    form === "open" && picture !== "full" ? ["row47.5s", "row47.5b"] : [...lines];

  return {
    ...start,
    pair: [start.pair[0], start.pair[1]],
    outcome: "editing",
    help: [],
    draft: {
      fields: key.map(() => null),
      selected: 0,
      picture,
      moves: [],
      touched: [],
      bundles: [],
      opened: null,
      movedOpen: false,
      cue: promptCues,
      exampleStep: 0,
      attempts: [],
      dirty: false,
      session: context.session ?? "",
      at: context.at ?? 0,
      fresh: !warmup && !q.example && !seen.some((r) => r.a === q.a),
    },
  };
}

export const readyToCheck = (job: LoadJob) =>
  job.parked &&
  job.outcome === "editing" &&
  !job.draft.exampleStep &&
  job.draft.dirty &&
  job.draft.fields.every((x) => x !== null);

export function loadEquality(job: LoadJob): string | null {
  if (job.outcome !== "accepted") return null;
  const p = loadItem(job.item);
  const values = job.submission?.values ?? p.answer;
  if (p.form === "read" || p.form === "rods") {
    return `${p.tens * 10} + ${p.ones} = ${p.total}`;
  }
  if (p.form === "tens") {
    return `${p.total} = ${p.tens * 10} + 0`;
  }
  return `${p.total} = ${values[0] * 10} + ${values[1]}`;
}

function promptFor(p: LoadItem, picture: Picture): string[] {
  return p.form === "open" && picture !== "full" ? ["row47.5s", "row47.5b"] : [...p.prompts];
}

function guidance(job: LoadJob, error?: string): string {
  const { form, q } = loadItem(job.item);
  if (form === "rods") return "row73.6";
  if (error === "singles") return "row73.1";
  if (error === "loose") return "row73.2";
  if (error === "reversed" || (!error && form === "digits")) return "row73.3";
  if (error === "exchange") return "row73.4";
  // LEAD-NOTES #15: unchanged on open-cart board re-states task if unopened, else points to opened cart.
  if (error === "unchanged" && form === "open") {
    return job.draft.opened === null ? "row47.5" : "row73.4";
  }
  // LEAD-NOTES #14: wrong number on pack or split board gives the ten-per-cart hint.
  if (error === "other" && (form === "pack" || form === "split")) {
    return q.what === "stones" ? "row93.1" : "row35.3";
  }
  if (error) return "row73.5";
  if (form === "open") return job.draft.opened !== null ? "row73.4" : "row35.3";
  if (q.what === "stones") return "row93.1";
  return form === "pack" || form === "split" ? "row35.3" : "row73.1";
}

function reveal(job: LoadJob, id: string) {
  job.help.push(id);
  job.draft.cue = [id];
  job.draft.picture = "full";
}

export function editLoad(input: LoadResult, edit: unknown): LoadJob {
  const job = input as LoadJob;
  if (!job.parked || job.outcome !== "editing" || typeof edit !== "string") return job;
  const p = loadItem(job.item);
  const next = structuredClone(job);
  const d = next.draft;
  const [command, arg, extra] = edit.split(":");
  const n = Number(arg);
  if (extra !== undefined || (arg !== undefined && !/^\d+$/.test(arg))) return job;
  if (d.exampleStep && !["back", "next", "listen"].includes(command)) return job;
  const i = d.selected;
  const size = Math.floor(p.total / 10);

  switch (command) {
    case "field":
      if (!(n in d.fields)) return job;
      d.selected = n;
      break;
    case "digit":
      if (!(n >= 0 && n <= 9)) return job;
      d.fields[i] = (d.fields[i] ?? 0) * 10 + n;
      if (d.fields[i]! > 999) return job;
      d.dirty = true;
      break;
    case "erase":
      if (d.fields[i] === null) return job;
      d.fields[i] = d.fields[i]! < 10 ? null : Math.floor(d.fields[i]! / 10);
      d.dirty = true;
      break;
    case "add": {
      if ((p.form !== "pack" && p.form !== "tens") || !(n in d.fields)) return job;
      const cap = n === 0 ? 15 : 99;
      const cur = d.fields[n] ?? 0;
      if (cur >= cap) return job;
      d.fields[n] = cur + 1;
      d.selected = n;
      d.dirty = true;
      break;
    }
    case "sub": {
      if ((p.form !== "pack" && p.form !== "tens") || !(n in d.fields)) return job;
      const cur = d.fields[n];
      if (cur === null || cur <= 0) return job;
      d.fields[n] = cur - 1;
      d.selected = n;
      d.dirty = true;
      break;
    }
    case "reset":
      d.fields.fill(null);
      d.touched = [];
      d.bundles = [];
      d.opened = null;
      d.movedOpen = false;
      d.selected = 0;
      d.dirty = false;
      d.cue = promptFor(p, d.picture);
      break;
    case "touch": {
      const limit =
        p.form === "split"
          ? p.total
          : ["rods", "read", "open"].includes(p.form)
            ? size + (p.total % 10)
            : 0;
      if (!(n >= 0 && n < limit) || d.bundles.flat().includes(n)) return job;
      if (d.touched.includes(n)) d.touched = d.touched.filter((id) => id !== n);
      else d.touched.push(n);
      break;
    }
    case "pack":
      if (p.form !== "split" || d.touched.length < 10) return job;
      d.bundles.push(d.touched.splice(0, 10));
      break;
    case "unpack":
      if (p.form !== "split" || !d.bundles.length) return job;
      d.bundles.pop();
      break;
    case "open":
      if (!["read", "open", "rods"].includes(p.form) || !(n >= 0 && n < size)) return job;
      d.opened = d.opened === n ? null : n;
      d.movedOpen = false;
      if (p.form !== "open" && d.opened !== null) reveal(next, guidance(next));
      break;
    case "pour":
      if (p.form !== "open" || d.opened === null) return job;
      d.movedOpen = !d.movedOpen;
      break;
    case "listen":
      if (d.exampleStep) d.cue = ["row74." + d.exampleStep];
      else d.cue = promptFor(p, d.picture);
      break;
    case "help":
      reveal(next, guidance(next));
      break;
    case "together":
      if (p.form === "open") d.opened ??= 0;
      else if ((p.form === "read" || p.form === "rods") && size > 0) d.opened ??= 0;
      else if (p.form === "split" && !d.bundles.length && p.total >= 10) {
        const group = Array.from({ length: 10 }, (_, idx) => idx);
        d.bundles.push(group);
        d.touched = d.touched.filter((id) => !group.includes(id));
      }
      reveal(next, guidance(next));
      break;
    case "show":
      if (job.source === "combat" || p.q.what === "stones") return job;
      d.exampleStep = 1;
      reveal(next, "row74.1");
      break;
    case "next":
      if (!d.exampleStep || d.exampleStep >= 3) return job;
      reveal(next, "row74." + ++d.exampleStep);
      break;
    case "back":
      if (!d.exampleStep) return job;
      d.exampleStep = 0;
      d.cue = promptFor(p, d.picture);
      break;
    default:
      return job;
  }
  d.moves.push(edit);
  return next;
}

// A number on its own does not say how the child counted. Only emit specific
// counting mistakes when the child's touches or actions support them.
function mistake(job: LoadJob, [x, y]: number[]): string {
  const { total, form, tens, ones } = loadItem(job.item);
  const touched = job.draft.touched;
  if (form === "read") {
    if (ones) {
      const all = touched.length === tens + ones;
      const cartsOnly = touched.length === tens && touched.every((idx) => idx < tens);
      if (all && x === tens + ones) return "singles";
      if (cartsOnly && x === total - ones) return "loose";
      if (x === ones * 10 + tens && ones !== tens) return "reversed";
    } else {
      const cartsOnly = touched.length === tens && touched.every((idx) => idx < tens);
      if (cartsOnly && x === tens) return "singles";
    }
    return "other";
  }
  if (form === "rods") {
    const all = touched.length === tens + ones;
    if (all && x === tens + ones) return "singles";
    return "other";
  }
  if (form === "open") {
    const startT = Math.floor(total / 10);
    const startU = total % 10;
    const sum = x * 10 + y;
    if (sum === total - 10 || sum === total + 10) return "exchange";
    if (x === startT && y === startU) return "unchanged";
    if (job.draft.opened !== null && sum !== total) return "exchange";
    return "other";
  }
  if (y === tens && x === ones && tens !== ones) return "reversed";
  return "other";
}

export function checkLoad(input: LoadResult, at?: number): LoadJob {
  const job = input as LoadJob;
  if (!readyToCheck(job)) return job;
  const next = structuredClone(job);
  const d = next.draft;
  const p = loadItem(job.item);
  const values = d.fields as number[];
  const right = isCorrectLoad(p, values);
  const error = right ? null : mistake(job, values);
  const submission: Submission = {
    values: [...values],
    moves: [...d.moves],
    help: [...job.help],
    error,
    at: at ?? d.at,
  };
  next.submission = submission;
  d.attempts.push(submission);
  d.dirty = false;
  next.outcome = right ? "accepted" : job.source === "combat" ? "missed" : "editing";
  if (error && next.outcome === "editing") reveal(next, guidance(next, error));
  if (next.outcome !== "editing") d.cue = [];

  const initial = d.attempts.length === 1;
  const unassisted = right && initial && !next.help.length;
  const independent = unassisted && d.fresh && !p.q.example && !p.warmup;
  // Warm-ups, worked examples, and cleanly solved repeat quantities do not earn
  // a second distinct credit and must not overwrite earlier independent evidence.
  const strategy: boolean | null =
    p.warmup || p.q.example ? null : unassisted && !d.fresh ? null : independent;
  const id = [d.session, job.stop, job.source, job.item, job.attempt].join("/");
  next.evidence = {
    ...p.q,
    label: p.prompts[0],
    item: p.item,
    source: job.source,
    attempt: job.attempt,
    stop: job.stop,
    id,
    effectId: "east/load/" + p.item,
    session: d.session,
    at: submission.at,
    duration: Math.max(0, submission.at - d.at),
    initial: initial && right,
    independent,
    strategy,
    warmup: p.warmup,
    method: d.bundles.length || d.movedOpen ? "grouped" : null,
    steps: [...d.moves],
    hints: next.help.length,
    help: [...next.help],
    errors: d.attempts.flatMap((a) => (a.error ? [a.error] : [])),
    inputs: d.attempts.map((a) => [...a.values]),
    attempts: structuredClone(d.attempts),
    first: [...d.attempts[0].values],
    correction: right && !initial ? [...values] : null,
    accepted: right,
  };
  return next;
}

export const loads = {
  openLoad,
  editLoad,
  checkLoad,
} satisfies Pick<EastLanes, "openLoad" | "editLoad" | "checkLoad">;

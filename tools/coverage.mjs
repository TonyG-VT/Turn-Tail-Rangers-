import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import assert from "node:assert/strict";
import {
  lessons,
  refs,
  answer,
  explanation,
  objectives,
} from "../src/academy.ts";
import { valley } from "../src/valley.ts";
import { make, groups, ids, prior, route, solution } from "../src/fieldBook.ts";
const load = (n) => JSON.parse(readFileSync("src/" + n + ".json"));
const { titles, references: items } = load("grade1"),
  vt = load("catalog")[1].vt;
const folder = process.argv[2] || "release";
mkdirSync(folder, { recursive: true });
const csv = (name, rows) => {
  const line = (row) =>
    row
      .map(
        (x) =>
          '"' +
          String(x ?? "")
            .replace(/^(?=\s*[=+@-])/, "\u0027")
            .replaceAll('"', '""') +
          '"',
      )
      .join(",");
  writeFileSync(
    folder + "/" + name + ".csv",
    "\ufeff" + rows.map(line).join("\r\n") + "\r\n",
  );
};
const purpose = [
  "Guide the rescue lift by grouping sparks and filling a tray",
  "Load carts with groups of ten and individual crystals",
  "Trace a flock on a number trail and hundred chart",
  "Plot trails with repeated jumps and compare collections",
  "Combine honey pots in frames and part-whole diagrams",
  "Track which bundles leave a field and which remain",
  "Match paired harvests in a frame and explain related sums",
  "Rearrange trays and use known facts for larger sums",
  "Separate or compare groups on a reversible river route",
  "Model ferry stories with counters and number sentences",
  "Balance two sides of a gate and find what is missing",
  "Compare quantities and shift bundles along a track",
  "Exchange rods and ones in the engine room",
  "Line up equal units to measure a path without gaps",
  "Read clocks and put events in order",
  "Identify coins and make choices at market stalls",
  "Sort creature observations into tables and graphs",
  "Use attributes to sort and combine flat shapes",
  "Examine solid shapes and build with them",
  "Split a shared banner into equal parts",
];
const str = (xs) => [...new Set(xs)].join(" | ");
const list = [
  [
    "Grade",
    "Reference",
    "Permanent ID",
    "Game key",
    "Reference title",
    "Category",
    "Adventure",
    "Adventure title",
    "Lesson",
    "Instructional status",
    "Reference standards",
    "Exact VT skill IDs",
    "VT names",
    "Source prerequisites on matched VT skills",
    "Related VT skills",
    "Subsequent VT skills",
    "Mapping check",
    "Gameplay context",
    "Opening authored count or generator",
    "Rule for independent evidence",
  ],
];
for (const r of items) {
  const n = r.vtIds.map((i) => vt.find((x) => x.id === i));
  const q = lessons.flat().filter((x) => x.ref === r.code);
  list.push([
    1,
    r.code,
    r.id.slice(4),
    r.id,
    r.name,
    r.category,
    r.adventure,
    titles[r.adventure - 1],
    r.lesson,
    r.stage,
    r.standards.join(" | "),
    str(r.vtIds),
    str(n.map((s) => s.name)),
    ...["prior", "together", "next"].map((k) => str(n.flatMap((s) => s[k]))),
    r.needsReview
      ? r.standards.length
        ? "Check broader standard against VT skills"
        : "No direct standard in reference snapshot"
      : "Matched standard. Verify scope before integration.",
    purpose[r.adventure - 1],
    q.length || make(r.code, 0).concept,
    q.length
      ? "Two different independent examples of this reference. Lesson mastery also requires a delayed check."
      : "Four of five for proficiency. Six of seven, transfer and a delayed independent check for mastery.",
  ]);
}
assert.equal(list.length, 358);
csv("Grade-1-coverage", list);
const lessonRows = [
  [
    "Lesson",
    "Objective",
    "Order",
    "Reference",
    "Representation",
    "Prompt",
    "Answer components in order",
    "Teacher check",
    "Alternative split",
    "Scaffolding",
    "Changes representation or context",
  ],
];
for (const [i, seq] of lessons.entries()) {
  for (const [j, q] of seq.entries()) {
    lessonRows.push([
      items.find((r) => r.code === q.ref).lesson,
      objectives[i],
      j + 1,
      q.ref,
      q.form,
      q.label,
      answer(q).join(" | "),
      explanation(q),
      q.b ? answer(q, true).join(" | ") : "",
      q.example ? "Coached" : "Support on request",
      q.transfer ? "Yes" : "",
    ]);
  }
}
assert.equal(lessonRows.length, 72);
csv("Opening-lesson-review", lessonRows);
console.log(
  "Validated catalog and lesson exports",
  list.length - 1,
  lessonRows.length - 1,
);

const units = [
  [
    "Lesson",
    "Adventure",
    "Location",
    "Job",
    "Reference codes",
    "Skill titles",
    "Standards",
    "Suggested game warm-ups",
    "Full route tasks",
    "How practice can shorten",
    "Goal",
    "Guardian",
    "Activity",
  ],
];
for (const id of [...new Set(items.map((x) => x.lesson))].sort()) {
  const rows = items.filter((x) => x.lesson === id);
  const { adventure: n } = rows[0],
    z = valley[n - 3];
  const i = refs.findIndex((list) => list.includes(rows[0].code));
  const codes = rows.map((x) => x.code);
  if (z) assert.deepEqual(codes, groups[id]);
  const count = z ? route({}, id).quota : lessons[i].length;
  units.push([
    id,
    titles[n - 1],
    z?.area || ["Millbrook", "Eastbank"][n - 1],
    z ? z.tasks[id.charCodeAt(2) - 65] : objectives[i],
    str(codes),
    str(rows.map((x) => x.name)),
    str(rows.flatMap((x) => x.standards)),
    z
      ? str(codes.map(prior).filter(Boolean))
      : i === 0
        ? "Readiness checks"
        : objectives[i - 1],
    count,
    z
      ? "At least two independent tasks per reference and five altogether"
      : "Proficiency, a transfer and two independent quantities per reference",
    z?.hinge || purpose[n - 1],
    z?.enemy || ["Brack", "Foreman"][n - 1],
    z?.mission || purpose[n - 1],
  ]);
}
assert.equal(units.length, 119);
assert.equal(
  units.slice(1).reduce((s, x) => s + x[8], 0),
  1307,
);
csv("Grade-1-lesson-map", units);
const samples = [
  [
    "Lesson",
    "Reference",
    "Game key",
    "Representation",
    "Step",
    "Prompt",
    "Model or audio description",
    "Target",
    "First hint",
    "Explanation",
    "Example for practice",
    "Generator seed",
  ],
];
const plain = (s) =>
  String(s || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
for (const id of ids)
  for (const code of groups[id]) {
    const t = make(code, 0);
    const x = items.find((r) => r.code === code);
    t.steps.forEach((q, i) =>
      samples.push([
        id,
        code,
        x.id,
        t.form,
        i + 1,
        q.ask,
        q.hear ||
          q.say ||
          plain(q.model) ||
          (q.model ? "See in-game diagram" : ""),
        plain(solution(q)) || "Image " + (q.key + 1) + " in source",
        q.coach,
        q.worked,
        t.example,
        0,
      ]),
    );
  }
assert.equal(new Set(samples.slice(1).map((row) => row[1])).size, 345);
csv("Grade-1-examples", samples);
console.log(
  units.length - 1,
  "lessons,",
  samples.length - 1,
  "sample steps,",
  items.filter((x) => x.needsReview).length,
  "mappings for review",
);

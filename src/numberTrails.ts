import type { FieldTask, Maker, Step } from "./fieldTask";

// All diagrams and answers are views of the same quantities. Keep the order of
// the answer key stable here; the game mixes the options for the player.
type Value = string | number;
const row = (n: number, draw: (i: number) => string) =>
  Array.from({ length: n }, (_, i) => draw(i)).join("");
const tens = (n: number) => Math.floor(n / 10);
const plural = (n: number, unit: string) => `${n} ${unit}${n === 1 ? "" : "s"}`;
const units = [
  "zero",
  "one",
  "two",
  "three",
  "four",
  "five",
  "six",
  "seven",
  "eight",
  "nine",
  "ten",
  "eleven",
  "twelve",
  "thirteen",
  "fourteen",
  "fifteen",
  "sixteen",
  "seventeen",
  "eighteen",
  "nineteen",
];
function sayNumber(n: number): string {
  if (n < 20) return units[n];
  if (n >= 100)
    return "one hundred" + (n > 100 ? " " + sayNumber(n - 100) : "");
  return (
    [
      "",
      "",
      "twenty",
      "thirty",
      "forty",
      "fifty",
      "sixty",
      "seventy",
      "eighty",
      "ninety",
    ][tens(n)] + (n % 10 ? "-" + units[n % 10] : "")
  );
}
const digitTiles = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"];
export function turn(code: string, seed: number) {
  let z = seed >>> 0;
  for (const s of code) z = Math.imul(z ^ s.charCodeAt(0), 0x01000193) >>> 0;
  return (lo: number, hi: number) => {
    z = (z + 0x9e3779b9) >>> 0;
    let h = Math.imul(z ^ (z >>> 16), 0x21f0aaad);
    h = Math.imul(h ^ (h >>> 15), 0x735a2d97);
    return lo + (((h ^ (h >>> 15)) >>> 0) % (hi + 1 - lo));
  };
}
const unique = (values: Value[]) => [...new Set(values.map(String))];
function step(
  ask: string,
  options: Value[],
  coach: string,
  worked: string,
  more: Partial<Step> = {},
): Step {
  const choices = unique(options);
  const slips: Record<number, string> = {};
  for (let i = 1; i < choices.length; i++) slips[i] = coach;
  return { ask, options: choices, key: 0, coach, worked, slips, ...more };
}
function decoys(n: number, max: number, low = 0, other: number[] = []) {
  return unique(
    [n, ...other, n - 1, n + 1, n - 10, n + 10, n - 2, n + 2].filter(
      (v) => v >= low && v <= max,
    ),
  ).slice(0, 3);
}
function number(
  ask: string,
  n: number,
  options: string[],
  coach: string,
  worked: string,
  more: Partial<Step> = {},
): Step {
  const slips: Record<number, string> = {};
  options.forEach((o, i) => {
    if (!i) return;
    const gap = Number(o) - n;
    slips[i] =
      Math.abs(gap) === 10
        ? "Check the tens again. " + coach
        : Math.abs(gap) === 1
          ? `Try again. You’re one ${gap < 0 ? "short" : "over"}. ${coach}`
          : coach;
  });
  return step(ask, options, coach, worked, { slips, ...more });
}
function typed(s: Step, tiles = digitTiles): Step {
  return {
    ...s,
    options: s.options.map((x) => [...x].join(" ")),
    build: { tiles, size: s.options[0].length },
  };
}
function task(
  concept: string,
  form: string,
  example: string,
  ...steps: Step[]
): FieldTask {
  return { concept, form, example, steps };
}
const ink = "#203653",
  teal = "#087562",
  blue = "#2557a8",
  tan = "#ffe297",
  paper = "#fffefa",
  brick = "#ac3e29";
const box = (
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
  edge = ink,
  r = 4,
  sw = 1.5,
) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" stroke="${edge}" stroke-width="${sw}" fill="${fill}"/>`;
const label = (x: number, y: number, t: Value, f = 20, c = ink) =>
  `<text x="${x}" y="${y}" fill="${c}" font-family="Nunito,sans-serif" font-weight="900" text-anchor="middle" font-size="${f}">${t}</text>`;
const line = (x: number, y: number, x2: number, y2: number, c = ink, w = 2) =>
  `<path d="M${x} ${y}L${x2} ${y2}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
const dot = (x: number, y: number, r: number, c: string, edge = ink) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="${edge}" stroke-width="1.6"/>`;
const group = (x: number, y: number, s: string) =>
  `<g transform="translate(${x} ${y})">${s}</g>`;
const svg = (w: number, h: number, s: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" style="display:block;width:100%;max-width:${w}px;height:auto;margin:0 auto" viewBox="0 0 ${w} ${h}" aria-hidden="true">${s}</svg>`;
const feather = (x: number, y: number, k: number, c: string) =>
  `<g transform="translate(${x} ${y}) scale(${k})"><path d="M-4 5Q-9 -8 6 -9L6 -2L2 0H5Q3 7 -4 5" fill="${c}" stroke="${ink}" stroke-width="1.5"/>${line(-7, 9, 2, -4, ink, 1.5)}</g>`;
function figures(n: number, frames = false, groupSize = 10, grouped = false) {
  if (frames) {
    const count = Math.ceil(n / 10),
      cols = Math.min(2, count),
      pitch = count > 2 ? 30 : 38;
    return svg(
      cols * (pitch * 5 + 12),
      Math.ceil(count / 2) * (pitch * 2 + 8),
      row(count, (i) =>
        group(
          6 + (i % 2) * (pitch * 5 + 12),
          4 + Math.floor(i / 2) * (pitch * 2 + 8),
          row(10, (j) => {
            const x = (j % 5) * pitch,
              y = Math.floor(j / 5) * pitch;
            return (
              box(x, y, pitch, pitch, paper, ink, 1) +
              (10 * i + j < n
                ? feather(
                    x + pitch / 2,
                    y + pitch / 2,
                    pitch / 26,
                    j < 5 ? "#5cd8c2" : "#94bff2",
                  )
                : "")
            );
          }),
        ),
      ),
    );
  }
  if (n <= 20 && groupSize === 10 && !grouped) {
    const cols = Math.min(n, n <= 10 ? 5 : 7);
    return svg(
      48 * cols,
      46 * Math.ceil(n / cols),
      row(n, (i) =>
        feather(
          (i % cols) * 48 + 24,
          Math.floor(i / cols) * 46 + 22,
          2.05,
          "#7bddcc",
        ),
      ),
    );
  }
  // Box each bundle separately, with at most three rows of four tens.
  const groups = Math.ceil(n / groupSize),
    cols = Math.min(4, groups);
  const per = Math.min(groupSize, 5),
    w = per * 20 + 12,
    h = groupSize === 10 ? 49 : 36;
  return svg(
    w * cols,
    h * Math.ceil(groups / cols),
    row(groups, (i) =>
      group(
        2 + (i % cols) * w,
        2 + Math.floor(i / cols) * h,
        box(0, 0, w - 4, h - 4, i % 2 ? "#dff5ef" : paper, teal, 8) +
          row(Math.min(groupSize, n - i * groupSize), (j) =>
            feather(
              (j % 5) * 20 + 14,
              (groupSize === 10 ? 12 : 16) + Math.floor(j / 5) * 20,
              0.94,
              "#60d2c1",
            ),
          ),
      ),
    ),
  );
}
function track(
  start: number,
  count: number,
  gap: number,
  marks: number[] = [],
  hidden?: number,
) {
  const dx = 460 / (count - 1);
  return svg(
    510,
    82,
    line(20, 38, 490, 38) +
      row(count, (i) => {
        const x = 25 + i * dx,
          n = start + i * gap,
          marked = marks.includes(n);
        return (
          line(x, 31, x, 45) +
          (marked ? dot(x, 38, 6, tan) + label(x, 23, "▼", 17, teal) : "") +
          (n === hidden ? box(x - 15, 46, 30, 30, tan) : "") +
          label(x, 68, n === hidden ? "?" : n, 18)
        );
      }),
  );
}
function chart(first: number, rows: number, mark: number, hidden: number) {
  return svg(
    402,
    rows * 34 + 2,
    row(rows * 10, (i) => {
      const x = 1 + (i % 10) * 40,
        y = 1 + tens(i) * 34,
        n = i + first;
      return (
        box(
          x,
          y,
          40,
          34,
          n === mark
            ? teal
            : n === hidden
              ? tan
              : tens(i) % 2
                ? "#e7f5f2"
                : paper,
          ink,
          2,
          1,
        ) +
        label(
          x + 20,
          y + 24,
          n === hidden ? "?" : n,
          19,
          n === mark ? paper : ink,
        )
      );
    }),
  );
}
function sequence(seq: number[], hide: number) {
  const w = 72;
  return svg(
    w * seq.length,
    62,
    row(seq.length, (i) =>
      group(
        i * w + 5,
        4,
        box(0, 0, w - 10, 50, i === hide ? tan : paper, ink, 10) +
          label((w - 10) / 2, 34, i === hide ? "?" : seq[i], 25),
      ),
    ),
  );
}
function rods(n: number, x: number, y: number, unpack = false, c = teal) {
  const t = tens(n) - (unpack ? 1 : 0),
    o = n - t * 10;
  return group(
    x,
    y,
    row(
      t,
      (i) =>
        box(i * 14, 0, 11, 100, c, ink, 2, 1) +
        row(9, (j) =>
          line(i * 14, 10 * (j + 1), i * 14 + 11, 10 * (j + 1), paper, 1),
        ),
    ) +
      row(o, (j) =>
        box(
          8 + t * 14 + (j % 5) * 13,
          89 - 14 * Math.floor(j / 5),
          11,
          11,
          tan,
          ink,
          2,
        ),
      ),
  );
}
const displayPair = (a: number, b: number, op: string) =>
  svg(
    466,
    144,
    box(2, 2, 211, 138, paper, teal, 9) +
      box(253, 2, 211, 138, paper, blue, 9) +
      rods(a, 10, 10) +
      rods(b, 261, 10, false, blue) +
      label(107, 133, a, 20) +
      label(358, 133, b, 20) +
      label(233, 83, op, 28),
  );
const describe = (n: number) =>
  `${plural(tens(n), "ten")} and ${plural(n % 10, "one")}`;
const countPrompt =
  "Follow each row from left to right. Count each feather once.";

function counting(code: string, seed: number): FieldTask {
  const pick = turn(code, seed),
    max = code.startsWith("A") ? 100 : 120;
  const limit = (
    { "A.1": 10, "A.3": 20, "A.4": 40, "A.5": 100, "B.2": 120 } as Record<
      string,
      number
    >
  )[code];
  if (limit || code === "C.14" || code === "C.6") {
    const skip = code === "C.6",
      size = skip ? [2, 5, 10][seed % 3] : 10;
    const n = skip
      ? size * pick(2, size === 2 ? 8 : Math.min(12, 100 / size))
      : pick(
          limit && limit <= 20
            ? limit === 10
              ? 1
              : 11
            : limit === 40
              ? 11
              : 21,
          limit || 120,
        );
    const frame = code === "A.4";
    const groups = Math.floor(n / size),
      loose = n % size;
    const detail =
      n <= 20 && !skip && !frame
        ? Array.from({ length: Math.ceil(n / (n <= 10 ? 5 : 7)) }, (_, i) =>
            Math.min(n <= 10 ? 5 : 7, n - i * (n <= 10 ? 5 : 7)),
          ).join(" + ")
        : `${groups * size} + ${loose}`;
    const coach = skip
      ? `Count by ${sayNumber(size)}s. Say one number for each box.`
      : n <= 20 && !frame
        ? countPrompt
        : `Each full ${frame ? "frame" : "box"} holds ten. Count the full ones by tens, then count the rest by ones.`;
    const speak =
      n <= 20 && !skip && !frame
        ? `The rows have ${detail.replaceAll(" + ", ", ")} feathers.`
        : `Each ${frame ? "frame" : "box"} has room for ${size}. There are ${plural(groups, "full group")} and ${plural(loose, "extra feather")}.`;
    const proof = skip
      ? Array.from({ length: groups }, (_, i) => size * (i + 1)).join(", ")
      : detail + " = " + n;
    const opts = decoys(
      n,
      limit || 120,
      1,
      skip ? [n - size, n + size] : [n - 10],
    );
    return task(
      skip ? "Count in groups" : "Count the feathers",
      frame ? "ten frames" : skip ? "equal groups" : "picture count",
      skip
        ? "With three pairs, count 2, 4, 6. That’s six in all."
        : n <= 10
          ? "If I see one feather here and two more there, I count 1, 2, 3."
          : "Two full boxes of ten and one extra make 21.",
      number(
        skip
          ? `Count by ${sayNumber(size)}s. How many feathers are there?`
          : "How many feathers did the birds leave?",
        n,
        opts,
        coach,
        `${proof}. We found ${plural(n,"feather")}.`,
        { model: figures(n, frame, size, skip), say: speak },
      ),
    );
  }
  if (code === "A.2") {
    const n = pick(1, 10);
    return task(
      "Fill the frame",
      "ten frame construction",
      "For six lights, fill a row of five. Add one more in the next row.",
      number(
        `Light up ${plural(n,"space")} on the tray.`,
        n,
        decoys(n, 10),
        "Start at the top left. Each row holds five lights.",
        n > 5
          ? `Five lights on top and ${n - 5} more below make ${n}.`
          : `Count along the first row until you reach ${n}.`,
        {
          fill: { capacity: 10, kind: "stars" },
          demo: svg(
            202,
            82,
            row(10, (j) =>
              box(
                1 + 40 * (j % 5),
                1 + 40 * Math.floor(j / 5),
                40,
                40,
                j < n ? tan : paper,
                ink,
                1,
              ),
            ),
          ),
        },
      ),
    );
  }
  if (code === "A.11") {
    const ord = [
      "first",
      "second",
      "third",
      "fourth",
      "fifth",
      "sixth",
      "seventh",
      "eighth",
      "ninth",
      "tenth",
    ];
    const n = pick(1, 10),
      left = seed % 2 === 0,
      side = left ? "left" : "right";
    const model = svg(
      490,
      88,
      row(10, (i) => {
        const on = i === (left ? n - 1 : 10 - n);
        return group(
          24 + i * 49,
          42,
          (on
            ? box(-22, -33, 44, 65, tan, ink, 15) + label(0, -25, "▼", 14)
            : "") + feather(0, 0, 2, on ? "#f08c4e" : "#83d6ca"),
        );
      }),
    );
    const choices = decoys(n, 10, 1, [11 - n]);
    return task(
      "Find a place in line",
      "ordinal positions",
      n === 2
        ? "The feather at the end you start from is first."
        : "Start at the end I name. The next feather after the first is second.",
      step(
        `Count from the ${side}. Where’s the feather in the gold box?`,
        choices.map((x) => ord[Number(x) - 1]),
        `Start on the ${side}. Count the places out loud. First, second, third…`,
        `There are ${plural(n - 1, "feather")} before it. It’s ${ord[n - 1]} from the ${side}.`,
        {
          model,
          say: `There are ${left ? n - 1 : 10 - n} plain feathers, one in a box, then ${left ? 10 - n : n - 1} plain feathers.`,
          slips: {
            1: `Try starting at the ${side} end of the line.`,
            2: "Include the feather at the end when you count.",
          },
        },
      ),
    );
  }
  if (["B.1", "B.9", "B.10"].includes(code)) {
    const n = pick(1, 120),
      w = sayNumber(n),
      heard = code === "B.1",
      words = code === "B.10";
    const other = Number(String(n).split("").reverse().join(""));
    const opts = decoys(n, 120, 1, [other, n + (n < 20 ? 10 : -10)]);
    const tip = words
      ? "Look at each digit. Read the largest place first."
      : "Listen for the hundreds, tens and ones. Use zero for an empty place.";
    const more = n >= 100 ? `one hundred, ${describe(n - 100)}` : describe(n);
    const unit = words
      ? step(
          `Which words spell out ${n}?`,
          opts.map((o) => sayNumber(+o)),
          tip,
          `In ${n}, we have ${more}. We say “${w}.”`,
        )
      : typed(
          number(
            heard
              ? "Listen. Which number did you hear? Write it in digits."
              : `Write “${w}” in digits.`,
            n,
            opts,
            tip,
            `We write “${w}” as ${n}. That’s ${more.toLowerCase()}.`,
            heard ? { hear: w } : {},
          ),
        );
    return task(
      words ? "Read the number" : "Write the number",
      words ? "number names" : heard ? "spoken dictation" : "words to digits",
      n === 32
        ? "Sixty-one has six tens and one more. Write 61."
        : "Thirty-two has three tens and two ones. Write 32.",
      unit,
    );
  }
  if (["A.8", "B.6"].includes(code)) {
    const first = pick(0, max - 8),
      at = pick(1, 7),
      n = first + at;
    return task(
      "Find the missing number",
      "number line",
      "If the marks say 1, 2, then a blank, I go one past 2 to get 3.",
      number(
        "Which number belongs on the empty mark?",
        n,
        decoys(n, max),
        "Find the number just to the left. Each mark is one more.",
        `One more than ${n - 1} is ${n}. The next mark is ${n + 1}.`,
        {
          model: track(first, 9, 1, [], n),
          demo: track(first, 9, 1, [n]),
          say: `The line starts at ${first}. The blank is between ${n - 1} and ${n + 1}.`,
        },
      ),
    );
  }
  if (["A.10", "A.9", "B.7"].includes(code)) {
    const first = 10 * pick(0, max / 10 - 3) + 1;
    const change = code === "A.10" ? [10, -10, 1, -1][seed % 4] : pick(1, 5);
    const base = first + pick(10, 19),
      n = base + change;
    const vertical = Math.abs(change) === 10;
    const ask =
      code === "A.10"
        ? `Which number is missing from the chart? Start at ${base}.`
        : `Start at ${base}. Count on ${change} ${change === 1 ? "space" : "spaces"}. Where do you land?`;
    const count = Array.from(
      { length: Math.abs(change) },
      (_, i) => base + (i + 1) * Math.sign(change),
    ).join(", ");
    return task(
      "Follow the chart",
      "number chart",
      vertical
        ? "Look right below 2. It’s 12, ten more."
        : "After 10, I go to the start of the next row for 11.",
      number(
        ask,
        n,
        decoys(n, max, 1, [base, n - change * 2]),
        vertical
          ? "Each row has ten spaces. Go down to add ten or up to take ten away."
          : "Read the rows in order. The first move takes you to the next number.",
        vertical
          ? `Moving one row ${change > 0 ? "down adds" : "up takes away"} ten. From ${base}, we land on ${n}.`
          : `Start at ${base}. Move to ${count}. The missing number is ${n}.`,
        {
          model: chart(first, 3, base, n),
          demo: chart(first, 3, n, -1),
          say: `The chart has ten numbers in each row. The blank is ${plural(Math.abs(change), "space")} ${change > 0 ? "after" : "before"} ${base} in counting order.`,
        },
      ),
    );
  }
  const skip = code.startsWith("C");
  const num = +code.split(".")[1];
  const stepBy = skip
    ? [1, 9].includes(num)
      ? 2
      : [2, 10].includes(num)
        ? 5
        : [3, 4, 11].includes(num)
          ? 10
          : num === 13
            ? [1, 10][seed % 2]
            : num === 8
              ? [1, 2, 5, 10][seed % 4]
              : [2, 5, 10][seed % 3]
    : 1;
  const backward =
    code === "A.7" ||
    code === "B.4" ||
    (code === "B.8" && seed % 2 === 0) ||
    (code === "C.8" && seed % 8 >= 4);
  const d = (backward ? -1 : 1) * stepBy;
  const one = ["B.3", "B.4"].includes(code),
    table = code === "C.7",
    length = one ? 2 : 5;
  const bound = skip && num < 9 && num !== 4 ? 100 : max;
  const aligned = skip && num <= 7;
  const low = aligned
    ? stepBy * pick(1, Math.floor(bound / stepBy) - (length - 1))
    : pick(1, bound - stepBy * (length - 1));
  const list = Array.from(
    { length },
    (_, i) => low + (backward ? length - 1 - i : i) * stepBy,
  );
  const at = one
      ? 1
      : ["C.8", "B.8", "C.3", "C.4"].includes(code)
        ? pick(1, 4)
        : 4,
    n = list[at];
  const move = backward ? "back" : "forward";
  const ask = one
    ? `What number comes just ${backward ? "before" : "after"} ${list[0]}?`
    : table
      ? "How many seeds go in the last box? Keep adding the same amount."
      : `Count ${move} by ${sayNumber(stepBy)}${stepBy === 1 ? "" : "s"}. What goes in the empty space?`;
  const model = table
    ? svg(
        470,
        108,
        row(
          2,
          (r) =>
            label(54, r * 48 + 36, r ? "Seeds" : "Stops", 17) +
            row(
              length,
              (i) =>
                box(
                  i * 71 + 110,
                  r * 48 + 6,
                  70,
                  46,
                  r && i === at ? tan : paper,
                  teal,
                  2,
                ) +
                label(
                  i * 71 + 145,
                  r * 48 + 37,
                  !r ? i + 1 : i === at ? "?" : list[i],
                  22,
                ),
            ),
        ),
      )
    : sequence(list, at);
  const hint = one
    ? `Move one step ${move} along the counting path.`
    : `Start at ${list[0]}. Each step takes you ${stepBy} ${move}.`;
  const seq = number(
    ask,
    n,
    decoys(n, bound, 1, [list[at - 1], n + d]),
    hint,
    `${list.join(", ")}. The missing number is ${n}.`,
    {
      model,
      demo: sequence(list, -1),
      say: list.map((x, i) => (i === at ? "blank" : x)).join(", "),
    },
  );
  return task(
    table ? "Fill in the table" : backward ? "Count back" : "Count on",
    table ? "table" : skip ? "skip counting" : "number sequence",
    backward
      ? `Start at ${stepBy * 3}. Count back by ${stepBy} to ${stepBy * 2}, then ${stepBy}.`
      : `Start at 0. Two jumps of ${stepBy} take us to ${stepBy}, then ${2 * stepBy}.`,
    seq,
  );
}

function order(
  ask: string,
  vs: string[],
  coach: string,
  worked: string,
  more: Partial<Step> = {},
) {
  const [a, b, c] = vs;
  const tiles = [c, a, b]; // rotate later so the starting tile changes
  const shift = (ask.length + worked.length) % 3;
  return step(
    ask,
    [vs.join(" "), [c, b, a].join(" "), [b, a, c].join(" ")],
    coach,
    worked,
    {
      build: {
        tiles: [...tiles.slice(shift), ...tiles.slice(0, shift)],
        size: 3,
      },
      ...more,
    },
  );
}
function compare(code: string, seed: number): FieldTask {
  const small = code.startsWith("D."),
    num = +code.split(".")[1],
    pick = turn(code, seed);
  if (small && num <= 4) {
    const big = pick(3, 10),
      little = pick(1, big - 1),
      diff = big - little,
      swap = seed % 2 !== 0;
    const a = swap ? little : big,
      b = swap ? big : little;
    const fewer = num === 3 || ((num === 4 || num === 1) && pick(0, 1) === 1);
    const leader = swap ? "Pip" : "Tess",
      other = swap ? "Tess" : "Pip",
      who = fewer ? other : leader,
      vs = fewer ? leader : other,
      word = fewer ? "fewer" : "more";
    const picture = (help: boolean) =>
      svg(
        484,
        130,
        row(
          2,
          (i) =>
            label(41, i * 58 + 43, i ? "Pip" : "Tess", 18) +
            row(i ? b : a, (j) =>
              feather(96 + j * 37, i * 58 + 33, 1.7, i ? "#91bdf6" : "#50d4bc"),
            ),
        ) +
          (help
            ? row(little, (i) =>
                box(78 + i * 37, 6, 36, 114, "none", teal, 10),
              ) +
              box(
                78 + little * 37,
                swap ? 64 : 6,
                37 * diff,
                54,
                "none",
                brick,
                8,
                3,
              )
            : ""),
      );
    const visual = {
      model: picture(false),
      demo: picture(true),
      say: `Tess has ${plural(a, "feather")}. Pip has ${plural(b, "feather")}.`,
    };
    const coach =
      "Match each feather with one in the other row. Look for feathers without a match.";
    const worked = `${leader} has ${big}. ${other} has ${little}. ${plural(diff, "feather")} ${diff === 1 ? "has" : "have"} no match, so ${who} has ${diff} ${word}.`;
    return task(
      "Compare the feathers",
      "paired rows",
      big === 3
        ? "A row of five has two more than a row of three. Three pairs leave two without a match."
        : "If you have three and I have two, you have one more. I have one fewer.",
      num === 1
        ? step(
            `Who has ${word} feathers?`,
            [who, vs, "They have the same number"],
            coach,
            worked,
            visual,
          )
        : number(
            `How many ${word} feathers does ${who} have than ${vs}?`,
            diff,
            decoys(diff, 20, 1, [little, big]),
            coach,
            worked,
            {
              ...visual,
              slips: {
                1: "Count only the feathers without a match.",
                2: "Pair up the two rows first. How many are left over?",
              },
            },
          ),
    );
  }
  if (!small && num === 7) {
    const high = seed % 2 === 0,
      n = pick(12, 95);
    const base = high ? n - 1 : n + 1,
      edge = high ? n + 3 : n - 3;
    const answers = [0, 1, 2]
      .map((i) => n + (high ? i : -i))
      .filter((v) => String(v).length === String(n).length);
    const e = answers[answers.length - 1] + (high ? 1 : -1);
    const adj = high ? "greater" : "less";
    const ask = `Write a number ${adj} than ${base} and ${high ? "less" : "greater"} than ${e}.`;
    const answer = typed(
      number(
        ask,
        n,
        [String(n), String(base), String(edge)],
        "Find the numbers between the two ends. Leave both ends out.",
        `${n} works. It’s ${adj} than ${base} and ${high ? "less" : "greater"} than ${e}.`,
        { demo: track(Math.min(e, base), answers.length + 2, 1, answers) },
      ),
    );
    answer.accept = answers.slice(1).map((i) => [...String(i)].join(" "));
    return task(
      "Pick a number",
      "write a comparison",
      "Six is greater than five and less than eight. Seven works too.",
      answer,
    );
  }
  if (!small && num >= 8) {
    const lineModel = num === 8,
      rev = seed % 2 === 1;
    const first = pick(0, 92);
    const vals = lineModel
      ? [first + pick(0, 2), first + pick(3, 5), first + pick(6, 8)]
      : seed % 3 === 2
        ? [pick(1, 32), pick(33, 65), pick(66, 100)]
        : [first + pick(0, 2), first + pick(3, 5), first + pick(6, 8)];
    const presented =
      seed % 4 === 0
        ? [vals[2], vals[0], vals[1]]
        : [vals[1], vals[2], vals[0]];
    const model = lineModel
      ? track(first, 9, 1, vals)
      : sequence(presented, -1);
    if (rev) vals.reverse();
    return task(
      "Put numbers in order",
      lineModel ? "number line" : "ordered tiles",
      "Three comes before eight, and eight comes before eleven. From least to greatest, it’s 3, 8, 11.",
      order(
        `Put ${lineModel ? "the marked numbers" : "these numbers"} in order from ${rev ? "greatest to least" : "least to greatest"}.`,
        vals.map(String),
        lineModel
          ? `Start with the dot farthest to the ${rev ? "right" : "left"}.`
          : "Check the tens first. If they match, check the ones.",
        `${vals[0]} is the ${rev ? "greatest" : "least"}. Next comes ${vals[1]}, then ${vals[2]}.`,
        { model, say: `Use ${presented.join(", ")}.` },
      ),
    );
  }
  const numberLine = !small && num === 4;
  const max = small ? 10 : 100;
  const first = pick(0, max - 8);
  const a = numberLine ? first + pick(0, 8) : pick(1, max);
  const b =
    seed % 6 === num % 6 && !numberLine
      ? a
      : numberLine
        ? first + ((a - first + pick(1, 8)) % 9)
        : !small && seed % 3 === 2 && a < 100
          ? tens(a) * 10 + pick(0, 9)
          : pick(1, max);
  const story = !small && num === 6;
  const words = small ? num === 5 : num === 2;
  const model = numberLine
    ? track(first, 9, 1, [a, b])
    : !small && [1, 3].includes(num)
      ? displayPair(a, b, "?")
      : undefined;
  const equal = a === b,
    greater = a > b;
  const thought = small
    ? "Think about the counting order. A number that comes later is greater."
    : numberLine
      ? "Numbers get greater as you move right."
      : "Compare the tens first. If they match, compare the ones.";
  const tag = greater ? "greater than" : equal ? "equal to" : "less than";
  const names = ["less than", "equal to", "greater than"];
  const correct = greater ? 2 : equal ? 1 : 0;
  const orderBy = [correct, (correct + 1) % 3, (correct + 2) % 3];
  const symbols = ["&lt;", "=", "&gt;"];
  const ask = story
    ? `Mara collected ${a} gears. Otto collected ${b}. Who collected more?`
    : words
      ? `How does ${a} compare with ${b}?`
      : `Which sign goes between ${a} and ${b}?`;
  const opts = story
    ? orderBy.map((i) => ["Otto", "It’s a tie", "Mara"][i])
    : orderBy.map((i) => (words ? names[i] : symbols[i]));
  const sign =
    story || words
      ? ""
      : " The open end faces the greater number. Use the equal sign for a tie.";
  const proved = equal
    ? `The numbers match. ${a} is equal to ${b}.`
    : small
      ? `${a} is ${tag} ${b}.`
      : `${a} has ${describe(a)}. ${b} has ${describe(b)}. So ${a} is ${tag} ${b}.`;
  const answer = step(
    ask,
    opts,
    thought + sign,
    proved + (story ? (equal ? " It’s a tie." : ` ${opts[0]} has more.`) : ""),
    {
      model:
        model ??
        (story
          ? undefined
          : svg(278, 74, label(139, 50, `${a}    ?    ${b}`, 34))),
      labels: story ? opts : orderBy.map((i) => names[i]),
      slips: Object.fromEntries(
        [1, 2].map((i) => [
          i,
          orderBy[i] === 1
            ? "For a tie, both numbers must match. " + thought
            : thought + sign,
        ]),
      ),
      demo: !small ? displayPair(a, b, symbols[correct]) : undefined,
    },
  );
  return task(
    "Compare two numbers",
    story
      ? "comparison story"
      : numberLine
        ? "number line"
        : model
          ? "tens and ones"
          : "comparison",
    small
      ? "Three comes before seven, so three is less than seven."
      : "21 has two tens. 19 has only one ten, so 21 is greater.",
    answer,
  );
}

function exchange(code: string, seed: number): FieldTask {
  const pick = turn(code, seed);
  const n = pick(21, 99),
    t = tens(n),
    o = n % 10,
    opening = code === "AA.9" || seed % 2 === 0;
  const tensAfter = t - (opening ? 1 : 0),
    onesAfter = o + (opening ? 10 : 0);
  const picture = (loose: boolean) => svg(250, 120, rods(n, 15, 9, loose));
  const change = opening
    ? "Break one rod into ten cubes."
    : "Trade ten loose cubes for one rod.";
  const before = `${plural(opening ? t : t - 1, "rod")} and ${plural(opening ? o : o + 10, "loose cube")}`;
  const tip = opening
    ? "Each rod is worth ten ones. Will you have more loose cubes or fewer?"
    : "Put ten loose cubes together to make one new rod.";
  return task(
    "Trade tens and ones",
    "regrouping rods",
    "I can show 16 with a ten and six ones. If I open that ten, I have 16 ones.",
    number(
      `You have ${before}. ${change} How many loose cubes will you have?`,
      onesAfter,
      decoys(onesAfter, 19, 0, [opening ? o : o + 10]),
      tip,
      `We ${opening ? "add ten to" : "take ten from"} ${opening ? o : o + 10}. That leaves ${plural(onesAfter, "loose cube")}.`,
      {
        model: picture(!opening),
        demo: picture(opening),
        slips: { 1: "That’s how many you started with. " + tip, 2: tip },
      },
    ),
    number(
      `You started with ${plural(opening ? t : t - 1, "rod")}. How many rods are there after the trade?`,
      tensAfter,
      decoys(tensAfter, 10, 0, [opening ? t : t - 1]),
      "The total stays the same. Think about what happened to one rod.",
      `Now ${plural(tensAfter, "ten")} and ${plural(onesAfter, "one")} still make ${n}.`,
      { demo: picture(opening) },
    ),
  );
}
function byTen(code: string, seed: number): FieldTask {
  const pick = turn(code, seed),
    i = +code.slice(3),
    up = i === 3 || (i !== 4 && seed % 2 === 0);
  const d = i <= 2 ? 1 : pick(1, 8);
  const base = (up ? pick(1, 10 - d) : pick(d, 10)) * 10;
  const a =
    base +
    (i <= 2 && base < 100 && base + d * 10 * (up ? 1 : -1) < 100
      ? pick(1, 9)
      : 0);
  const b = d * 10,
    n = up ? a + b : a - b;
  const equation = `${a} ${up ? "+" : "−"} ${b}`;
  const question =
    i === 1
      ? `What’s ten ${up ? "more" : "less"} than ${a}?`
      : `What’s ${a} ${up ? "plus" : "minus"} ${b}?`;
  const tip = `${up ? "Add" : "Take away"} ${plural(d, "ten")}. Keep the ones the same.`;
  const proof = `Start with ${describe(a)}. ${up ? "Add" : "Take away"} ${plural(d, "ten")}. Now you have ${describe(n)}. ${equation} = ${n}.`;
  return task(
    "Move by tens",
    "tens steps",
    up
      ? "20 plus 30 is two tens plus three tens. Five tens make 50."
      : "30 minus 20 is three tens minus two tens. That leaves one ten, or 10.",
    number(question, n, decoys(n, 100, 0, [a + (up ? d : -d), a]), tip, proof, {
      model:
        i === 1
          ? undefined
          : svg(310, 58, label(155, 39, equation + " = ?", 31)),
      demo: svg(240, 120, rods(n, 10, 8)),
      slips: {
        1: "Each bundle is worth ten. " + tip,
        2: "Find the starting number, then move in jumps of ten.",
      },
    }),
  );
}

function add(code: string, seed: number): FieldTask {
  const pick = turn(code, seed),
    i = +code.slice(3);
  const chartTens = i === 8 && seed % 2 === 0;
  const wholeTen = i <= 4 || chartTens;
  const carry =
    [9, 10, 11, 15, 16, 18].includes(i) ||
    ([7, 17, 19, 20, 21, 22].includes(i) && seed % 2 === 1);
  const both =
    [3, 4, 12, 13, 14, 15, 16, 17, 18, 19, 22].includes(i) || chartTens;
  const firstT = pick(1, both ? 7 : 8);
  const otherT = both
    ? pick(1, chartTens ? Math.min(2, 9 - firstT) : 9 - firstT)
    : 0;
  // With a carry, reserve space for the new ten.
  const secondT = carry ? Math.min(otherT, 8 - firstT) : otherT;
  const firstO = i <= 4 ? 0 : pick(carry ? 2 : 1, carry ? 9 : 8);
  const secondO = chartTens
    ? 0
    : pick(carry ? 10 - firstO : 1, carry ? 9 : 9 - firstO);
  const a = firstT * 10 + firstO,
    b = secondT * 10 + secondO,
    n = a + b;
  const totalOnes = firstO + secondO,
    totalTens = firstT + secondT;
  const charted = i === 8 || i === 9,
    modelled = [1, 3, 5, 10, 12, 15].includes(i),
    story = i >= 20;
  const place = [13, 16, 17].includes(i),
    line = i === 7;
  const sumTip =
    "Combine the tens. Then add the ones. Trade ten ones for another ten if you can.";
  const proof = `${plural(totalTens, "ten")} and ${plural(totalOnes, "one")}${carry ? ` regroup to make ${describe(n)}` : ""}. So ${a} + ${b} = ${n}.`;
  const first = Math.min(61, 10 * tens(a - 1) + 1);
  const model = charted
    ? chart(first, 4, a, -1)
    : modelled
      ? displayPair(a, b, "+")
      : line
        ? track(a, b + 1, 1, [a], n)
        : undefined;
  const need = 10 - firstO;
  const steps: Step[] = [];
  const things = [
    ["Pip", "Mara", "parts"],
    ["Tess", "Otto", "bolts"],
    ["Nell", "Pip", "gears"],
    ["Mara", "Tess", "wheels"],
  ][seed % 4];
  const [one, two, thing] = things;
  const situation = `${one} has ${plural(a, thing.slice(0, -1))}. ${two} brings ${b} more.`;
  if (i === 21) {
    const ops = [`${a} + ${b} = ?`, `${a} − ${b} = ?`, `${a} + ${a} = ?`];
    steps.push(
      step(
        `${situation} Which number sentence shows how many ${thing} they have together?`,
        ops,
        "Think about what happens when the two groups come together.",
        `Both groups count. We need to add ${a} and ${b}.`,
        {
          slips: {
            1: "They keep the first group and add more. No one takes any away.",
            2: "Check the size of the group that just arrived.",
          },
        },
      ),
    );
  }
  if (place || (modelled && carry))
    steps.push(
      number(
        `For ${a} plus ${b}, how many ones do you have before you trade any for tens?`,
        totalOnes,
        decoys(totalOnes, 18, 0, [totalOnes % 10, firstO]),
        "Find the last digit of each number. Add those two digits.",
        `${firstO} ones and ${secondO} more make ${totalOnes} ones.`,
        {
          model,
          say: model ? `${describe(a)} plus ${describe(b)}.` : undefined,
          slips: {
            1: carry
              ? "Count all the ones before you make a new ten."
              : "Include the ones from both numbers.",
            2: "Check both ones digits. Add just those two digits.",
          },
        },
      ),
    );
  const formula = `${a} + ${b} = ?`;
  const ask = story
    ? `${situation} How many ${thing} do they have in all?`
    : charted
      ? `Start at ${a} on the chart. Add ${b}. Where do you land?`
      : line
        ? `Start at ${a} and count on ${b}. Where do you land?`
        : `How much is ${a} plus ${b}?`;
  const tip = charted
    ? chartTens
      ? "Move down one row for every ten you add."
      : "Move one space for each one. After the last space in a row, go to the start of the next row."
    : line
      ? "Start on the first mark. Count the jumps to the right."
      : wholeTen
        ? "Put the tens together. Keep any loose ones."
        : carry
          ? `Start with ${a}. How many ones will get you to ${(firstT + 1) * 10}? Then add the rest.`
          : sumTip;
  const worked =
    line || charted
      ? chartTens
        ? `Move down ${plural(secondT, "row")}. ${a} plus ${b} is ${n}.`
        : `Start at ${a}. Count ${Array.from({ length: b }, (_, i) => a + i + 1).join(", ")}. That gives ${n}.`
      : carry && secondT === 0
        ? `Add ${need} to get to ${a + need}. ${b > need ? `Then add the other ${b - need} to get ${n}.` : `That uses all ${b}, so the total is ${n}.`}`
        : proof;
  steps.push(
    number(
      ask,
      n,
      decoys(n, 100, 0, carry ? [n - 10, n - 1] : [n - 1, n + 10]),
      tip,
      worked,
      {
        model:
          model ??
          (story ? undefined : svg(316, 60, label(158, 41, formula, 31))),
        demo: charted
          ? chart(first, 4, n, -1)
          : line
            ? track(a, b + 1, 1, [n])
            : svg(244, 120, rods(n, 10, 8)),
        say: modelled ? `${describe(a)} plus ${describe(b)}.` : undefined,
        slips: {
          1: carry
            ? "Don’t forget the new ten you can make from the ones. " + tip
            : line || charted
              ? "Count your first move, not the spot where you start."
              : "Count both groups of ones. " + tip,
          2: tip,
        },
      },
    ),
  );
  return task(
    "Power the engine",
    charted
      ? "hundred chart"
      : modelled
        ? "base ten model"
        : line
          ? "counting on"
          : story
            ? "combining story"
            : place
              ? "place value"
              : "addition",
    charted && chartTens
      ? "On a chart, move down from 14 to get to 24. That adds one ten."
      : line
        ? "To add two to ten, count 11, 12. That’s two jumps."
        : carry
          ? "For 18 plus 5, add 2 to make 20. I still have 3, so I get 23."
          : "I can combine 20 and 11. The two tens and one ten make 30. One more makes 31.",
    ...steps,
  );
}
function plank(x: number, y: number, w: number, h: number, color: string) {
  const grain =
    w > h
      ? line(x + 6, y + 5, x + w * 0.64, y + 5, paper, 1.8)
      : line(x + 5, y + 6, x + 5, y + h * 0.66, paper, 1.8);
  return (
    box(x, y, w, h, color, ink, 4) +
    grain +
    dot(x + w - 7, y + h - 7, 2, paper, ink)
  );
}
function compareMeasures(code: string, seed: number): FieldTask {
  const pick = turn(code, seed),
    i = +code.slice(3),
    mode = i === 7 ? [1, 5, 6][seed % 3] : i;
  if (mode === 3) {
    const names = ["Pip", "Mara", "Tess", "Otto", "Nell"],
      k = pick(0, names.length - 1);
    const [a, b, c] = [...names.slice(k), ...names.slice(0, k)].slice(0, 3);
    const more = seed % 2 === 0,
      first = more ? a : c,
      last = more ? c : a;
    return task(
      "Compare three boards",
      "indirect comparison",
      "My ribbon is longer than yours. Yours is longer than Pip’s. Mine must be longer than Pip’s.",
      step(
        `${a}’s board is longer than ${b}’s. ${b}’s board is longer than ${c}’s. Who has the ${more ? "longest" : "shortest"} board?`,
        [first, b, last],
        `${b}’s board is in the middle. Which board is ${more ? "longer" : "shorter"} than that?`,
        `From longest to shortest, it’s ${a}, then ${b}, then ${c}. ${first} has the ${more ? "longest" : "shortest"} one.`,
        {
          demo: svg(
            426,
            132,
            [a, b, c]
              .map(
                (name, j) =>
                  label(46, 30 + j * 43, name, 18) +
                  plank(96, 7 + j * 43, 300 - j * 72, 30, teal),
              )
              .join(""),
          ),
        },
      ),
    );
  }
  const weight = mode === 5,
    volume = mode === 6,
    width = mode === 4,
    triple = i === 2,
    vertical = seed % 4 > 1 && mode <= 2;
  const more = i === 7 ? pick(0, 1) === 1 : seed % 2 === 0;
  const adjective = weight
    ? "heavy"
    : volume
      ? "full"
      : width
        ? "wide"
        : vertical
          ? "tall"
          : "long";
  const comp = weight
    ? more
      ? "heavier"
      : "lighter"
    : volume
      ? more
        ? "more"
        : "less"
      : width
        ? more
          ? "wider"
          : "narrower"
        : vertical
          ? more
            ? "taller"
            : "shorter"
          : more
            ? "longer"
            : "shorter";
  const n = triple ? 3 : 2,
    first = pick(0, n - 1),
    second = (first + (triple ? pick(1, 2) : 1)) % n;
  const sorted = triple ? [first, second, 3 - first - second] : [first, second];
  const tags = weight && seed % 4 >= 2 ? ["C", "D"] : ["A", "B", "C"],
    best = tags[more ? sorted[n - 1] : sorted[0]];
  const sizes = Array.from(
    { length: n },
    (_, j) => pick(40, 54) + (triple ? 32 : 54) * sorted.indexOf(j),
  );
  const model = weight
    ? svg(
        364,
        158,
        `<path d="M146 148L182 56L218 148Z" fill="#398e91" stroke="${ink}" stroke-width="3"/>` +
          line(
            74,
            sorted[0] === 0 ? 79 : 121,
            290,
            sorted[0] === 1 ? 79 : 121,
            ink,
            7,
          ) +
          row(2, (j) => {
            const y = sorted[0] === j ? 79 : 121;
            return group(
              j === 0 ? 74 : 290,
              y,
              box(-42, -63, 84, 61, j ? tan : "#81d1b8", ink, 8) +
                label(0, -24, tags[j], 26) +
                line(-58, 0, 58, 0, ink, 6),
            );
          }) +
          dot(182, 100, 8, tan),
      )
    : volume
      ? svg(
          364,
          158,
          row(2, (j) => {
            const w = sizes[j],
              x = j * 166 + 96;
            return (
              box(x - w / 2, 7, w, 115, "#dff6f9", ink, 7) +
              box(x - w / 2 + 3, 12, w - 6, 107, "#65bdd8", blue, 3, 1) +
              line(x - w / 2 - 3, 8, x + w / 2 + 3, 8, ink, 5) +
              label(x, 148, tags[j])
            );
          }),
        )
      : vertical || width
        ? svg(
            430,
            158,
            line(14, 121, 416, 121) +
              row(n, (j) => {
                const w = width ? sizes[j] : 38,
                  h = width ? 92 : sizes[j],
                  x = 215 + (j - (n - 1) / 2) * 138;
                return (
                  plank(x - w / 2, 120 - h, w, h, [teal, blue, brick][j]) +
                  label(x, 147, tags[j])
                );
              }),
          )
        : svg(
            436,
            n * 50,
            row(
              n,
              (j) =>
                label(23, 34 + j * 50, tags[j]) +
                plank(46, 6 + j * 50, sizes[j] * 3, 38, [teal, blue, brick][j]),
            ),
          );
  const tip = weight
    ? "The heavier box makes its end of the scale go down."
    : volume
      ? "Both tanks are full and have the same depth. Compare how wide they are."
      : vertical
        ? "They start on the same line. Compare their tops."
        : width
          ? "Look from side to side. Which board takes up more space across?"
          : "All boards start at the same line. Compare the other ends.";
  const say = weight
    ? `${tags[first]} is higher on the scale. ${tags[second]} is lower.`
    : sizes
        .map(
          (s, j) =>
            `${tags[j]} is about ${Math.round(s / 10)} units ${volume ? "wide" : adjective}.`,
        )
        .join(" ");
  if (triple) {
    const heading = vertical ? "tallest" : "longest";
    const vals = sorted.map((x) => tags[x]);
    if (more) vals.reverse();
    return task(
      "Put the boards in order",
      vertical ? "height order" : "length order",
      "I line up three boards. The shortest ends first, the longest ends last.",
      order(
        `Arrange the boards from ${more ? heading + " to shortest" : "shortest to " + heading}.`,
        vals,
        tip,
        `${vals[0]} is the ${more ? heading : "shortest"}. ${vals[1]} goes in the middle. ${vals[2]} comes last.`,
        { model, say },
      ),
    );
  }
  const question = volume
    ? `These tanks have the same height and depth. Which tank holds ${comp} water?`
    : `Which ${weight ? "box" : vertical ? "post" : "board"} is ${comp}?`;
  const proof = weight
    ? `${tags[second]} pulls the scale down, so it’s heavier. ${tags[first]} is lighter.`
    : volume
      ? `Tank ${tags[second]} is wider, so it holds more. Tank ${tags[first]} holds less.`
      : `${tags[second]} reaches farther ${vertical ? "up" : width ? "across" : "to the right"}. That means ${best} is ${comp}.`;
  return task(
    weight
      ? "Compare weights"
      : volume
        ? "Compare what fits"
        : "Compare the boards",
    weight
      ? "balance scale"
      : volume
        ? "capacity"
        : width
          ? "width"
          : vertical
            ? "height"
            : "length",
    weight
      ? "A heavy bag tips the scale down. A light bag goes up."
      : volume
        ? "Imagine two boxes with the same base. The taller one can hold more water."
        : width
          ? "A wider door gives me more room to walk through."
          : "If I line up two sticks, the shorter one ends first.",
    step(
      question,
      [best, best === tags[0] ? tags[1] : tags[0], "They’re the same"],
      tip,
      proof,
      { model, say },
    ),
  );
}

function measure(code: string, seed: number): FieldTask {
  const i = +code.slice(3),
    pick = turn(code, seed);
  if (i <= 7) return compareMeasures(code, seed);
  const metric = i >= 13,
    unit = metric ? "centimeter" : "inch",
    units = metric ? "centimeters" : "inches";
  if (i === 12 || i === 14) {
    const a = pick(5, 12),
      b = pick(1, Math.min(7, a - 1)),
      addition = seed % 2 === 0,
      total = addition ? a + b : a - b;
    const dist = (n: number) => n + " " + (n === 1 ? unit : units);
    const ask = addition
      ? `Tess needs two boards. One is ${dist(a)} long. The other is ${dist(b)} long. How many ${units} long are they end to end?`
      : `Mara has ${dist(a)} of string. She cuts off ${dist(b)}. How many ${units} are left?`;
    const demo = svg(
      410,
      76,
      row(
        a + (addition ? b : 0),
        (j) =>
          box(
            j * 20 + 10,
            22,
            20,
            34,
            j < a - (addition ? 0 : b) ? "#93dfcf" : tan,
            ink,
            2,
          ) +
          (!addition && j >= a - b
            ? line(j * 20 + 11, 24, j * 20 + 29, 54, brick, 2)
            : ""),
      ),
    );
    return task(
      "Measure the wood and string",
      metric ? "centimeter story" : "inch story",
      addition
        ? `Put two pieces end to end. ${dist(2)} and ${dist(2)} make ${dist(4)}.`
        : `Cut ${dist(1)} off a piece that’s ${dist(4)} long. ${dist(3)} are left.`,
      number(
        ask,
        total,
        decoys(total, 20, 1, [addition ? a - b : a + b, a]),
        addition
          ? "Imagine laying the boards in a straight line with their ends touching. Count both lengths."
          : "Start with the whole string. Count back for the piece that’s gone.",
        `${a} ${addition ? "plus" : "minus"} ${b} is ${total}. The length is ${dist(total)}.`,
        {
          demo,
          slips: {
            1: addition
              ? "We need the length of both boards together."
              : "The string gets shorter when you cut a piece off.",
            2: "That’s the first length. What happens to it?",
          },
        },
      ),
    );
  }
  const ruler = i >= 11,
    tall = i === 10,
    build = i === 9 || tall;
  const n = pick(2, tall ? 8 : ruler ? 12 : 10);
  const model = tall
    ? svg(
        134,
        156,
        plank(31, 147 - 18 * n, 33, n * 18, teal) +
          row(n, (j) => box(71, 129 - j * 18, 18, 18, paper, ink, 2)) +
          line(16, 148, 105, 148),
      )
    : ruler
      ? svg(
          478,
          124,
          plank(20, 9, n * 36, 31, teal) +
            box(7, 44, 462, 75, tan, ink, 6) +
            row(
              13,
              (j) =>
                line(20 + j * 36, 45, 20 + j * 36, 75) +
                label(20 + j * 36, 98, j, 17) +
                (j < 12 ? line(38 + j * 36, 45, 38 + j * 36, 59, ink, 1) : ""),
            ) +
            label(236, 115, units, 14),
        )
      : svg(
          394,
          102,
          plank(8, 4, n * 37, 39, teal) +
            row(
              n,
              (j) =>
                box(
                  8 + j * 37,
                  50,
                  37,
                  37,
                  build ? paper : j % 2 ? "#b8eddc" : tan,
                  ink,
                  3,
                ) + (build ? "" : dot(26 + j * 37, 68, 4, teal)),
            ),
        );
  const coach = ruler
    ? "Start at zero. Count the spaces between long marks. Which mark is at the end?"
    : tall
      ? "Start at the floor. Put one cube on top of another. Stop at the top of the post."
      : "Start at one end. Fill each space once, with no gaps.";
  const question = ruler
    ? `How many ${units} long is this board?`
    : tall
      ? "Build a stack of cubes as tall as the post."
      : build
        ? "Make a row of cubes as long as the board."
        : "How many tiles long is this board?";
  const speak = ruler
    ? `The board starts at zero and ends at the ${n} mark.`
    : `One ${build ? "cube" : "tile"} fits in each space. Count ${Array.from({ length: n }, (_, j) => j + 1).join(", ")}.`;
  return task(
    "Measure the boards",
    ruler
      ? unit + " ruler"
      : tall
        ? "vertical cubes"
        : build
          ? "cube train"
          : "equal tiles",
    ruler
      ? `From zero to one is one ${unit}. Count the spaces, starting at zero.`
      : "One tile at each end and one in the middle make a length of three tiles.",
    number(
      question,
      n,
      decoys(n, 12, 1),
      coach,
      `${ruler ? "The board reaches the " + n + " mark." : "The spaces fit " + n + (build ? " cubes." : " tiles.")} It’s ${n} ${ruler ? units : build ? "cubes" : "tiles"} ${tall ? "tall" : "long"}.`,
      {
        model,
        say: speak,
        fill: build ? { capacity: 10, kind: "blocks" } : undefined,
        slips: {
          1: ruler
            ? "Check whether you counted both end marks. Count spaces instead."
            : "Check the last space. Each one needs a unit.",
          2: coach,
        },
      },
    ),
  );
}
// Minutes from twelve, on a 12-hour dial. At :30 the short hand
// rotates half a number onward, including across twelve.
function readTime(t: number) {
  const h = Math.floor(t / 60) % 12 || 12,
    m = t % 60;
  return {
    h,
    m,
    digits: h + (m ? ":30" : ":00"),
    words: m ? "half past " + sayNumber(h) : sayNumber(h) + " o’clock",
    hands: `The long hand points to ${m ? "six" : "twelve"}. The short hand ${m ? "is halfway between " + h + " and " + ((h % 12) + 1) : "points to " + h}.`,
  };
}
function dial(t: number) {
  const { m } = readTime(t);
  const at = (v: number, r: number) => [
    74 + r * Math.sin((Math.PI * v) / 6),
    74 - r * Math.cos((Math.PI * v) / 6),
  ];
  const hand = (f: number, r: number, c: string, w: number) => {
    const [x, y] = at(f, r);
    return line(74, 74, x, y, paper, w + 2) + line(74, 74, x, y, c, w);
  };
  return svg(
    148,
    148,
    dot(74, 74, 72, tan) +
      dot(74, 74, 67, paper) +
      row(12, (j) => {
        const [x, y] = at(j, 53);
        return label(x, y + 6, j || 12, 16);
      }) +
      hand(t / 60, 31, brick, 7) +
      hand(m / 5, 44, ink, 4) +
      dot(74, 74, 4, tan),
  );
}
function digital(t: number) {
  return svg(
    196,
    70,
    box(3, 3, 190, 64, ink, teal, 12, 4) +
      label(98, 48, readTime(t).digits, 39, "#d5ffdf"),
  );
}
const duo = (left: string, right: string) =>
  `<div style="display:flex;gap:1em;align-items:center;justify-content:center"><div style="max-width:45%">${left}</div><div style="max-width:45%">${right}</div></div>`;
function time(code: string, seed: number): FieldTask {
  const i = +code.slice(3),
    pick = turn(code, seed);
  const half = (i >= 4 && i <= 6) || ((i === 1 || i >= 7) && seed % 2 === 1);
  const t = pick(0, 11) * 60 + (half ? 30 : 0),
    r = readTime(t);
  const teach = half
    ? "Half past three is 3:30. The long hand points to six. The short hand is between three and four."
    : "At two o’clock the short hand points to two. The long hand points to twelve. Write 2:00.";
  if (i === 8) {
    const morning = seed % 2 === 0;
    const scenes = morning
      ? [
          ["get up for school", "6:30 a.m."],
          ["eat breakfast", "7:30 a.m."],
          ["walk to school", "8:00 a.m."],
          ["brush my teeth before school", "7:00 a.m."],
        ]
      : [
          ["eat dinner", "6:00 p.m."],
          ["put on pajamas", "7:30 p.m."],
          ["ride home from school", "3:30 p.m."],
          ["read a bedtime story", "8:00 p.m."],
        ];
    const [what, when] = scenes[pick(0, scenes.length - 1)];
    return task(
      "Plan the day",
      "daily routine",
      "I see the sun come up in the morning. That’s a.m.",
      step(
        `I ${what} in the ${morning ? "morning" : "afternoon or evening"}. Which time could it be?`,
        [
          when,
          when.replace(morning ? "a.m." : "p.m.", morning ? "p.m." : "a.m."),
          morning ? "10:00 p.m." : "5:00 a.m.",
        ],
        "We use a.m. for the morning before noon. We use p.m. for the afternoon and evening.",
        `${when} fits. I do that in the ${morning ? "morning" : "afternoon or evening"}.`,
      ),
    );
  }
  if (i === 9) {
    const early = pick(2, 16) * 30,
      late = early + pick(1, 5) * 30,
      swap = seed % 3 === 0;
    const earlier = seed % 2 === 0;
    const [a, b] = swap ? [late, early] : [early, late];
    const clock = (x: number, l: string) =>
      `<div style="text-align:center">${l}${dial(x)}</div>`;
    return task(
      "Compare the clocks",
      "clock comparison",
      "In the morning, 2:00 comes before 2:30. Half an hour has passed.",
      step(
        `Both clocks show times this morning. Which one shows the ${earlier ? "earlier" : "later"} time?`,
        earlier !== swap ? ["A", "B"] : ["B", "A"],
        "Find each hour with the short hand. For the same hour, half past comes later.",
        `Clock A shows ${readTime(a).digits}. Clock B shows ${readTime(b).digits}. ${readTime(early).digits} comes first.`,
        {
          model: duo(clock(a, "A"), clock(b, "B")),
          say: `A. ${readTime(a).hands} B. ${readTime(b).hands}`,
        },
      ),
    );
  }
  if (i === 10) {
    const start = pick(10, 18) * 30,
      delta = seed % 2 === 0 ? 30 : 60,
      end = start + delta;
    const duration = delta === 30 ? "half an hour" : "one hour";
    return task(
      "Plan the next stop",
      "elapsed time",
      "Half an hour after 2:30 is 3:00. That’s when the minute hand gets back to twelve.",
      step(
        `The gate closes at ${readTime(start).digits} this morning. It opens again ${duration} later. When does it open?`,
        [end, start, start + (delta === 30 ? 60 : 30)].map(
          (v) => readTime(v).digits,
        ),
        delta === 30
          ? "Move the long hand halfway around. Check where the short hand goes."
          : "Move the short hand ahead by one hour. The minutes stay the same.",
        `Start at ${readTime(start).digits}. After ${duration}, it’s ${readTime(end).digits}.`,
        {
          model: dial(start),
          demo: duo(dial(start), dial(end)),
          slips: {
            1: "That’s when the gate closes. We need the time it opens.",
            2:
              delta === 30
                ? "That’s a whole hour later. Move the minute hand just halfway."
                : "That’s only half an hour. Go halfway around again.",
          },
        },
      ),
    );
  }
  const choices = [t, (t + 60) % 720, (t + (half ? -30 : 30)) % 720];
  const opts = choices.map(readTime);
  const tip =
    "The short hand tells the hour. The long hand points to twelve at the hour and six at half past.";
  const mistakes = {
    1: half
      ? "The short hand is on its way to the next number. Use the hour it just passed."
      : "Check where the short hand points. It marks the hour.",
    2: "Check the long hand. At twelve it means zero minutes. At six it means thirty.",
  };
  const worked = `${r.hands} It’s ${r.words}. We write ${r.digits}.`;
  const q =
    i === 1
      ? step(
          "What time does this clock show?",
          opts.map((x) => x.words),
          "Read the hour before the dots. Thirty minutes is half an hour.",
          `${r.digits} means ${r.words}.`,
          {
            model: digital(t),
            say: r.digits,
            slips: {
              1: "Read the hour to the left of the dots.",
              2: "Check the minutes after the dots. Thirty minutes is half an hour.",
            },
          },
        )
      : i === 5 || ([2, 3, 4, 6].includes(i) && seed % 2 === 1)
        ? step(
            `Which clock shows ${i === 2 || i === 6 ? r.digits : r.words}?`,
            choices.map(dial),
            tip,
            worked,
            {
              labels: opts.map((x) => x.hands),
              slips: mistakes,
              demo: dial(t),
            },
          )
        : step(
            i === 7
              ? "Write the time. Use the hour, the two dots and the minutes."
              : "What time is it?",
            opts.map((x) => (i === 3 || i === 4 ? x.words : x.digits)),
            tip,
            worked,
            { model: dial(t), say: r.hands, slips: mistakes, demo: digital(t) },
          );
  return task(
    "Read the clock",
    i === 1
      ? "digital to words"
      : i === 7
        ? "write the time"
        : q.labels
          ? "match the dial"
          : half
            ? "half hour"
            : "hour",
    teach,
    i === 7 ? typed(q, [...digitTiles, ":"]) : q,
  );
}

function calendar(code: string, seed: number): FieldTask {
  const i = +code.slice(3),
    pick = turn(code, seed);
  const days = [
    "Sunday",
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
  ];
  const months =
    "January February March April May June July August September October November December".split(
      " ",
    );
  const seasons = ["spring", "summer", "fall", "winter"];
  if (i <= 3) {
    const names = [days, months, seasons][i - 1],
      title = ["day", "month", "season"][i - 1];
    const j = pick(0, names.length - 1),
      next = seed % 2 === 0;
    const before = names[(j + names.length - 1) % names.length],
      after = names[(j + 1) % names.length];
    const correct = next ? after : before;
    const example =
      i === 1
        ? "Friday comes right after Thursday. Thursday comes right before Friday."
        : i === 2
          ? "March comes right after February. February comes right before March."
          : "After summer comes fall. Summer comes just before fall.";
    return task(
      i === 1
        ? "Days of the week"
        : i === 2
          ? "Months of the year"
          : "Seasons of the year",
      title + " order",
      example,
      step(
        `Which ${title} comes right ${next ? "after" : "before"} ${names[j]}?`,
        [correct, next ? before : after, names[(j + 2) % names.length]],
        `Say the ${title}s in order. Listen for the one ${next ? "after" : "just before"} ${names[j]}.`,
        `The order is ${before}, ${names[j]}, ${after}. So ${correct} comes right ${next ? "after" : "before"} ${names[j]}.`,
        {
          slips: {
            1: `That’s the ${title} ${next ? "before" : "after"} ${names[j]}. Try going the other way.`,
            2: `Find the ${title} right next to ${names[j]}.`,
          },
        },
      ),
    );
  }
  const month = pick(0, 11),
    year = 2024 + pick(0, 6);
  const first = new Date(Date.UTC(year, month, 1)).getUTCDay();
  const len = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const day = pick(1, len),
    index = (day - 1 + first) % 7;
  const caption = `${months[month]} ${year}`;
  const display = (solved: boolean) =>
    svg(
      420,
      38 + Math.ceil((first + len) / 7) * 25,
      row(
        7,
        (k) =>
          box(
            60 * k + 1,
            1,
            58,
            29,
            solved && index === k ? teal : ink,
            ink,
            4,
          ) + label(60 * k + 30, 22, days[k].slice(0, 3), 18, paper),
      ) +
        row(len, (k) => {
          const x = ((k + first) % 7) * 60,
            y = 33 + Math.floor((k + first) / 7) * 25;
          const color =
            k + 1 === day
              ? tan
              : solved && (k + first) % 7 === index
                ? "#b2e6d6"
                : paper;
          return (
            box(x + 1, y, 58, 24, color, "#74899d", 3, 1) +
            label(x + 30, y + 19, k + 1, 18)
          );
        }),
    );
  return task(
    "Read a calendar",
    "monthly calendar",
    "If the first day of the month is Sunday, the eighth day is Sunday too. They’re in the same column.",
    step(
      `What day of the week is ${months[month]} ${day}, ${year}?`,
      [days[index], days[(index + 1) % 7], days[(index + 6) % 7]],
      "Find the date in gold. Follow its column straight up to the name of the day.",
      `${months[month]} ${day} is under ${days[index].slice(0, 3)}. That means it’s a ${days[index]}.`,
      {
        model: display(false),
        demo: display(true),
        say: `${caption} starts on ${days[first]}. Count by days to the date in the question.`,
        slips: {
          1: "That’s the next day of the week. Try the day before it.",
          2: "That’s the previous day of the week. Try the day after it.",
        },
      },
    ),
  );
}

export const make: Maker = (code, seed) => {
  const domain = code.split(".")[0];
  switch (domain) {
    case "A":
    case "B":
    case "C":
      return counting(code, seed);
    case "D":
    case "BB":
      return compare(code, seed);
    case "AA":
      return exchange(code, seed);
    case "CC":
      return byTen(code, seed);
    case "DD":
      return add(code, seed);
    case "EE":
      return measure(code, seed);
    case "FF":
      return time(code, seed);
    case "GG":
      return calendar(code, seed);
    default:
      throw new Error("Outside number trails: " + code);
  }
};

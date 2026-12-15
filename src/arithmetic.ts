/** Honeyhill to the tower. Every fact uses the same part-part-whole model.
 * In subtraction the first part is what remains and the second is removed.
 * Render points from these quantities, never from the answer choices.
 */
import type { FieldTask, Maker, Step } from "./fieldTask";

const minus = "−";
const numWords =
  "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty".split(
    " ",
  );
const sum = (a: number, b: number) => `${a} + ${b} = ${a + b}`;
const diff = (a: number, b: number) => `${a} − ${b} = ${a - b}`;
const fact = (a: number, b: number, sub: boolean) =>
  sub ? diff(a + b, b) : sum(a, b);
const plural = (n: number, s: string) => `${n} ${s}${n === 1 ? "" : "s"}`;
const uniq = <T>(items: T[]) => [...new Set(items)];
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
type Pair = [number, number];
function choosePair(
  n: number,
  limit: number,
  minPart: number,
  test: (a: number, b: number) => boolean = () => true,
): Pair {
  const pairs: Pair[] = [];
  for (let t = 2 * minPart; t <= limit; t++)
    for (let b = minPart; b <= t - minPart; b++)
      if (test(t - b, b)) pairs.push([t - b, b]);
  if (!pairs.length) throw Error("No matching pair");
  let stride = Math.max(1, Math.floor(pairs.length * 0.618));
  function gcd(x: number, y: number): number {
    return y ? gcd(y, x % y) : x;
  }
  while (gcd(pairs.length, stride) > 1) stride--;
  return pairs[(n * stride) % pairs.length];
}
function task(
  concept: string,
  form: string,
  example: string,
  ...steps: Step[]
): FieldTask {
  return { concept, form, example, steps };
}
function pick(
  ask: string,
  options: string[],
  coach: string,
  worked: string,
  more: Partial<Step> = {},
): Step {
  return { ask, options, coach, worked, key: 0, ...more };
}
function numberStep(
  ask: string,
  goal: number,
  coach: string,
  worked: string,
  more: Partial<Step> = {},
  traps: [number, string][] = [],
): Step {
  const nums = uniq([
    goal,
    ...traps.map((x) => x[0]),
    goal - 1,
    goal + 1,
    goal - 2,
    goal + 2,
    goal - 3,
    goal + 3,
  ])
    .filter((x) => x >= 0 && x <= 20)
    .slice(0, 4);
  const slips: Record<number, string> = {};
  nums.forEach((x, i) => {
    if (!i) return;
    const clue = traps.find((t) => t[0] === x)?.[1];
    if (clue) slips[i] = clue;
    else if (Math.abs(goal - x) === 1) slips[i] = `You're one away. ${coach}`;
  });
  return pick(ask, nums.map(String), coach, worked, { slips, ...more });
}
function build(s: Step, both = true) {
  const [a, op, b, equal, t] = s.options[0].split(" ");
  s.build = {
    size: 5,
    tiles: [
      ...uniq([a, b, t]).sort((x, y) => Number(x) - Number(y)),
      "+",
      minus,
      "=",
    ],
  };
  if (both && op === "+" && a !== b) s.accept = [`${b} + ${a} ${equal} ${t}`];
  return s;
}
function ink(line: string) {
  return `<div style="font-size:clamp(20px,3.4vw,32px);font-weight:800;line-height:1.3;color:#153650;text-align:center">${line}</div>`;
}
function art(
  w: number,
  h: number,
  content: string,
  label: string,
  small = false,
) {
  return `<svg role="img" aria-label="${label}" style="display:block;margin:2px auto;width:100%;max-width:${small ? 168 : 480}px;max-height:${small ? 72 : 140}px" viewBox="0 0 ${w} ${h}">${content}</svg>`;
}
function chip(
  x: number,
  y: number,
  second: boolean,
  cube: boolean,
  cut: boolean,
) {
  const fill = second ? "#ffb841" : "#2bb4ac";
  const piece = cube
    ? `<path d="M1 6L6 1H25V20L20 25H1Z" fill="${fill}"/><path d="M1 6H20V25M20 6L25 1" fill="none"/><path d="M4 9H16" stroke="#fff3dc"/>`
    : `<circle cx="13" cy="13" r="11" fill="${fill}"/><path d="M6 10Q8 5 13 6" stroke="#fff7d5" fill="none" stroke-width="3"/><path d="M9 17L13 12L17 17" fill="none" stroke="${second ? "#945013" : "#165a69"}" transform="rotate(${second ? 180 : 0},13,14)"/>`;
  return `<g transform="translate(${x},${y})" stroke="#193f59" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round">${piece}${cut ? '<path d="M2 2L24 24M2 24L24 2" stroke="white" stroke-width="6"/><path d="M2 2L24 24M2 24L24 2" stroke="#a52c34" stroke-width="3"/>' : ""}</g>`;
}
function collection(
  a: number,
  b: number,
  sub: boolean,
  cube = false,
  small = false,
  paired = false,
) {
  const label = sub
    ? `${a + b} in all, with ${b} crossed out`
    : `Two groups of ${a} and ${b}`;
  const tall = paired || a + b > 10;
  const space = cube ? 25 : 28;
  const columns = tall ? Math.max(a, b) : a + b;
  const two = tall && !sub;
  const separate = !sub && !two && !cube ? 11 : 0;
  const width = (two ? columns : Math.min(a + b, 10)) * space + separate + 8;
  let out = "";
  for (let i = 0; i < a + b; i++) {
    const second = i >= a;
    const col = two ? (second ? i - a : i) : i % 10;
    out += chip(
      3 + col * space + (second ? separate : 0),
      4 + 32 * (two ? Number(second) : Math.floor(i / 10)),
      !sub && second,
      cube,
      sub && second,
    );
  }
  return art(
    Math.max(width, small ? 84 : 160),
    tall ? 68 : 36,
    `<g transform="translate(${Math.max(0, ((small ? 84 : 160) - width) / 2)},0)">${out}</g>`,
    label,
    small,
  );
}
function frames(total: number, remove: number) {
  return art(
    326,
    68,
    range(20)
      .map((i) => {
        const x = (i % 5) * 31 + Math.floor(i / 10) * 166 + 2,
          y = Math.floor((i % 10) / 5) * 31 + 2;
        return `<rect x="${x}" y="${y}" width="31" height="31" rx="3" fill="#fff" stroke="#6d8794" stroke-width="1.7"/>${i < total ? chip(x + 2.5, y + 2.5, i > 9, false, i >= total - remove) : ""}`;
      })
      .join(""),
    `${total} counters on two ten frames, ${remove} crossed out`,
  );
}
function hops(start: number, end: number, cap: number, hide = false) {
  const lo = Math.max(0, Math.min(Math.min(start, end) - 1, cap - 10));
  const hi = Math.min(cap, Math.max(Math.max(start, end) + 1, lo + 10));
  const dir = end > start ? 1 : -1;
  const px = (n: number) => (n - lo) * 29 + 17;
  let g = `<path d="M7 36H${px(hi) + 10}" stroke="#315067" stroke-width="2"/>`;
  for (let i = lo; i <= hi; i++)
    g += `<circle cx="${px(i)}" cy="36" r="${i === start || i === end ? 5 : 3}" fill="${i === start ? "#ca5b13" : i === end ? "#08805e" : "#25476b"}"/><text x="${px(i)}" y="59" fill="#153650" font-weight="800" text-anchor="middle" font-size="16">${hide && i === end ? "?" : i}</text>`;
  for (let i = start; i !== end; i += dir)
    g += `<g transform="translate(${px(i)},0) scale(${dir},1)"><path d="M0 30Q15 -10 29 28M22 25L29 28L30 20" fill="none" stroke="#08786b" stroke-width="2.5" stroke-linecap="round"/></g>`;
  return art(
    px(hi) + 17,
    64,
    g,
    `From ${start}, ${plural(Math.abs(end - start), "jump")} ${dir < 0 ? "back" : "forward"}`,
  );
}
function other(a: number, b: number, sub: boolean) {
  // Three correct equations with different stories. Distractors change a quantity, never just exchange the addends.
  return [[a, b], [a - 1, b], sub ? [a + 1, b - 1] : [a, b - 2]].map(([x, y]) =>
    fact(x, y, sub),
  );
}
function equation(
  a: number,
  b: number,
  sub: boolean,
  ask: string,
  model: string,
  write = false,
  say = "",
) {
  const t = a + b;
  const hint = sub
    ? "Start with the whole group. Take away the part that left."
    : "Use a plus sign to join the two groups. The total goes after the equal sign.";
  const explain = sub
    ? `Start with ${t}. Take away ${b}. That leaves ${a}.`
    : `Put ${a} and ${b} together. You get ${t}.`;
  const s = pick(
    ask,
    other(a, b, sub),
    hint,
    `${explain} ${fact(a, b, sub)}.`,
    {
      model,
      say,
      slips: {
        1: sub
          ? "Check how many there were at first. Count the ones that left, too."
          : "Count the first group again.",
        2: sub ? "Check how many went away." : "Count the second group again.",
      },
      demo: collection(a, b, sub),
    },
  );
  return write ? build(s) : s;
}
function matchPicture(
  a: number,
  b: number,
  sub: boolean,
  cube: boolean,
  ask: string,
  model = "",
) {
  const pairs = [
    [a, b],
    [a - 1, b],
    [a, b - 1],
  ];
  const labels = pairs.map(([x, y]) =>
    sub ? `${x + y} with ${y} crossed out` : `Groups of ${x} and ${y}`,
  );
  return pick(
    ask,
    pairs.map(([x, y]) => collection(x, y, sub, cube, true)),
    sub
      ? "Count every piece first. Then check how many have a cross."
      : "Check the size of each group before you count them all.",
    sub
      ? `Find ${a + b} pieces with ${b} crossed out. That leaves ${a}.`
      : `Find a group of ${a} and a group of ${b}. Together they make ${a + b}.`,
    {
      labels,
      model,
      slips: {
        1: sub
          ? "Check how many pieces there are in all."
          : "Look again at the first group.",
        2: sub ? "Check the number of crosses." : "Check the second group.",
      },
    },
  );
}
function calc(
  a: number,
  b: number,
  sub: boolean,
  ask: string,
  model: string,
  more: Partial<Step> = {},
) {
  const t = a + b;
  const step = numberStep(
    ask,
    sub ? a : t,
    sub
      ? `Start at ${t}. Count back ${plural(b, "step")}.`
      : b === 0 || a === 0
        ? "Adding zero leaves the other number the same."
        : `Start at ${Math.max(a, b)}. Count on ${plural(Math.min(a, b), "step")}.`,
    sub ? `${t} take away ${b} leaves ${a}.` : `${a} plus ${b} makes ${t}.`,
    { model, demo: collection(a, b, sub), ...more },
    sub
      ? [
          [t, "That’s how many you started with. Take away the second number."],
          [b, "That’s how many you took away. Count what’s left."],
          [t + b, "You joined the groups. Try taking away instead."],
        ]
      : [
          [a, "That’s just the first group. Add the second one, too."],
          [b, "That’s just the second group. Count both groups."],
          [
            Math.abs(a - b),
            "That’s how far apart they are. Here you want the total.",
          ],
        ],
  );
  return step;
}
function factStep(a: number, b: number, sub: boolean) {
  const expr = sub ? `${a + b} − ${b}` : `${a} + ${b}`;
  return calc(a, b, sub, `What’s ${expr}?`, ink(expr + " = ?"));
}
function pairExample(t: number, sub: boolean) {
  const x = t === 7 ? 6 : 4;
  return sub
    ? `I have ${x + 3} beads. I put 3 away. I have ${x} left. ${diff(x + 3, 3)}.`
    : `I put 3 beads with ${x} more. Now I have ${x + 3}. ${sum(3, x)}.`;
}

function pictures(c: string, i: number, n: number, cap: number) {
  const sub = c === "I" || c === "S";
  const line =
    (c === "E" && i === 6) || (c === "I" && i === 7) || c === "P" || c === "S";
  const [a, b] = choosePair(
    n,
    cap,
    2,
    (a, b) => a + b > cap - 10 && (!line || b <= 7),
  );
  const t = a + b;
  const example = pairExample(t, sub);
  if (line) {
    const start = sub ? t : a,
      end = sub ? a : t;
    const words = `Start at ${start}. Jump ${sub ? "back" : "forward"} ${plural(b, "time")}.`;
    return task(
      "Follow the jumps",
      "number line",
      sub
        ? "I start at 3 and jump back twice. I land on 1."
        : "I start at 1 and jump forward twice. I land on 3.",
      equation(
        a,
        b,
        sub,
        "Which number sentence shows these jumps?",
        hops(start, end, cap),
        false,
        words,
      ),
    );
  }
  if (i === 3)
    return task(
      "Find the picture",
      "match a model",
      example,
      matchPicture(
        a,
        b,
        sub,
        n % 2 === 0,
        `Which picture shows ${fact(a, b, sub)}?`,
        ink(fact(a, b, sub)),
      ),
    );
  if ((c === "E" && i === 7) || (c === "I" && i === 8)) {
    const txt = `${numWords[sub ? t : a]} ${sub ? "minus" : "plus"} ${numWords[b]} equals ${numWords[sub ? a : t]}.`;
    return task(
      "Words and numbers",
      "spoken equation",
      example,
      equation(
        a,
        b,
        sub,
        `${txt[0].toUpperCase() + txt.slice(1)} Write that with numbers and signs.`,
        "",
        true,
      ),
    );
  }
  const cubes = i === 1 || (sub && i === 5);
  const tip = sub
    ? "Count the ones without a cross."
    : "Count both groups together.";
  const pic = collection(a, b, sub, cubes);
  const thing = cubes ? "blocks" : "buttons";
  const say = sub
    ? `${t} ${thing}, with ${b} crossed out.`
    : `Two groups of ${thing}. There are ${a} in the first group and ${b} in the second.`;
  const write = i === (sub ? 6 : 5);
  const action = write
    ? (sub ? "Write a subtraction" : "Write an addition") +
      " sentence for this picture."
    : "Which number sentence matches this picture?";
  return task(
    sub ? "Take some away" : "Put them together",
    cubes ? "cubes" : "picture",
    example,
    i <= 2
      ? calc(
          a,
          b,
          sub,
          sub
            ? `Crossed-out ${thing} are gone. How many are left?`
            : `How many ${thing} are there altogether?`,
          pic,
          { coach: tip, say },
        )
      : equation(
          a,
          b,
          sub,
          sub ? "The crosses show what went away. " + action : action,
          pic,
          write,
          say,
        ),
  );
}
function count(c: string, i: number, n: number, cap: number) {
  const sub = c === "J" || c === "S";
  const on = (c === "J" && i === 2) || (c === "S" && i === 9);
  const [a, b] = choosePair(
    n,
    cap,
    2,
    (x, y) => x + y > cap - 10 && (on ? x <= 6 && y > x : y <= 5 && x >= y),
  );
  const t = a + b;
  const start = sub ? (on ? b : t) : a,
    end = sub ? (on ? t : a) : t;
  const first = start + (end > start ? 1 : -1);
  const ask = on
    ? `What’s ${t} minus ${b}? Count up from ${b} to ${t}. How many jumps does it take?`
    : `Start at ${start}. Count ${sub ? "back" : "on"} ${plural(b, "step")}. Where do you land?`;
  const expr = sub ? `${t} − ${b} = ?` : `${a} + ${b} = ?`;
  const tip = `Your first step lands on ${first}. ${on ? "Count the jumps, not the number you land on." : "Count once for each jump."}`;
  const worked = `${start}… ${range(Math.abs(end - start))
    .map((k) => start + (k + 1) * (end > start ? 1 : -1))
    .join(", ")}. ${on ? `That’s ${a} jumps. ` : ""}${fact(a, b, sub)}.`;
  return task(
    sub && !on ? "Count back" : "Count on",
    n % 2 ? "number line" : "counting strategy",
    on
      ? "To find 3 minus 2, count 3. That’s one jump."
      : sub
        ? "To find 3 minus 2, count back. Start at 3, then say 2, 1."
        : "To find 1 plus 2, start at 1, then say 2, 3.",
    numberStep(
      ask,
      sub ? a : t,
      tip,
      worked,
      {
        model: ink(expr) + (n % 2 ? hops(start, end, cap, !on) : ""),
        demo: hops(start, end, cap),
      },
      [
        [
          on ? t : start,
          on
            ? "That’s where you landed. Count how many jumps you made."
            : "That’s your starting point. Take the first step.",
        ],
      ],
    ),
  );
}
function relations(c: string, i: number, n: number, cap: number) {
  const [a, b] = choosePair(n, cap, 2, (x, y) => x !== y && x + y > cap - 10);
  const t = a + b;
  if (c === "F" || c === "P") {
    const order = c === "F";
    const ex =
      t === 5
        ? "6 plus 2 is 8. Switch them and 2 plus 6 is still 8."
        : "2 plus 3 is 5. Switch them and 3 plus 2 is still 5.";
    return task(
      "Switch the groups",
      "related addition facts",
      ex,
      numberStep(
        order
          ? `${a} + ${b} makes ${t}. What’s ${b} + ${a}?`
          : `Switch the two parts in ${a} + ${b}. Which number is missing?`,
        order ? t : a,
        "Trade places with the two parts. You still have the same total.",
        `${sum(a, b)}. When the parts switch places, ${sum(b, a)}.`,
        {
          model: ink(
            `${sum(a, b)}<br>${b} + ${order ? `${a} = ?` : `? = ${t}`}`,
          ),
          demo: collection(a, b, false) + collection(b, a, false),
        },
      ),
    );
  }
  if (c === "S" && i === 1) {
    return task(
      "Two ways to subtract",
      "related subtraction facts",
      t === 7
        ? "9 minus 4 is 5, so 9 minus 5 is 4."
        : "7 minus 2 is 5, so 7 minus 5 is 2.",
      numberStep(
        `${t} minus ${a} is ${b}. What’s ${t} minus ${b}?`,
        a,
        "Keep the total. Take away the other part this time.",
        `The two parts are ${a} and ${b}. If you take away ${b}, you have ${a} left.`,
        {
          model: ink(`${diff(t, a)}<br>${t} − ${b} = ?`),
          demo: collection(a, b, true),
        },
      ),
    );
  }
  const useAdd = (c === "J" && i === 4) || (c === "S" && i === 8);
  const aFact = sum(b, a),
    sFact = diff(t, b);
  const lesson = task(
    c === "M" ? "Fact families" : "Use what you know",
    "related facts",
    t === 6 ? "2 + 3 = 5, so 5 − 2 = 3." : "2 + 4 = 6, so 6 − 2 = 4.",
    useAdd
      ? numberStep(
          `Let’s use addition to find ${t} minus ${b}. What goes with ${b} to make ${t}?`,
          a,
          `Count from ${b} to ${t}. How many jumps did you make?`,
          `${aFact}. That means ${sFact}.`,
          {
            model: ink(`${t} − ${b} = ?<br>${b} + ? = ${t}`),
            demo: hops(b, t, cap),
          },
        )
      : pick(
          `Which subtraction sentence uses the same three numbers as ${aFact}?`,
          [sFact, diff(t - 1, b), diff(t - 1, b - 1)],
          "Start with the total. Take away one part to get the other part.",
          `Start with ${t}. Take away ${b} and you get ${a}. ${sFact}.`,
          { model: ink(aFact), demo: collection(a, b, true) },
        ),
  );
  if (c === "M")
    lesson.steps.push(
      numberStep(
        `Now take the other part away. What’s ${t} minus ${a}?`,
        b,
        "Use the same three numbers. Which one is missing?",
        `${sFact}. You can also write ${diff(t, a)}.`,
        { model: ink(`${sFact}<br>${t} − ${a} = ?`) },
      ),
    );
  return lesson;
}
function fixed(c: string, i: number, n: number, cap: number) {
  const sub = c === "T" || c === "I" || (c === "M" && n % 2 === 0);
  const operand = c === "Q" || c === "T" ? i % 11 : 0;
  const b = c === "I" && n % 2 === 0 ? 1 + (Math.floor(n / 2) % 10) : operand;
  const a =
    c === "I" && b
      ? 0
      : 1 +
        (((c === "I" || c === "M" ? Math.floor(n / 2) : n) * 23) % (cap - b));
  const step = factStep(a, b, sub);
  if (!b || !a) {
    step.coach = b
      ? "You took every piece away. Is anything left?"
      : sub
        ? "Taking away zero leaves everything where it was."
        : "Adding zero leaves the group the same size.";
    step.worked = b
      ? `You took all ${b} away. That leaves zero.`
      : `${a} stays the same. ${fact(a, b, sub)}.`;
  }
  const example =
    b && c === "I"
      ? b === 5
        ? "2 minus 2 leaves zero."
        : "5 minus 5 leaves zero."
      : b
        ? sub
          ? `If I take ${b} away from ${b}, nothing is left.`
          : `If I add ${b} to zero, I get ${b}.`
        : `${a === 6 ? 4 : 6} ${sub ? "minus" : "plus"} zero is still ${a === 6 ? 4 : 6}.`;
  return task(
    c === "I"
      ? "Take none or all"
      : b
        ? `${sub ? "Subtract" : "Add"} ${b}`
        : "Zero",
    "number sentence",
    example,
    step,
  );
}
function factSort(c: string, n: number, cap: number) {
  const [a, b] = choosePair(
    n,
    cap,
    2,
    (x, y) => x >= 3 && y >= 3 && x + y < cap && x + y > cap - 10,
  );
  const sub = c === "T";
  const low = sub ? a : a + b - 1,
    high = low + 1;
  const minusOf = (x: number) => `${x + b} − ${b}`;
  const plusOf = (x: number) => `${x - 2} + 2`;
  const row = (value: number, expr: string, op: boolean) =>
    pick(
      `Which box does ${expr} go in?`,
      [value, low === value ? high : low].map(String),
      op
        ? "Count back to see which number you reach."
        : "Add the two numbers. Find the box with that total.",
      `${expr} = ${value}. Put it in the box marked ${value}.`,
      { model: ink(expr) },
    );
  const v = n % 2 ? high : low,
    u = v === low ? high : low;
  const one = sub ? minusOf(v) : plusOf(v);
  const two = c === "M" ? `${u + 1} − 1` : sub ? minusOf(u) : plusOf(u);
  const w = n % 3 ? u : v;
  const three = sub ? `${w + 1} − 1` : `${w - 1} + 1`;
  // Keep mixed problems within 10 even when the larger bin is selected.
  return task(
    "Sort the cards",
    "sort facts",
    "3 + 1 and 5 − 1 both belong in the box marked 4.",
    row(v, one, sub),
    row(u, two, c !== "Q"),
    row(w, three, sub),
  );
}
function combos(c: string, i: number, n: number, cap: number) {
  const sub = c === "K" || c === "T" || (c === "V" && n % 2 === 1);
  const [a, b] = choosePair(
    n,
    cap,
    2,
    (x, y) => x >= 3 && x + y > cap - 10 && x + y < cap,
  );
  const t = a + b;
  const goal = sub ? a : t;
  const example = sub
    ? "I want 2. I can take 1 away from 3, or 2 away from 4."
    : "I want 4. I can join 1 and 3, or 2 and 2.";
  const initial = sub ? `${t} − ${b}` : `${a} + ${b}`;
  if ((c === "G" && i === 2) || (c === "K" && i === 4)) {
    const first = sub
      ? `Start with ${t}. Take away ${b}. How many are left?`
      : `Split ${t} into two piles. Put ${b} in one pile. How many go in the other?`;
    const task1 = calc(
      a,
      b,
      true,
      first,
      sub ? ink(`${t} − ${b} = ?`) : ink(`${b} + ? = ${t}`),
      {
        demo: collection(b, a, false),
        coach: `Start with ${t} and set ${b} aside. Count the rest.`,
      },
    );
    const part = a === b + 1 ? b - 1 : b + 1;
    const ask2 = sub
      ? `Go back to ${t}. This time, take away ${part}. How many are left?`
      : `Split ${t} again. Put ${part} in one pile. Build the other pile.`;
    const next = numberStep(
      ask2,
      t - part,
      `Count on from ${part} to ${t}. Count the jumps.`,
      sub
        ? `${diff(t, part)}. You have ${t - part} left.`
        : `${part} and ${t - part} make ${t}.`,
      {
        model: ink(sub ? `${t} − ${part} = ?` : `${part} + ? = ${t}`),
        demo: collection(part, t - part, false),
      },
    );
    if (!sub) next.fill = { capacity: t, kind: "blocks" };
    return task(
      sub ? "Take a different amount" : "Split a group",
      "decompose",
      sub
        ? "Start with 4. Take 1 away and 3 are left. Take 2 from 4 instead and 2 are left."
        : example,
      task1,
      next,
    );
  }
  const alt = (c === "K" && i === 3) || (c === "G" && i === 4);
  const good = sub
    ? alt
      ? `${t + 1} − ${b + 1}`
      : initial
    : alt
      ? `${a + 1} + ${b - 1}`
      : initial;
  const choices = [
    good,
    sub ? `${t} − ${b - 1}` : `${a} + ${b - 1}`,
    sub ? `${t} − ${b + 1}` : `${a} + ${b + 1}`,
  ];
  if (c === "V") choices[2] = sub ? `${a} + 1` : `${t} − 1`;
  return task(
    "Find a match",
    "expression",
    example,
    pick(
      alt
        ? `${initial} makes ${goal}. Which one also makes ${goal}?`
        : `Which one makes ${goal}?`,
      choices,
      c === "V"
        ? "Check the sign on each card. Add or subtract, then compare."
        : sub
          ? "Start with the first number on each card. Count back by the second."
          : "Count on from the first number on each card.",
      `${good} = ${goal}.`,
      { model: ink(`? = ${goal}`) },
    ),
  );
}

function doubles(c: string, i: number, n: number) {
  const sub = c === "S",
    near = c === "P" && i >= 7;
  const down = i === 8 || (i === 9 && n % 2 === 0);
  const a = near ? 2 + (n % 8) : 1 + (n % 10);
  const b = a + (near ? (down ? -1 : 1) : 0);
  const t = a + b;
  const example =
    a === 3
      ? "Double 4. Put 4 with 4 to get 8."
      : "Double 3. Put 3 with 3 to get 6.";
  if (sub)
    return task(
      "Take away half",
      "subtract doubles",
      a === 3
        ? "8 is double 4. Take 4 away and 4 are left."
        : "6 is double 3. Take 3 away and 3 are left.",
      calc(a, a, true, `What’s ${t} minus ${a}?`, ink(`${t} − ${a} = ?`), {
        coach: `Think of two equal groups that make ${t}. If you take one group away, what’s left?`,
        worked: `${a} and ${a} make ${t}. Take ${a} away and ${a} are left.`,
        demo: collection(a, a, false, false, false, true),
      }),
    );
  if (i === 6)
    return task(
      "Find the missing double",
      "missing addend",
      example,
      numberStep(
        `Both parts are the same. What goes with ${a} to make ${t}?`,
        a,
        "A double has two equal groups. Look at the group you already know.",
        `${a} plus another ${a} makes ${t}.`,
        {
          model: ink(`${a} + ? = ${t}`),
          demo: collection(a, a, false, false, false, true),
        },
      ),
    );
  const step = calc(
    a,
    a,
    false,
    near
      ? `First, double ${a}. What’s ${a} plus ${a}?`
      : `What’s ${a} plus ${a}?`,
    ink(`${a} + ${a} = ?`) +
      (i === 4 ? collection(a, a, false, false, false, true) : ""),
    {
      coach: `Start at ${a}. Count on ${plural(a, "step")}.`,
      demo: collection(a, a, false, false, false, true),
    },
  );
  if (!near)
    return task(
      "Double it",
      i === 4 ? "two rows" : "number sentence",
      example,
      step,
    );
  const dir = down ? "less" : "more";
  const relation = `${b} is one ${dir} than ${a}.`;
  const double = a === 4 ? 3 : 4;
  return task(
    "One away from a double",
    "near doubles",
    `Double ${double} is ${double * 2}. So ${double} + ${double + (down ? -1 : 1)} is one ${dir}. That’s ${double * 2 + (down ? -1 : 1)}.`,
    step,
    numberStep(
      `Now find ${a} plus ${b}.`,
      t,
      `${relation} Start with the double. Go one step ${down ? "back" : "forward"}.`,
      `${relation} One ${dir} than ${2 * a} is ${t}. ${sum(a, b)}.`,
      {
        model: ink(`${sum(a, a)}<br>${a} + ${b} = ?`),
        demo: collection(a, b, false, false, false, true),
      },
      [
        [2 * a, `That’s the double. ${relation}`],
        [2 * a + (down ? 1 : -1), `Check which way to go. ${relation}`],
      ],
    ),
  );
}
function three(code: string, n: number) {
  const ten = code === "P.13",
    double = code === "P.10",
    story = code === "R.4";
  const [a, b] = double
    ? [2 + (n % 7), 2 + (n % 7)]
    : ten
      ? [2 + (n % 7), 8 - (n % 7)]
      : choosePair(n, 15, 2, (a, b) => a + b >= 8);
  const left = 20 - a - b;
  let extra = 2 + (Math.floor(n / 5) % (left - 1));
  if (ten && [a, b].includes(extra)) extra = 9;
  const pair = `${a} + ${b}`,
    sum3 = a + b + extra;
  const expr = n % 2 ? `${a} + ${extra} + ${b}` : `${extra} + ${a} + ${b}`;
  const ask = `Nell baked ${a} rolls. Pip baked ${b}. Tess baked ${extra}. How many rolls did they bake altogether?`;
  const what = double
    ? "Find the double"
    : ten
      ? "Make ten first"
      : "Add three groups";
  const ex = double
    ? "3 + 1 + 3. I double 3 to get 6. One more makes 7."
    : ten
      ? "9 + 1 + 2. I join 9 and 1 to get 10. Two more make 12."
      : "2 + 3 + 1. First I make 5. Then I add 1 to get 6.";
  if (double || ten) {
    const step = ten
      ? pick(
          `Which two numbers in ${expr} make ten?`,
          [pair, `${a} + ${extra}`, ...(a === b ? [] : [`${extra} + ${b}`])],
          "Pick one number. Count up to ten. Is the number of steps one of the other numbers?",
          `${sum(a, b)}. Keep ${extra} for the next step.`,
          { model: ink(expr) },
        )
      : numberStep(
          `Look at ${expr}. Add the two numbers that are the same. What do you get?`,
          a + b,
          "Find the number that comes up twice. Double it first.",
          `${sum(a, b)}. You still need to add ${extra}.`,
          { model: ink(expr), demo: collection(a, b, false) },
        );
    return task(
      what,
      "regroup three addends",
      ex,
      step,
      calc(
        a + b,
        extra,
        false,
        `Now add ${extra} to ${a + b}. What’s the total?`,
        ink(`${expr}<br>${a + b} + ${extra} = ?`),
      ),
    );
  }
  return task(
    what,
    story ? "story" : "three addends",
    ex,
    numberStep(
      story ? ask : `What’s ${expr}?`,
      sum3,
      `Join ${a} and ${b} first. Then count on ${extra} more.`,
      `${sum(a, b)}. Then ${sum(a + b, extra)}. ${story ? `They baked ${sum3} rolls.` : ""}`,
      {
        model: story ? "" : ink(expr + " = ?"),
        demo: ink(`(${a} + ${b}) + ${extra}`) + collection(a + b, extra, false),
      },
      [
        [a + b, `You still need to add ${extra}.`],
        [a + extra, `Remember the group of ${b}.`],
        [b + extra, `Remember the group of ${a}.`],
      ],
    ),
  );
}
function tenSubtract(i: number, n: number) {
  if (i === 5) {
    const num = 1 + (Math.floor(n / 2) % 10);
    const [a, b] = n % 2 ? [10, num] : [10 - num, num];
    const lesson = factStep(a, b, true);
    lesson.coach =
      n % 2
        ? "Look at the ones above ten. Take just those away."
        : "Start with a full ten frame. Cross out the second number.";
    lesson.demo = frames(a + b, b);
    return task(
      "Subtract with ten",
      "number sentence",
      n % 2
        ? num === 4
          ? "12 minus 2 leaves 10."
          : "14 minus 4 leaves 10."
        : num === 2
          ? "10 minus 3 leaves 7."
          : "10 minus 2 leaves 8.",
      lesson,
    );
  }
  // a+b is above ten. Both a and b are below ten.
  const [a, b] = choosePair(n, 18, 2, (x, y) => x + y > 10 && x < 10 && y < 10);
  const t = a + b,
    ones = t - 10;
  const expr = ink(`${t} − ${b} = ?`);
  if (i === 10) {
    return task(
      "Count up through ten",
      "counting on",
      t === 11
        ? "From 9 to 12, go 1 step to ten, then 2 more. That’s 3 steps."
        : "From 9 to 11, go 1 step to ten, then 1 more. That’s 2 steps.",
      numberStep(
        `We need ${t} minus ${b}. Start at ${b}. How many steps get you to ten?`,
        10 - b,
        "Say the number after your starting number. That’s your first step.",
        `Count up from ${b} to ten. That takes ${plural(10 - b, "step")}.`,
        { model: expr, demo: hops(b, 10, 20) },
      ),
      numberStep(
        `Now go from ten to ${t}. How many more steps is that?`,
        ones,
        "Which part of the number tells you how many ones come after ten?",
        `Ten plus ${ones} makes ${t}.`,
        { model: expr, demo: hops(10, t, 20) },
      ),
      numberStep(
        `How many steps did you take from ${b} to ${t} altogether?`,
        a,
        "Add the steps before ten to the steps after ten.",
        `${sum(10 - b, ones)}. You took ${a} steps. So ${diff(t, b)}.`,
        { model: expr + ink(`${10 - b} + ${ones} = ?`), demo: hops(b, t, 20) },
      ),
    );
  }
  const show = i === 6;
  return task(
    "Stop at ten",
    show ? "ten frames" : "break apart to subtract",
    t === 12
      ? "11 minus 3. Take away 1 to get to ten, then take away 2. You have 8 left."
      : "12 minus 5. Take away 2 to get to ten, then take away 3. You have 7 left.",
    numberStep(
      `Let’s find ${t} minus ${b}. How many do you take away from ${t} to get to ten first?`,
      ones,
      "Leave one full group of ten. Count what’s outside it.",
      `${diff(t, ones)}.`,
      { model: expr + (show ? frames(t, 0) : ""), demo: frames(t, ones) },
      [[b, "You want to stop at ten first."]],
    ),
    numberStep(
      `You’ve taken away ${ones} so far. How many more do you need to take away to remove ${b} in all?`,
      b - ones,
      `Split ${b} into two parts. You already used ${ones}.`,
      `${sum(ones, b - ones)}. Take away ${b - ones} more.`,
      {
        model: ink(`${ones} + ? = ${b}`) + (show ? frames(t, ones) : ""),
        demo: collection(ones, b - ones, false),
      },
    ),
    numberStep(
      `You have ten left. Take away ${b - ones} more. How many are left now?`,
      a,
      "Count back from ten.",
      `${diff(10, b - ones)}. So ${diff(t, b)}.`,
      { model: expr + (show ? frames(t, b) : ""), demo: frames(t, b) },
      [[10, "Ten was your first stop. Finish taking away the second part."]],
    ),
  );
}
function balance(i: number, n: number) {
  const cap = i <= 2 ? 10 : 20;
  const [a, b] = choosePair(
    n,
    cap,
    2,
    (x, y) => x + y > cap - 10 && x + y < cap,
  );
  const t = a + b;
  const sub = i === 5 || i === 6 || (![3, 4].includes(i) && n % 2 === 0);
  const left = sub ? `${t} − ${b}` : `${a} + ${b}`;
  const ans = sub ? a : t;
  const ex =
    t === 5
      ? "7 − 3 = 4 is true. Both sides are 4."
      : "2 + 3 = 5 is true. Both sides are 5.";
  if ([2, 8].includes(i)) {
    const [start, amount] = [sub ? t : a, b];
    const choices = [sub ? minus : "+", sub ? "+" : minus];
    return task(
      "Choose the sign",
      "operation",
      ex,
      pick(
        `Which sign goes between ${start} and ${amount} to make this true?`,
        choices,
        "Look at the answer. Is it bigger or smaller than the first number?",
        `${ans} is ${sub ? "smaller" : "bigger"} than ${start}. Use ${sub ? "minus" : "plus"}. ${fact(a, b, sub)}.`,
        {
          model: ink(`${start} □ ${amount} = ${ans}`),
          say: `${start}, blank, ${amount} equals ${ans}.`,
          demo: collection(a, b, sub),
        },
      ),
    );
  }
  const rhs = (x: number) =>
    i === 7 || i === 1 ? (sub ? `${x - 1} + 1` : `${x + 1} − 1`) : String(x);
  const eq = `${left} = ${rhs(ans)}`;
  const wrong1 = `${left} = ${rhs(ans - 1)}`;
  const wrong2 = `${sub ? `${t} − ${b - 1}` : `${a} + ${b + 1}`} = ${rhs(ans)}`;
  const tip =
    "Check each side. The equal sign means they must have the same value.";
  if (i === 3 || i === 5) {
    const yes = n % 2 === 0;
    const check = yes ? eq : n % 4 === 1 ? wrong1 : wrong2;
    return task(
      "Check both sides",
      "true or false",
      ex,
      pick(
        `Is ${check} true or false?`,
        yes ? ["True", "False"] : ["False", "True"],
        tip,
        yes
          ? `It’s true. Both sides equal ${ans}.`
          : `It’s false. The left side is ${ans + Number(n % 4 === 3)}. The right side is ${ans - Number(n % 4 === 1)}.`,
        { model: ink(check) },
      ),
    );
  }
  return task(
    "Find a true sentence",
    "equality",
    ex,
    pick(
      "Which number sentence is true?",
      [eq, wrong1, wrong2],
      tip,
      `${eq}. Both sides equal ${ans}.`,
      {
        slips: {
          1: `The left side gives ${ans}. Check the right side again.`,
          2: `Check the left side again. The right side gives ${ans}.`,
        },
      },
    ),
  );
}
function missing(i: number, n: number) {
  const cap = i < 3 ? 10 : 20;
  const sub = i === 2 || i === 4 || (i >= 5 && n % 2 === 0);
  const [a, b] = choosePair(
    n,
    cap,
    2,
    (x, y) => x + y > cap - 10 && x + y < cap && x >= 3,
  );
  const t = a + b;
  const first = n % 4 < 2;
  const left = `${first ? "?" : sub ? t : a} ${sub ? minus : "+"} ${first ? b : "?"}`;
  const rhs =
    i === 6 ? (sub ? `${a - 2} + 2` : `${t + 1} − 1`) : String(sub ? a : t);
  const key = first ? (sub ? t : a) : b;
  const cue =
    sub && first
      ? "Add the two parts to find how many there were at first."
      : sub
        ? "Count up from the answer to the starting number. Count the steps."
        : "Count up from the part you know to the total. Count the steps.";
  const model = ink(`${left} = ${rhs}`);
  const worked = `${i === 6 ? `The right side equals ${sub ? a : t}. ` : ""}${fact(a, b, sub)}. The missing number is ${key}.`;
  const spoken = left.replace("?", "blank");
  return task(
    "Find the missing number",
    i === 6 ? "balance both sides" : "missing part",
    pairExample(t, sub),
    numberStep(
      `What number is missing? ${spoken} equals ${rhs}.`,
      key,
      (i === 6 ? "Work out the right side first. " : "") + cue,
      worked,
      { model, demo: collection(a, b, sub) },
    ),
  );
}

// Every story describes a start, a change and a result, or two parts of a whole.
// Comparison language is separate so that "more" doesn't automatically mean add.
const themes: Record<string, string[]> = {
  H: ["honey jar", "honey cake", "honey pot"],
  L: ["corn cob", "seed bag", "pumpkin"],
  O: ["pear", "apple", "berry tart"],
  R: ["roll", "loaf of bread", "cookie"],
  U: ["stone", "shell", "pebble"],
  X: ["ticket", "parcel", "map"],
};
const people = ["Tess", "Pip", "Mara", "Nell"];
const more = (a: number, b: number) => `${a} is ${a - b} more than ${b}.`;
function compare(c: string, i: number, n: number, cap: number) {
  const [a, b] = choosePair(n, cap, 2, (x, y) => x + y > cap - 10 && x !== y);
  // a is the smaller set, b the difference, t the larger set.
  const t = a + b;
  const who = people[n % 4],
    friend = people[(n + 1) % 4];
  const thing = (
    cap === 10 ? ["pears", "apples", "plums"] : ["tickets", "coins", "parcels"]
  )[n % 3];
  const write = (c === "W" && i === 6) || c === "X";
  const sentence = (c === "N" && [2, 4, 6].includes(i)) || write;
  const which =
    c === "N"
      ? i === 7
        ? 1
        : i === 8
          ? 2
          : i === 9
            ? n % 3
            : 0
      : c === "W"
        ? i === 2
          ? 1
          : i === 3
            ? 2
            : i === 1
              ? 0
              : i === 4
                ? n % 2
                : i === 5
                  ? 2 - (n % 2)
                  : n % 3
        : n % 3;
  const fewer = c === "N" && i <= 4 ? i >= 3 : Math.floor(n / 3) % 2 === 0;
  const sub = which !== 1;
  const gap = which === 0;
  const value = gap ? b : which === 1 ? t : a;
  const short = gap ? b : a,
    change = gap ? a : b;
  const base =
    which === 0
      ? `${who} has ${t} ${thing}. ${friend} has ${a}.`
      : which === 1
        ? `${friend} has ${a} ${thing}. ${fewer ? `That’s ${b} fewer than ${who} has.` : `${who} has ${b} more than ${friend}.`}`
        : `${who} has ${t} ${thing}. ${fewer ? `${friend} has ${b} fewer than ${who}.` : `That’s ${b} more than ${friend} has.`}`;
  const q = gap
    ? fewer
      ? `How many fewer ${thing} does ${friend} have than ${who}?`
      : `How many more ${thing} does ${who} have than ${friend}?`
    : `How many ${thing} does ${which === 1 ? who : friend} have?`;
  const ask = base + " " + q;
  const coach = gap
    ? "Match them in pairs. Count how many have no partner."
    : which === 1
      ? `${who} has the bigger group. Add the difference to ${friend}’s group.`
      : `${friend} has the smaller group. Take the difference away from ${who}’s group.`;
  const worked = `${who} has ${t} ${thing}. ${friend} has ${a}. ${more(t, a)} ${fact(short, change, sub)}.`;
  const example = gap
    ? "I have 4 hats and you have 3. Match 3 pairs. My extra hat means I have 1 more."
    : which === 1
      ? "You have 3 beads. I have 1 more than you. I have 4."
      : "You have 4 beads. I have 1 fewer than you. I have 3.";
  const step = sentence
    ? equation(
        short,
        change,
        sub,
        `${ask} ${write ? `Write ${sub ? "a subtraction" : "an addition"} sentence to find the answer.` : "Which number sentence gives the answer?"}`,
        "",
        write,
      )
    : numberStep(
        ask,
        value,
        coach,
        worked,
        {},
        gap
          ? [
              [t, "That’s the bigger group. We only want the extras."],
              [a, "That’s the smaller group. Which ones have no partner?"],
            ]
          : [
              [
                b,
                "That tells how far apart the groups are. How many are in the group?",
              ],
              [which === 1 ? a : t, "That’s the other person’s group."],
            ],
      );
  step.coach = coach;
  step.worked = worked;
  if (sentence) step.slips = { 1: coach, 2: coach };
  // A lined-up pair of rows keeps the two people separate.
  const row = (how: number, second: boolean) =>
    range(how)
      .map((j) => chip(4 + 28 * j, second ? 38 : 5, second, false, false))
      .join("");
  step.demo = art(
    28 * Math.max(t, 8) + 8,
    70,
    row(t, false) + row(a, true),
    `${who} has ${t}. ${friend} has ${a}.`,
  );
  return task(
    gap
      ? "Compare two groups"
      : which === 1
        ? "Find the bigger group"
        : "Find the smaller group",
    sentence ? "comparison equation" : "comparison story",
    example,
    step,
  );
}
function story(c: string, i: number, n: number, cap: number) {
  const mixed = c === "O" || c === "X";
  const [a, b] = choosePair(n, cap, 2, (x, y) => x + y > cap - 10 && x !== y);
  const t = a + b;
  const x = c === "X",
    o = c === "O";
  const sub = c === "U" || c === "L" || (mixed && n % 2 === 0);
  const plusUnknown = (o && i === 7) || (x && (i === 7 || i === 8));
  const both = (o && i === 8) || (x && i === 9);
  const changeUnknown = (o && i === 5) || (x && (i === 3 || i === 4));
  const startUnknown = (o && i === 6) || (x && (i === 5 || i === 6));
  const isUnknown = plusUnknown || changeUnknown || startUnknown;
  const part = c === "L" && i === 6;
  const match = (o && i === 10) || (x && i === 15);
  const visual =
    (["H", "L", "R", "U", "O"].includes(c) && i === 1) ||
    (["H", "L"].includes(c) && i === 2);
  const cube = (["H", "L"].includes(c) && i === 3) || (o && i === 2);
  const model = (["H", "L"].includes(c) && i === 5) || (x && i === 10);
  const write =
    (["H", "L"].includes(c) && [2, 5].includes(i)) ||
    (x && [4, 6, 8, 12, 14].includes(i));
  const select =
    (["H", "L"].includes(c) && i >= 6) ||
    (o && i === 4) ||
    (["R", "U"].includes(c) && i === 3) ||
    (x && i === 2);
  const variation = Math.floor(n / 2);
  const who = people[variation % 4],
    friend = people[(variation + 1) % 4];
  const kind = themes[c][n % 3];
  const things = kind === "loaf of bread" ? "loaves of bread" : kind + "s";
  const atStart = sub ? t : a,
    end = sub ? a : t;
  const obj = `${who} has ${atStart} ${things}.`;
  const change = sub
    ? variation % 2
      ? `${who} gives ${b} to ${friend}.`
      : `${who} leaves ${b} at the lodge.`
    : variation % 2
      ? `${friend} brings ${who} ${b} more.`
      : `${who} finds ${b} more.`;
  const q = `How many ${things} does ${who} have now?`;
  const full = `${obj} ${change} ${q}`;
  const example = pairExample(t, sub);
  if (both) {
    const question = `${who} has ${t} ${things} in two bags. Which two groups could be in the bags?`;
    const answer = (u: number, v: number) => `${u} and ${v}`;
    const otherB = a === b + 1 ? b - 1 : b + 1;
    const first = pick(
      question,
      [answer(a, b), answer(a - 1, b), answer(a, b + 1)],
      "Count both bags together. The two groups must make the total.",
      `One bag could hold ${a} and the other ${b}. ${sum(a, b)}.`,
      { demo: collection(a, b, false) },
    );
    const second = numberStep(
      `Here’s another way. Put ${otherB} in one bag. How many go in the other bag to make ${t}?`,
      t - otherB,
      `Count up from ${otherB} to ${t}.`,
      `${otherB} plus ${t - otherB} also makes ${t}.`,
      {
        model: ink(`${otherB} + ? = ${t}`),
        demo: collection(otherB, t - otherB, false),
      },
    );
    return task(
      "Two bags",
      "story with two missing parts",
      "If 3 shells are in two bags, one bag might have 2 and the other 1.",
      first,
      second,
    );
  }
  if (isUnknown) {
    const start = plusUnknown ? a : atStart;
    const final = plusUnknown ? t : end;
    const known = `${who} has ${start} ${things}.`;
    const addition = plusUnknown || !sub;
    const story = startUnknown
      ? `${who} had some ${things}. ${addition ? `${friend} gave ${who} ${b} more.` : `${who} gave ${b} to ${friend}.`} Now ${who} has ${final}. How many did ${who} have at first?`
      : plusUnknown
        ? `${known} ${who} and ${friend} have ${t} ${things} altogether. How many does ${friend} have?`
        : `${known} ${addition ? `${friend} brings ${who} some more.` : `${who} gives some to ${friend}.`} Now ${who} has ${final}. How many did ${addition ? friend : who} ${addition ? "bring" : "give away"}?`;
    const goal = startUnknown ? start : b;
    const cue = startUnknown
      ? addition
        ? "Undo the gift. Take the new ones away from the final group."
        : "Put back what was given away to find the starting group."
      : plusUnknown
        ? "Take the group you know away from the total."
        : "Compare the starting group to the final group. How far apart are they?";
    const explain = `${who} ${plusUnknown ? `has ${a} and ${friend} has ${b}.` : `started with ${start} and ${addition ? "got" : "gave away"} ${b}.`} ${fact(a, b, !addition)}.`;
    const ex = plusUnknown
      ? "We have 3 shells altogether. I have 2, so you have 1."
      : startUnknown
        ? addition
          ? "I got 1 more and now I have 3. I had 2 at first."
          : "I gave away 1 and now I have 2. I had 3 at first."
        : addition
          ? "I had 2, then I had 3. I got 1 more."
          : "I had 3, then I had 2. I gave away 1.";
    const step = write
      ? equation(
          a,
          b,
          !addition,
          `${story} Write the sentence for the story. Put the total ${addition ? "after the equal sign." : "first."}`,
          "",
          true,
        )
      : numberStep(
          story,
          goal,
          cue,
          explain,
          { demo: collection(a, b, !addition) },
          [
            [
              final,
              "That’s how many there are at the end. Look for the missing part.",
            ],
          ],
        );
    if (write) {
      step.coach = cue;
      step.worked = explain;
      step.slips = { 1: cue, 2: cue };
    }
    return task(
      startUnknown
        ? "What was there first?"
        : plusUnknown
          ? "Find the other group"
          : "What changed?",
      write ? "write a story equation" : "missing number story",
      ex,
      step,
    );
  }
  if (match) {
    const opp = sub
      ? `${who} has ${a} ${things} and gets ${b} more. How many now?`
      : `${who} has ${t} ${things} and gives away ${b}. How many are left?`;
    const opt = (y: number) =>
      `${who} has ${atStart} ${things} and ${sub ? "gives away" : "gets"} ${y}${sub ? "" : " more"}. How many ${sub ? "are left" : "now"}?`;
    return task(
      "Find the story",
      "match a story",
      example,
      pick(
        `Which story starts with ${atStart} and uses ${fact(a, b, sub)}?`,
        [opt(b), opp, opt(b - 1)],
        sub
          ? "Find a story that takes something away. Check how many leave."
          : "Find a story that adds more. Check how many arrive.",
        `Start with ${atStart} and ${sub ? "give away" : "get"} ${b}. That gives ${end}.`,
        { model: ink(fact(a, b, sub)), demo: collection(a, b, sub) },
      ),
    );
  }
  const scene = part
    ? `${who} has ${t} ${things}. ${b} are in a basket. The rest are on a shelf. How many are on the shelf?`
    : full;
  const picture = visual ? collection(a, b, sub) : "";
  const steps: Step[] = [];
  if (cube) {
    const blocks = `${obj} Make a train with one block for each ${kind}. How many blocks should you use?`;
    steps.push(
      numberStep(
        blocks,
        atStart,
        "Tap once for each one in the starting group.",
        `You start with ${atStart}, so use ${atStart} blocks.`,
        { fill: { capacity: cap, kind: "blocks" } },
      ),
    );
  }
  if (model)
    steps.push(
      matchPicture(
        a,
        b,
        sub,
        n % 2 === 0,
        `${scene} Which picture shows what happened?`,
      ),
    );
  if (select || write) {
    const ask =
      scene +
      " " +
      (write
        ? (sub ? "Write a subtraction" : "Write an addition") + " sentence."
        : part ? "Which number sentence tells how many are on the shelf?" : "Which number sentence fits?");
    const s = equation(a, b, sub, ask, picture, write);
    if (part) {
      s.coach = "Start with all of them. Set aside the ones in the basket.";
      s.worked = `${b} are in the basket. ${a} are on the shelf. ${diff(t, b)}.`;
    }
    steps.push(s);
  } else {
    const m = cube
      ? collection(atStart, 0, false, true)
      : model
        ? collection(a, b, sub)
        : picture;
    const s = calc(
      a,
      b,
      sub,
      cube
        ? `${change} ${sub ? `Take ${b} blocks off your train.` : `Add ${b} blocks to your train.`} ${q}`
        : scene,
      m,
      {
        coach: sub
          ? "Start with the whole group. Count back once for each one that left."
          : "Start with the first group. Count on once for every new one.",
        worked: `${fact(a, b, sub)}. ${who} has ${end} ${things} now.`,
      },
    );
    if (cube) {
      s.fill = { capacity: cap, start: atStart, kind: "blocks" };
      s.model = "";
      s.demo = collection(a, b, sub, true);
    }
    steps.push(s);
  }
  const form = cube
    ? "cube train"
    : model
      ? "build a model"
      : visual
        ? "illustrated story"
        : write
          ? "write an equation"
          : select
            ? "choose an equation"
            : "story";
  return task(
    cube ? "Build a train" : part ? "Find the other part" : "Follow the story",
    form,
    example,
    ...steps,
  );
}
export const make: Maker = (code, seed) => {
  const [c, digit] = code.split("."),
    i = Number(digit);
  const cap = c < "P" ? 10 : 20;
  const n = ((seed >>> 0) % 1000000) + i * 31 + c.charCodeAt(0) * 47;
  switch (c) {
    case "E":
    case "I":
      if (code === "I.9") return fixed(c, i, n, cap);
      return pictures(c, i, n, cap);
    case "F":
    case "J":
      return code === "F.2" || (i < 3 && c === "J")
        ? count(c, i, n, cap)
        : relations(c, i, n, cap);
    case "G":
    case "K":
    case "M":
    case "Q":
    case "T":
    case "V": {
      if (code === "M.1") return relations(c, i, n, cap);
      if (code === "M.2" || ((c === "Q" || c === "T") && i <= 11))
        return fixed(c, i, n, cap);
      if (code === "Q.15") return three(code, n);
      if (code === "M.4" || i === 13) return factSort(c, n, cap);
      if (["G.1", "K.1", "M.3", "Q.12", "T.12", "V.1"].includes(code)) {
        const sub =
          c === "K" || c === "T" || ((c === "M" || c === "V") && n % 2 === 0);
        const [a, b] = choosePair(n, cap, 1, (x, y) => x + y > cap - 10);
        return task(
          "Solve the fact",
          "fact",
          pairExample(a + b, sub),
          factStep(a, b, sub),
        );
      }
      return combos(c, i, n, cap);
    }
    case "H":
    case "L":
    case "O":
    case "R":
    case "U":
    case "X": {
      if (code === "R.4") return three(code, n);
      if ((code === "X.13" || code === "X.14" || code === "O.9") && n % 5 === 1)
        return compare(c, i, n, cap);
      return story(c, i, n, cap);
    }
    case "N":
    case "W":
      return compare(c, i, n, cap);
    case "P":
      if (i === 1) return relations(c, i, n, cap);
      if (i === 2) return pictures(c, i, n, cap);
      if (i === 3) return count(c, i, n, cap);
      if (i < 10) return doubles(c, i, n);
      if (i === 10 || i === 13) return three(code, n);
      break;
    case "S":
      if (i === 3) return pictures(c, i, n, cap);
      if (i === 4 || i === 9) return count(c, i, n, cap);
      if (i === 11) return doubles(c, i, n);
      if ([5, 6, 7, 10].includes(i)) return tenSubtract(i, n);
      return relations(c, i, n, cap);
    case "Y":
      return balance(i, n);
    case "Z":
      return missing(i, n);
  }
  throw Error(`No arithmetic task for ${code}`);
};

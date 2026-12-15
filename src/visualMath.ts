import type { FieldTask, Maker, Step } from "./fieldTask";

// Turntail Rangers • Market, census, garden, city and banner lessons.
// Each model is generated from the same quantities as the answer. The SVGs are
// local, resolution independent and avoid shared IDs when several are on screen.
const seq = (n: number, make: (i: number) => string) =>
  Array.from({ length: n }, (_, i) => make(i)).join("");
const at = <T>(a: readonly T[], i: number): T => a[i % a.length];
const rotate = <T>(a: T[], n: number) =>
  a.slice(n % a.length).concat(a.slice(0, n % a.length));
const ink = "#173553",
  teal = "#56ccb5",
  sun = "#ffcd60",
  berry = "#f68572",
  blue = "#83b8fc",
  plum = "#bc9df3";
const colors = [teal, sun, berry, blue, plum];
const svg = (w: number, h: number, art: string, max = w) =>
  `<svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" style="display:block;width:${max}px;max-width:100%;height:auto;margin:auto" font-family="Nunito Variable, Arial, sans-serif" fill="${ink}">${art}</svg>`;
const g = (x: number, y: number, art: string, scale = 1) =>
  `<g transform="translate(${x} ${y}) scale(${scale})">${art}</g>`;
const box = (
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
  r = 0,
  stroke = ink,
  sw = 2,
) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
const circle = (x: number, y: number, r: number, c: string, s = ink, sw = 2) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="${s}" stroke-width="${sw}"/>`;
const path = (d: string, c = "none", s = ink, sw = 2) =>
  `<path d="${d}" fill="${c}" stroke="${s}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round"/>`;
const word = (x: number, y: number, t: string | number, size = 17, c = ink) =>
  `<text x="${x}" y="${y}" font-size="${size}" font-weight="900" fill="${c}" text-anchor="middle">${t}</text>`;
const task = (
  concept: string,
  form: string,
  example: string,
  ...steps: Step[]
): FieldTask => ({ concept, form, example, steps });
function pick(
  ask: string,
  options: string[],
  coach: string,
  worked: string,
  more: Partial<Step> = {},
): Step {
  return { ask, options, key: 0, coach, worked, ...more };
}
function count(
  ask: string,
  n: number,
  coach: string,
  worked: string,
  more: Partial<Step> = {},
  others: number[] = [],
  cap = 200,
): Step {
  const wrong = [
    ...new Set([...others, n + 1, n - 1, n + 2, n - 2, n + 3, n - 3]),
  ]
    .filter((v) => v >= 0 && v <= cap && v !== n)
    .slice(0, 3);
  const slips: Record<number, string> = {};
  wrong.forEach((v, i) => {
    if (v === n - 1) slips[i + 1] = "Take one more look. Did you miss one?";
    if (v === n + 1) slips[i + 1] = "Check again. Did you count one twice?";
  });
  return pick(ask, [n, ...wrong].map(String), coach, worked, {
    ...more,
    slips: { ...slips, ...more.slips },
  });
}
const article = (s: string) => (/^[aeiou]/i.test(s) ? "an" : "a");
const join = (a: string[]) =>
  a.length === 1 ? a[0] : a.slice(0, -1).join(", ") + " and " + a[a.length - 1];
const value = (n: number) => (n === 1 ? "1 cent" : n + " cents");
const yesNo = (
  ask: string,
  ok: boolean,
  coach: string,
  worked: string,
  more: Partial<Step> = {},
) =>
  pick(ask, ok ? ["Yes", "No"] : ["No", "Yes"], coach, worked, {
    slips: { 1: coach },
    ...more,
  });
const pile = (n: number, what: string) => `${n} ${what}${n === 1 ? "" : "s"}`;

// Market tokens model six US denominations. The raised value and name
// on either side avoid relying on a coin's color or screen diameter.
const money = [1, 5, 10, 25, 50, 100],
  coinName = ["penny", "nickel", "dime", "quarter", "half dollar", "dollar"];
function coin(id: number, side = "value") {
  const dark = id === 0 ? "#98472b" : id === 5 ? "#99611e" : "#75869a";
  const light = id === 0 ? "#ffb17a" : id === 5 ? "#ffda68" : "#deebf6";
  const r = [26, 29, 25, 33, 37, 35][id];
  const lines = side === "value" ? [money[id] + "¢"] : coinName[id].split(" ");
  return (
    circle(0, 2, r, dark) +
    circle(0, -1, r, light) +
    circle(0, -1, r - 4, "none", dark, 1.6) +
    path(
      `M${-r * 0.75} -6 Q${-r * 0.48} ${-r * 0.87} 3 ${-r * 0.8}`,
      "none",
      "#fff9e9",
      2,
    ) +
    seq(lines.length, (i) =>
      word(
        0,
        lines.length === 1 ? 4 : i * 16 - 4,
        lines[i],
        side === "value" ? 18 : 13,
      ),
    )
  );
}
function coins(ids: number[], side = "value", width = 490) {
  const cols = Math.min(6, ids.length),
    rows = Math.ceil(ids.length / cols);
  return svg(
    cols * 80,
    rows * 82,
    ids
      .map((v, i) =>
        g(40 + 80 * (i % cols), 40 + 82 * Math.floor(i / cols), coin(v, side)),
      )
      .join(""),
    Math.min(width, cols * 80),
  );
}
const names = (ids: number[]) => join(ids.map((i) => coinName[i]));
const coinCount = (v: number, id: number) =>
  v +
  " " +
  (v === 1 ? coinName[id] : id === 0 ? "pennies" : coinName[id] + "s");
const worth = (ids: number[]) => ids.reduce((s, id) => s + money[id], 0);
const cents = (ids: number[]) => join(ids.map((i) => value(money[i])));
const trade: [number, number][] = [
  [1, 0],
  [2, 1],
  [3, 1],
  [4, 3],
  [5, 3],
  [4, 2],
  [2, 0],
  [5, 2],
];
const products = ["kite", "plum", "bun", "pear", "bell", "cap"];
function market(i: number, s: number) {
  const k = Math.floor(s / 2),
    alt = s % 2 === 1;
  const hint = "Start with the biggest value. Add each coin once.";
  const ex = "A nickel is worth 5 cents. Add a penny and you have 6 cents.";
  if (i < 3) {
    const many = i === 1 ? 4 : 6,
      id = s % many;
    const ids = rotate(money.map((_, n) => n).slice(0, many), id).slice(0, 4);
    const askValue = (Math.floor(s / many) + s) % 2 === 1;
    const mark = {
      model: coins([id], askValue ? "name" : "value"),
      say: askValue ? coinName[id] : value(money[id]),
    };
    const backId = ids[1 + (Math.floor(s / (2 * many)) % 3)];
    const backSet = rotate(ids, ids.indexOf(backId));
    const guide =
      "A penny is worth 1 cent. A nickel is worth 5, a dime is worth 10 and a quarter is worth 25.";
    const help = askValue
      ? "Think of how many pennies you could get for that coin."
      : "Look at the number next to the cent sign. Which coin is worth that much?";
    const worked = `A ${coinName[id]} is worth ${value(money[id])}.${id === 5 ? " That's one dollar." : ""}`;
    return task(
      "Meet the coins",
      "coin names and values",
      id === 0 ? "Two nickels are worth 10 cents." : "A penny is worth 1 cent.",
      pick(
        askValue
          ? "How much is this coin worth?"
          : "What's the name of this coin?",
        ids.map((x) => (askValue ? money[x] + "¢" : coinName[x])),
        help,
        worked,
        {
          ...mark,
          slips: Object.fromEntries(
            ids
              .slice(1)
              .map((v, n) => [
                n + 1,
                `A ${coinName[v]} is worth ${value(money[v])}. ${help}`,
              ]),
          ),
          demo: coins([id], askValue ? "value" : "name"),
        },
      ),
      pick(
        askValue
          ? `Which coin is worth ${value(money[backId])}?`
          : `Which coin shows the value of a ${coinName[backId]}?`,
        backSet.map((v) => coins([v], askValue ? "name" : "value", 94)),
        backId < 4
          ? guide
          : "A half dollar is 50 cents. Two halves make a dollar.",
        `A ${coinName[backId]} is worth ${value(money[backId])}.`,
        {
          labels: backSet.map((v) =>
            askValue ? coinName[v] : value(money[v]),
          ),
          model: coins([backId], askValue ? "value" : "name"),
          say: askValue ? value(money[backId]) : coinName[backId],
        },
      ),
    );
  }
  if (i <= 6) {
    const id = s % (i === 3 ? 3 : 4),
      n = 2 + (Math.floor(s / (i === 3 ? 3 : 4)) % (id === 3 ? 3 : 7));
    const ids =
      i <= 4
        ? (Array(n).fill(id) as number[])
        : ([
            ...(i === 6 ? Array(1 + (k % 2)).fill(3) : []),
            ...Array(1 + (s % 3)).fill(2),
            ...Array(1 + (Math.floor(s / 3) % 3)).fill(1),
            ...Array(1 + (Math.floor(s / 9) % 4)).fill(0),
          ] as number[]);
    if (i > 4 && alt) ids.reverse();
    const total = worth(ids);
    const sorted = ids.slice().sort((a, b) => b - a);
    const series = sorted
      .map((_, n) => worth(sorted.slice(0, n + 1)))
      .join(", ");
    const marked = {
      model: coins(ids, s % 3 ? "name" : "value"),
      say: s % 3 ? names(ids) : cents(ids),
    };
    const top = sorted[0],
      v = money[top];
    const worked = `Count in cents from the biggest coin. ${series}. You have ${value(total)}.`;
    return task(
      "Count the coins",
      i <= 4 ? "like coins" : "mixed coins",
      ex,
      pick(
        i <= 4
          ? "How much is one of these coins worth?"
          : "Which coin is worth the most in this group?",
        i <= 4
          ? rotate(money.slice(0, 4), id).map((v) => v + "¢")
          : [...new Set(sorted)].map((j) => coinName[j]),
        i <= 4
          ? "Think about what one coin buys."
          : "Compare the values in cents.",
        `A ${coinName[top]} is worth ${value(v)}.`,
        marked,
      ),
      count(
        "How many cents do you have altogether?",
        total,
        hint,
        worked,
        {
          ...marked,
          demo: coins(sorted),
          slips: {
            1:
              total !== ids.length
                ? "You counted the coins. Add up what they're worth."
                : "Each penny is worth one cent. Touch each one as you count.",
          },
        },
        [ids.length, total + v, total - v],
      ),
    );
  }
  if (i === 7) {
    const [id, p] = at(trade, s),
      n = money[id] / money[p],
      left = Math.floor(s / trade.length) % 2 === 0 ? 2 : 1;
    const set = Array(left).fill(id) as number[];
    // Single trade up to ten smaller coins.
    const base = n * left <= 10 ? set : [id];
    const qty = base.length * n;
    const group = Array(qty).fill(p) as number[];
    const offers = [group, group.slice(1), [...group, p]];
    return task(
      "Fair trades",
      "equal coin groups",
      id === 1
        ? "A dime buys as much as two nickels."
        : "A nickel buys as much as five pennies.",
      pick(
        "Which group is worth just as much as these coins?",
        offers.map((x) => coins(x, "value", 190)),
        "Count each group in cents. Find the same total on both sides.",
        `${coinCount(base.length, id)} and ${coinCount(qty, p)} are both worth ${value(worth(base))}.`,
        {
          model: coins(base, "name"),
          say: names(base),
          labels: offers.map((x) => coinCount(x.length, p)),
          slips: {
            1: "That trade gives you less. Count on by the value of one coin.",
            2: "That trade gives you too much. Check the last coin again.",
          },
        },
      ),
    );
  }
  if (i <= 9) {
    const [id, p] = at(trade, s),
      v = money[p],
      qty = money[id] / v;
    const goal = `${coinCount(qty, p)} are worth ${value(money[id])}, just like a ${coinName[id]}.`;
    const model =
      i === 8
        ? {
            model: coins([id], "name") + coins([p], "value", 57),
            say: `Trade one ${coinName[id]} for ${coinCount(2, p).slice(2)}.`,
          }
        : {};
    return task(
      "Trade at the stall",
      i === 8 ? "picture trade" : "mental trade",
      id === 1 ? "Ten pennies make a dime." : "Five pennies make a nickel.",
      count(
        `How many ${coinCount(2, p).slice(2)} can you get for one ${coinName[id]}?`,
        qty,
        `Start at zero. Count by ${v} until you reach ${money[id]}. Keep track of each coin.`,
        goal,
        {
          ...model,
          ...(i === 8
            ? { fill: { capacity: 12, kind: "coins" as const } }
            : {}),
          demo: coins(Array(qty).fill(p)),
          slips: {
            1:
              v > 1
                ? `That count works for pennies. Each of these coins is worth ${value(v)}.`
                : "Count your pennies once more.",
          },
        },
        [money[id], qty + 1],
      ),
    );
  }
  const item = at(products, k),
    ids = [s % 3, 1 + (k % 3), 0, 1],
    total = worth(ids),
    pay = total + ((s % 5) - 2) * 2;
  const mark = { model: coins(ids, "name"), say: names(ids) };
  if (i === 10) {
    const gift = 1 + (s % 7);
    return task(
      "At the shop",
      "money story",
      "I have 4 cents. If I spend 1 cent, I have 3 cents left.",
      count(
        "How many cents are in your bag?",
        total,
        hint,
        `${ids.map((v) => money[v]).join(" + ")} = ${total} cents.`,
        mark,
      ),
      count(
        alt
          ? `You spend ${value(gift)} on a ${item}. How many cents do you have left?`
          : `You find ${value(gift)} in your pocket. How many cents do you have now?`,
        total + (alt ? -gift : gift),
        alt
          ? "Take away the cost from what you had."
          : "Put the money from both places together.",
        `${total} ${alt ? "−" : "+"} ${gift} = ${total + (alt ? -gift : gift)} cents.`,
        {
          ...mark,
          slips: {
            1: alt
              ? "You spent money. You should have less now."
              : "You found more money. Your total goes up.",
          },
        },
        [total + (alt ? gift : -gift)],
      ),
    );
  }
  if (i === 11)
    return task(
      "Can you buy it?",
      "compare with a price",
      "I can buy a 4-cent stamp with 4 cents. I have just enough.",
      count(
        "How many cents can you spend?",
        total,
        hint,
        `${ids.map((v) => money[v]).join(" + ")} = ${total} cents.`,
        mark,
      ),
      yesNo(
        `Can you buy a ${item} for ${value(pay)}?`,
        total >= pay,
        "You need the price or more.",
        total === pay
          ? "You have just enough."
          : `You have ${value(Math.abs(total - pay))} ${total > pay ? "more than you need." : "too little."}`,
        mark,
      ),
    );
  const a = ids,
    b = [0, 2, 1, s % 4],
    va = worth(a),
    vb = worth(b);
  return task(
    "Compare two bags",
    "compare amounts",
    ex,
    pick(
      "Which bag holds more money?",
      rotate(
        ["Bag A", "Bag B", "They're equal"],
        va > vb ? 0 : vb > va ? 1 : 2,
      ),
      "Add up the cents in each bag. The number of coins can fool you.",
      `Bag A has ${value(va)}. Bag B has ${value(vb)}.`,
      {
        model: svg(
          360,
          164,
          [a, b]
            .map((bag, j) =>
              g(
                0,
                j * 82,
                word(20, 46, j ? "B" : "A", 24) +
                  bag
                    .map((v, r) => g(70 + r * 80, 39, coin(v, "name")))
                    .join(""),
              ),
            )
            .join(""),
        ),
        say: `Bag A has ${names(a)}. Bag B has ${names(b)}.`,
      },
    ),
  );
}

function life(i: number, s: number) {
  const n = 3 + (s % 6),
    buy = 1 + (Math.floor(s / 6) % 3),
    thing = at(products, s),
    job = at(
      [
        "feed the hens",
        "wash the cart",
        "pick the pears",
        "sweep the shop",
        "water the garden",
      ],
      s,
    );
  if (i === 1)
    return task(
      "Earning money",
      "income",
      "A baker gets paid for bread. That pay is income.",
      pick(
        "Which choice earns you money?",
        [`Get paid to ${job}`, `Buy a ${thing}`, `Give a friend a ${thing}`],
        "Look for a job that pays you.",
        `You get money for helping when you ${job}. That's income.`,
        {
          slips: {
            1: "When you buy something, you pay the shop.",
            2: "Giving a gift doesn't earn you money.",
          },
        },
      ),
      count(
        `You get ${value(n)} for the job. Nell pays you ${value(buy)} for another job. How many cents did you earn?`,
        n + buy,
        "Put both payments together.",
        `${n} + ${buy} = ${n + buy}. You earned ${value(n + buy)}.`,
      ),
    );
  const give = i === 3,
    place = at(
      ["animal shelter", "food bank", "free library", "community garden"],
      s,
    );
  return task(
    give ? "Helping others" : "Save or spend",
    give ? "charity" : "savings",
    give
      ? "A gift to a food bank helps feed people."
      : "I save the money I keep for later.",
    pick(
      give
        ? `How could you give money to help the ${place}?`
        : `You want to save for a ${thing}. What could you do?`,
      give
        ? [
            `Put coins in the donation box`,
            `Save coins in your own jar`,
            `Buy a ${thing} for yourself`,
          ]
        : [
            "Put money away for later",
            "Spend all your money today",
            "Give away all your coins",
          ],
      give
        ? "Look for a way to give to people who help others."
        : "Saving means keeping some money to use later.",
      give
        ? `The donation box collects money for the ${place}.`
        : `Keep coins in a jar until you can buy your ${thing}.`,
    ),
    count(
      give
        ? `You have ${value(n)}. You give ${value(buy)} to the ${place}. How many cents do you have left?`
        : `You earn ${value(n)} and spend ${value(buy)}. How many cents can you save?`,
      n - buy,
      give
        ? "Set the gift aside. Count what you keep."
        : "Take away what you spent.",
      `${n} − ${buy} = ${n - buy}. You keep ${value(n - buy)}.`,
      { slips: { 1: "You gave some money away. You have less left." } },
      [n + buy],
    ),
  );
}

// Creature census • one icon, one tally or one square always stands for one animal.
const animals = ["Fish", "Birds", "Snails"];
function icon(id: number) {
  return [
    path("M-10 0 Q-3 -13 8 0 Q-3 13 -10 0 M8 0 L13 -6 V6Z", teal) +
      circle(-4, -1, 1, ink),
    path("M-11 3 L-12 -4 L-3 0 Q-4 -12 6 -8 Q12 -6 9 2 Q5 11 -11 3Z", sun) +
      path("M9 -5 L14 -3 L9 -1Z", berry) +
      circle(4, -5, 1, ink) +
      path("M-2 1 Q3 4 4 0"),
    path(
      "M6 1 L6 -6 M9 1 L12 -6 M-12 6 H0 Q4 5 5 0 Q10 -4 12 1 Q14 8 6 8 H-12Z",
      sun,
    ) +
      circle(-3, 0, 7, plum) +
      path("M-1 4 Q-9 -1 -3 -3 Q0 -3 -2 0"),
  ][id];
}
type Chart = "picture" | "tally" | "table" | "bar" | "star";
const star = path(
  "M0 -11 L3 -4 L11 -3 L5 2 L7 10 L0 6 L-7 10 L-5 2 L-11 -3 L-3 -4Z",
  sun,
);
const tally = (n: number) =>
  seq(n, (k) =>
    path(
      k % 5 === 4
        ? `M${Math.floor(k / 5) * 60 - 4} 9l44 -18`
        : `M${Math.floor(k / 5) * 60 + (k % 5) * 12} -12v24`,
      "none",
      ink,
      3.4,
    ),
  );
function chart(data: number[], type: Chart, small = false) {
  const w = type === "table" ? 175 : type === "tally" ? 225 : 285;
  const top = type === "bar" ? 25 : 0;
  const rows = data
    .map((n, j) =>
      g(
        0,
        top + j * 40,
        box(2, 2, w - 4, 37, j % 2 ? "#ecf5ff" : "#fffcf1", 5, "#a2bdd2", 1) +
          word(40, 26, animals[j], 19) +
          (type === "table"
            ? word(123, 28, n, 22)
            : type === "tally"
              ? g(100, 20, tally(n))
              : type === "bar"
                ? box(80, 7, 28 * n, 27, colors[j], 2) +
                  seq(8, (k) =>
                    path(`M${80 + 28 * k} 4v32`, "none", "#365376", 1),
                  )
                : seq(n, (k) =>
                    g(94 + 28 * k, 21, type === "picture" ? icon(j) : star),
                  )),
      ),
    )
    .join("");
  return svg(
    w,
    top + 122,
    (type === "bar" ? seq(8, (k) => word(80 + k * 28, 20, k, 18)) : "") + rows,
    small ? 190 : w * 1.16,
  );
}
const interpret = (ns: number[]) =>
  animals.map((a, i) => a + ", " + ns[i]).join(". ");
const tallyWord = (n: number) =>
  n >= 5
    ? `${Math.floor(n / 5) === 1 ? "one bundle" : "two bundles"} of five${n % 5 ? " and " + (n % 5) + " more" : ""}`
    : pile(n, "mark");
function census(i: number, s: number) {
  const ns = [(s % 7) + 1, 0, 0];
  ns[1] = ((ns[0] + (Math.floor(s / 7) % 6)) % 7) + 1;
  ns[2] = at(
    [1, 2, 3, 4, 5, 6, 7].filter((x) => !ns.includes(x)),
    s + Math.floor(s / 42),
  );
  const a = (s + Math.floor(s / 7)) % 3,
    b = (a + 1) % 3;
  const guide =
    "Read the animal's name. Slide a finger along its row as you count.";
  const ex =
    "If my row shows two little foxes and each picture means one fox, I saw two foxes.";
  const tallyHelp =
    "Look for bundles. The line across four marks counts as one more. That's five in a bundle.";
  if ([1, 6, 10, 14].includes(i)) {
    const type: Chart =
      i === 1
        ? "picture"
        : i === 6
          ? "tally"
          : i === 14
            ? "bar"
            : at(["bar", "picture", "table", "tally"], s);
    const source: Chart =
      i === 10
        ? type === "table"
          ? "picture"
          : "tally" === type
            ? "bar"
            : "table"
        : "table";
    const sets = [ns, rotate(ns, 1), rotate(ns, 2)];
    return task(
      "Match the records",
      source + " to " + type,
      ex,
      pick(
        `Which ${type === "table" ? "table" : type === "tally" ? "tally chart" : type + " graph"} shows the same counts?`,
        sets.map((row) => chart(row, type, true)),
        type === "tally" ? tallyHelp : guide,
        `Match all three rows. ${interpret(ns)}.`,
        {
          model: chart(ns, source),
          say: interpret(ns),
          labels: sets.map(interpret),
          slips: {
            1: "Look at the fish row. Check the fish count again.",
            2: "Check the last row. Does it show the right number of snails?",
          },
        },
      ),
    );
  }
  if (i === 5) {
    const n = (s % 10) + 1;
    const model = svg(157, 47, g(20, 23, tally(n)));
    const options = [n, n === 10 ? 8 : n + 1, n > 1 ? n - 1 : 3];
    const how =
      "A slash through four marks makes five. Count by fives first, then add the extra marks.";
    return task(
      "Count the marks",
      "tally bundles",
      "Five tallies and two more show seven.",
      s % 3 === 0
        ? pick(
            `Which set shows ${n} ${n === 1 ? "tally" : "tallies"}?`,
            options.map((v) => svg(145, 48, g(15, 24, tally(v)))),
            tallyHelp,
            `Look for ${tallyWord(n)}.`,
            { labels: options.map(tallyWord) },
          )
        : count(
            "How many tally marks are here?",
            n,
            how,
            `You see ${tallyWord(n)}. That's ${n}.`,
            {
              model,
              say: tallyWord(n),
              slips: {
                1:
                  n >= 5
                    ? "Did you include the slanted marks? Each one counts, too."
                    : "Point to each line once.",
              },
            },
            [n - Math.floor(n / 5)],
            10,
          ),
    );
  }
  if ([2, 4, 8].includes(i)) {
    const type: Chart = i === 2 ? "picture" : i === 4 ? "star" : "table";
    const total = ns.reduce((x, y) => x + y, 0);
    const shuffled: number[] = [];
    for (let n = 0; n < 7; n++)
      for (let j of rotate([0, 1, 2], s)) if (ns[j] > n) shuffled.push(j);
    const tray = svg(
      338,
      Math.ceil(total / 9) * 34,
      shuffled
        .map((v, j) =>
          g(18 + 37 * (j % 9), 17 + 34 * Math.floor(j / 9), icon(v)),
        )
        .join(""),
    );
    return task(
      type === "table" ? "Fill the table" : "Make a graph",
      type + " records",
      ex,
      ...animals.map((animal, j) => {
        const n = ns[j];
        const shown =
          type !== "table"
            ? chart(
                ns.map((v, k) => (k < j ? v : 0)),
                type,
                true,
              )
            : tray;
        return count(
          type === "table"
            ? `Look at the animals. What number goes in the row for ${animal.toLowerCase()}?`
            : `How many ${i === 2 ? "pictures" : "stars"} go in the row for ${animal.toLowerCase()}? Use one for each animal.`,
          n,
          j ? "Keep the other rows in place. Look at this animal only." : guide,
          `The row for ${animal.toLowerCase()} shows ${n}.`,
          {
            model:
              type === "table"
                ? shown
                : `<div style="display:flex;align-items:center">${chart(ns, "table", true)}${shown}</div>`,
            say:
              type === "table"
                ? shuffled.map((v) => ["fish", "bird", "snail"][v]).join(", ")
                : interpret(ns),
            demo: chart(
              ns.map((v, k) => (k <= j ? v : 0)),
              type,
            ),
            ...(i === 4
              ? {
                  fill: {
                    capacity: 7,
                    kind: "stars" as const,
                    icon: svg(30, 30, g(15, 15, star)),
                  },
                }
              : i === 2
                ? {
                    fill: {
                      capacity: 7,
                      icon: svg(30, 30, g(15, 15, icon(j))),
                    },
                  }
                : {}),
            slips: {
              1: "That's the count for a different animal. Check the row name.",
            },
          },
          [ns[(j + 1) % 3], ns[(j + 2) % 3]],
          7,
        );
      }),
    );
  }
  const type: Chart =
    i === 3
      ? "picture"
      : i === 7
        ? "tally"
        : i === 9
          ? "table"
          : i === 11
            ? at(["table", "picture", "tally"], s)
            : "bar";
  const help =
    type === "tally"
      ? tallyHelp
      : type === "bar"
        ? "Follow the end of the bar up to its number. Don't count the first line. It's zero."
        : guide;
  const model = {
    model: chart(ns, type),
    say:
      type === "tally"
        ? ns.map((n, j) => animals[j] + ", " + tallyWord(n)).join(". ")
        : interpret(ns),
  };
  const big = ns.indexOf(Math.max(...ns)),
    little = ns.indexOf(Math.min(...ns));
  const query = i === 12 ? 0 : i === 13 ? (s % 3) + 1 : Math.floor(s / 3) % 4;
  const x = ns[a],
    y = ns[b],
    aa = animals[a].toLowerCase(),
    bb = animals[b].toLowerCase();
  return task(
    "Read the records",
    type + " comparison",
    ex,
    query === 0
      ? count(
          `How many ${aa} did you see?`,
          x,
          help,
          `The row for ${aa} shows ${x}.`,
          { ...model, slips: { 1: "Read the name beside that row again." } },
          [y, ns[(a + 2) % 3]],
          7,
        )
      : query === 1
        ? pick(
            "Which animal did you see the most?",
            rotate(animals, big),
            help,
            `The largest count is ${ns[big]}. That's the row for ${animals[big].toLowerCase()}.`,
            model,
          )
        : query === 2
          ? count(
              `How many ${aa} and ${bb} did you see altogether?`,
              x + y,
              help + " Add both rows.",
              `You saw ${x} in one row and ${y} in the other. ${x} + ${y} = ${x + y}.`,
              {
                ...model,
                slips: { 1: "That's just one row. Add the other one too." },
              },
              [x, y],
            )
          : count(
              `How many more ${animals[big].toLowerCase()} than ${animals[little].toLowerCase()} did you see?`,
              ns[big] - ns[little],
              "Match them in pairs. How many have no partner?",
              `${ns[big]} − ${ns[little]} = ${ns[big] - ns[little]}. That's how many more.`,
              {
                ...model,
                slips: {
                  1: "You added both groups. This time, find the difference.",
                },
              },
              [ns[big] + ns[little]],
            ),
  );
}

// Garden tiles. Symmetry, vertices and right-angle flags agree with the paths.
const flatNames = [
  "triangle",
  "square",
  "rectangle",
  "rhombus",
  "pentagon",
  "hexagon",
  "octagon",
  "circle",
];
const flatPoints: number[][][] = [
  [
    [0, -39],
    [41, 32],
    [-41, 32],
  ],
  [
    [-33, -33],
    [33, -33],
    [33, 33],
    [-33, 33],
  ],
  [
    [-43, -24],
    [43, -24],
    [43, 24],
    [-43, 24],
  ],
  [
    [0, -43],
    [28, 0],
    [0, 43],
    [-28, 0],
  ],
  ...[5, 6, 8].map((n) =>
    Array.from({ length: n }, (_, k) => [
      Math.cos((k * 2 * Math.PI) / n - Math.PI / 2) * 41,
      Math.sin((k * 2 * Math.PI) / n - Math.PI / 2) * 41,
    ]),
  ),
  [],
];
const sides = flatPoints.map((p) => p.length);
function tile(id: number, c = teal, open = false, marks = false) {
  const pts = flatPoints[id];
  if (!pts.length) return circle(0, 0, 37, c, ink, 3);
  const d =
    "M" + pts.map(([x, y]) => x.toFixed(2) + " " + y.toFixed(2)).join("L");
  return (
    path(d + (open ? "" : "Z"), open ? "none" : c, ink, 3) +
    (!marks || open
      ? ""
      : pts
          .map(
            ([x, y], j) =>
              circle(x, y, 5, "#fff") + word(x * 0.65, y * 0.65, j + 1, 12),
          )
          .join(""))
  );
}
const tileBox = (id: number, color = teal, open = false, marks = false) =>
  svg(100, 100, g(50, 50, tile(id, color, open, marks)));
const balls = (ids: number[], blank = -1) =>
  svg(
    ids.length * 54,
    56,
    ids
      .map((id, j) =>
        g(
          27 + j * 54,
          28,
          j === blank
            ? box(-23, -23, 46, 46, "#fff", 8) + word(0, 8, "?", 25)
            : g(0, 0, tile(id, at(colors, id)), 0.5),
        ),
      )
      .join(""),
  );
const tileList = (ids: number[], blank = -1) =>
  ids.map((id, j) => (j === blank ? "blank" : flatNames[id])).join(", ");
function patterns(i: number, s: number) {
  const j = s % 6,
    h = (j + 1 + (Math.floor(s / 6) % 4)) % 6,
    t = (h + 1) % 6;
  const guide =
    "Find the shortest group that repeats. Say each shape as you go.";
  const ex = "If you see star, moon, star, moon, the next shape is a star.";
  if (i < 3) {
    const block = at(
      [
        [j, h],
        [j, h, t],
        [j, j, h],
        [h, j, h],
      ],
      Math.floor(s / 6),
    );
    const ids = [...block, ...block, ...block],
      p = s % 2 ? ids.length - 1 : block.length + 1;
    if (i === 1) {
      const ans = ids[p],
        others = [ans, ...[j, h, t].filter((x) => x !== ans)];
      return task(
        "Find the pattern",
        "missing tile",
        ex,
        pick(
          "Which shape belongs in the empty spot?",
          others.map((v) => tileBox(v, at(colors, v))),
          guide,
          `The repeating group is ${tileList(block)}. The missing shape is a ${flatNames[ans]}.`,
          {
            model: balls(ids, p),
            say: tileList(ids, p),
            labels: others.map((v) => flatNames[v]),
            demo: balls(ids),
          },
        ),
      );
    }
    const choices = [block, rotate(block, 1), rotate(block, 1).reverse()].map(
      (xs) => tileList(xs).replaceAll(", ", " "),
    );
    const names = [j, h, t].map((x) => flatNames[x]);
    return task(
      "Make a pattern",
      "build a repeat",
      ex,
      pick(
        `Say the shapes out loud. Make the next group of ${block.length} shapes.`,
        [...new Set(choices)],
        guide,
        `Repeat ${tileList(block)} in the same order.`,
        {
          model: balls([...block, ...block]),
          say: tileList([...block, ...block]),
          build: { tiles: names, size: block.length },
          demo: balls(ids),
        },
      ),
    );
  }
  const start = 1 + (s % 2),
    diff = 1 + (Math.floor(s / 2) % 2),
    n = start + 3 * diff;
  const row = (m: number) => Array(m).fill(j) as number[];
  const model = svg(
    380,
    126,
    seq(3, (k) =>
      g(
        0,
        42 * k,
        row(start + k * diff)
          .map((v, p) => g(22 + p * 44, 21, tile(v, at(colors, v)), 0.41))
          .join(""),
      ),
    ),
  );
  const speech = `Each row has more shapes. The counts are ${start}, ${start + diff}, ${start + 2 * diff}.`;
  const worked = `Add ${diff} more each time. The next row has ${n} shapes.`;
  const clue =
    "Check how many shapes were added. Grow the next row the same way.";
  const eg =
    "One circle, then three, then five. Add two each time to get seven.";
  const opts = [n, n - diff, n + 1];
  if (i === 4) {
    // Blocks grow by one, then the shape changes.
    const idx = s % 2 ? j : h,
      ids = [j, h, h, j, j, j, h, h, h, ...(s % 2 ? [h] : [])];
    return task(
      "What comes next?",
      "growing groups",
      eg,
      pick(
        "Each group grows by one. Which shape comes next?",
        [idx, idx === h ? j : h, t].map((v) => tileBox(v, at(colors, v))),
        "Count the matching shapes in each group. Check whether the last group is full.",
        s % 2
          ? `The group of four is full. Start a group of five with a ${flatNames[j]}.`
          : `The group of four still needs one more ${flatNames[h]}.`,
        {
          model: balls(ids),
          say: tileList(ids),
          labels: [idx, idx === h ? j : h, t].map((v) => flatNames[v]),
          demo: balls([...ids, idx]),
        },
      ),
    );
  }
  return task(
    "Grow the rows",
    "growing rows",
    eg,
    i === 5
      ? pick(
          "Which row comes next?",
          opts.map((m) => balls(row(m))),
          clue,
          worked,
          {
            model,
            say: speech,
            labels: opts.map((m) => pile(m, "shape")),
            slips: {
              1: "That repeats the last row. How much does each row grow?",
            },
          },
        )
      : count(
          "How many shapes go in the next row?",
          n,
          clue,
          worked,
          {
            model,
            say: speech,
            fill: { capacity: 10, kind: "blocks" },
            slips: { 1: "You made the same row again. Add the new shapes." },
          },
          opts.slice(1),
        ),
  );
}
const details = [
  "It has 3 straight sides.",
  "It has 4 equal sides and 4 square corners.",
  "It has 4 square corners. Two sides are longer.",
  "It has 4 equal sides. Its corners aren't square.",
  "It has 5 straight sides.",
  "It has 6 straight sides.",
  "It has 8 straight sides.",
  "It curves all the way around.",
];
const detailsNames = details.map((v, i) =>
  `It's a ${flatNames[i]}. ${v}`.replace("a octagon", "an octagon"),
);
const tileOptions = (ids: number[], c: string) => ids.map((x) => tileBox(x, c));
function garden(i: number, s: number) {
  const id = s % 8,
    shade = at(colors, id),
    name = flatNames[id];
  const example =
    id === 0
      ? "A square has four sides. You can trace them all."
      : "A triangle has three straight sides and three corners.";
  const clue = "Start at one corner. Trace the edge all the way around.";
  const shape = {
    model: tileBox(id, shade),
    say: "A flat tile. " + details[id],
  };
  const answer = detailsNames[id];
  const demo = tileBox(id, shade, false, true);
  const names = [
    id,
    ...rotate([0, 4, 5, 6, 7], s).filter((x) => x !== id),
  ].slice(0, 4);
  if (i === 1)
    return task(
      "Flat shapes",
      "plane shapes",
      "The face of a drum is flat. The whole drum is solid.",
      pick(
        "Which picture shows a flat shape?",
        [shape.model, solidBox(s % 6), solidBox((s + 1) % 6)],
        "Find a shape with no thickness. A solid takes up space.",
        answer + " It's flat.",
        { labels: [name, solidNames[s % 6], solidNames[(s + 1) % 6]] },
      ),
    );
  if (i === 2 || i === 12) {
    const opts = names.map((j) => flatNames[j]);
    const steps = [
      pick("What's the name of this shape?", opts, clue, answer, {
        ...shape,
        demo,
        slips: Object.fromEntries(
          names
            .slice(1)
            .map((k, r) => [
              r + 1,
              `For ${article(flatNames[k])} ${flatNames[k]}, think of this clue. ${details[k]} Check our tile again.`,
            ]),
        ),
      }),
    ];
    if (i === 12)
      steps.push(
        pick(
          "How can you tell?",
          names.slice(0, 3).map((v) => details[v]),
          clue,
          answer,
          { ...shape, demo },
        ),
      );
    return task("Name the tile", "flat shape name", example, ...steps);
  }
  if ([3, 7, 8].includes(i) && s % 10 >= 2) {
    const v = at([2, 1, 0, 3, 5, 7, 4, 6], s - 2);
    const squareCorners = i === 7;
    const yes = squareCorners ? v === 1 || v === 2 : v === 1 || v === 3;
    const rule = squareCorners
      ? "Check each corner against a book corner."
      : "Count four straight sides. Are they all the same length?";
    const prompt =
      i === 3
        ? "Is this tile a rhombus?"
        : squareCorners
          ? "Does this tile have four square corners?"
          : "Does this tile have four sides that are all the same length?";
    return task(
      i === 3 ? "Rhombuses" : "Check the tile",
      i === 3
        ? "rhombus classification"
        : squareCorners
          ? "square corner test"
          : "equal length test",
      squareCorners
        ? "A window frame usually has four square corners."
        : "Four equal sticks can make a rhombus. The corners can be sharp or square.",
      yesNo(
        prompt,
        yes,
        rule,
        detailsNames[v] +
          (i === 3 ? (yes ? " It’s a rhombus." : " It isn’t a rhombus.") : ""),
        {
          model: tileBox(v, at(colors, v)),
          say: details[v],
          demo: tileBox(v, at(colors, v), false, true),
        },
      ),
    );
  }
  if (i === 3) {
    const goal = s % 2 ? 3 : 1;
    const ids = [goal, 2, s % 3 === 0 ? 4 : 5];
    return task(
      "Rhombuses",
      "four equal sides",
      "A square is a rhombus too. All four sides match.",
      pick(
        "Which shape is a rhombus?",
        tileOptions(ids, shade),
        "Look for four straight sides, all the same length.",
        goal === 1
          ? "The square has four equal sides. That makes it a rhombus."
          : "All four sides match. This rhombus has two sharp corners.",
        {
          labels: ids.map((v) => flatNames[v]),
          slips: {
            1: "This rectangle has two long sides and two short ones. Check all four sides.",
            2: "Check the number of sides first.",
          },
        },
      ),
    );
  }
  if (i === 4) {
    const kind = s % 3 ? "corners" : "straight sides";
    return task(
      "Trace the outline",
      "sides and corners",
      example,
      count(
        `How many ${kind} does this shape have?`,
        sides[id],
        clue,
        `A${id === 6 ? "n" : ""} ${name} has ${sides[id]} ${kind}.`,
        { ...shape, demo },
        [],
        9,
      ),
    );
  }
  if (i === 5 || i === 6) {
    const set = [0, 1, 4, 5, 6];
    const high = s % 2 === 0,
      kind = Math.floor(s / 2) % 2 ? "sides" : "corners";
    const end = Math.floor(s / 4) % 3;
    const trio = set.slice(end, end + 3);
    if (trio.includes(1)) trio[trio.indexOf(1)] = at([1, 2, 3], s);
    const sortGroup = at([1, 2, 3, 4, 5, 6, 0], s);
    const opts =
      i === 6
        ? [
            sortGroup,
            ...set.filter((p) => sides[p] !== sides[sortGroup]).slice(-2),
          ]
        : high
          ? trio.slice().reverse()
          : trio;
    return task(
      "Sort the tiles",
      "compare outlines",
      example,
      pick(
        i === 6
          ? `Which tile goes with the shapes that have ${sides[sortGroup]} ${kind}?`
          : `Which shape has the ${high ? "most" : "fewest"} ${kind}?`,
        tileOptions(opts, shade),
        clue,
        `Count each one. The ${flatNames[opts[0]]} has ${sides[opts[0]]} ${kind}.`,
        {
          labels: opts.map((v) => flatNames[v]),
          demo: tileBox(opts[0], shade, false, true),
        },
      ),
    );
  }
  if (i === 7 || i === 8) {
    const goal = i === 7 ? (s % 2) + 1 : at([1, 3], s),
      opts = [goal, i === 7 ? 3 : 2, i === 7 ? 0 : 4];
    // A regular pentagon also has equal sides, so the question specifies four.
    return task(
      "Check the corners and sides",
      i === 7 ? "right angles" : "equal sides",
      i === 7
        ? "The corner of a book makes a square corner."
        : "A square has four sides of the same length.",
      pick(
        i === 7
          ? "Which tile has four square corners?"
          : "Which tile has four sides, all the same length?",
        tileOptions(opts, shade),
        i === 7
          ? "Look for corners that fit the corner of a book."
          : "Count the sides first. Check if their lengths all match.",
        detailsNames[goal],
        {
          labels: opts.map((v) => flatNames[v]),
          slips: {
            1:
              i === 7
                ? "Look at the point at the top. It's too sharp to fit a book corner."
                : "This tile has long and short sides.",
          },
        },
      ),
    );
  }
  if (i === 9) {
    const target = s % 7,
      open = s % 2 === 1;
    return task(
      "Follow the line",
      "open or closed",
      "A gap in a fence leaves it open. Closing the gap joins both ends.",
      pick(
        "Is this shape open or closed?",
        open ? ["Open", "Closed"] : ["Closed", "Open"],
        "Follow the line. Look for a gap.",
        open
          ? "There's a gap where the ends don't meet. It's open."
          : "Go all the way around. There's no gap, so it's closed.",
        {
          model: tileBox(target, "none", open),
          say: open
            ? "The line has two loose ends."
            : "The line returns to its start.",
        },
      ),
    );
  }
  if (i === 10)
    return task(
      "Look for clues",
      "attributes",
      example,
      pick(
        "Which clue fits this tile?",
        names.map((v) => details[v]),
        clue,
        answer,
        { ...shape, demo },
      ),
    );
  if (i === 11) {
    const group = Math.floor(s / 3) % 3;
    const pair =
      group === 0
        ? [at([1, 2, 3], s), at([1, 2, 3], s + 1)]
        : group === 1
          ? rotate([4, 5, 6], s).slice(0, 2)
          : rotate([0, 4, 5], s).slice(0, 2);
    const opts =
      group === 2
        ? [
            "Both have equal sides.",
            "Both have four sides.",
            "Both have curved edges.",
          ]
        : rotate(
            [
              "Both have four corners.",
              "Both have more than four corners.",
              "Both have a curved edge.",
            ],
            group,
          );
    return task(
      "Compare two tiles",
      "shared attributes",
      example,
      pick(
        "What's true of both tiles?",
        opts,
        clue,
        group === 2
          ? "On each tile, all the sides are the same length."
          : `One tile has ${sides[pair[0]]} corners. The other has ${sides[pair[1]]}.`,
        { model: balls(pair), say: tileList(pair) },
      ),
    );
  }
  if ((i === 13 || i === 14) && s % 8 >= 2) {
    // The two edges that touch are shown at the same scale, separated only by a vertical or horizontal shift.
    const patterns: [string, string, number, number, number, string, string][] =
      [
        [
          "M0 0H42V84H0Z",
          "M42 0H84V84H42Z",
          43,
          0,
          1,
          "Slide the two tall rectangles together along their long sides.",
          "The two matching rectangles make four equal sides and four square corners.",
        ],
        [
          "M0 0H84V28H0Z",
          "M0 28H84V56H0Z",
          0,
          36,
          2,
          "Slide the bottom rectangle up to the top one.",
          "Two wide rectangles make a bigger rectangle. The top is still longer than the side.",
        ],
        [
          "M0 75H45V0Z",
          "M45 0V75H90Z",
          43,
          0,
          0,
          "Join the two straight sides that face each other.",
          "The bottom edges line up. There are three outside corners.",
        ],
        [
          "M0 42L28 0L56 42Z",
          "M0 42H56L28 84Z",
          0,
          36,
          3,
          "Slide the bottom triangle up to meet the top one.",
          "All four sloping sides match. They make a rhombus.",
        ],
        [
          "M0 32L42 0L84 32Z",
          "M0 32H84V82H0Z",
          0,
          36,
          4,
          "Slide the roof onto the house.",
          "Trace the two roof edges, both walls and the floor. Five sides make a pentagon.",
        ],
        [
          "M0 28L26 0H79L105 28Z",
          "M0 28H105L79 56H26Z",
          0,
          36,
          5,
          "Slide these pieces together along their longest sides.",
          "Count the four sloping sides and the top and bottom. The six sides make a hexagon.",
        ],
      ];
    const [one, two, dx, dy, goal, guide, worked] = patterns[(s % 8) - 2];
    const pieces = (joined: boolean) =>
      svg(
        184,
        140,
        g(
          20,
          10,
          path(one, teal) + g(joined ? 0 : dx, joined ? 0 : dy, path(two, sun)),
        ),
      );
    const opts = [goal, ...[0, 4, 5, 7].filter((v) => v !== goal)].slice(0, 3);
    return task(
      "Fit the pieces",
      "compose tiles",
      "Two equal halves of a paper star fit back into one star.",
      pick(
        guide + " What shape do they make?",
        i === 13 ? opts.map((v) => flatNames[v]) : tileOptions(opts, teal),
        "Follow just the outside edges. Don't count the line where the pieces meet.",
        worked,
        {
          model: pieces(false),
          say: guide,
          labels: opts.map((v) => flatNames[v]),
          demo: pieces(true),
        },
      ),
    );
  }
  if (i === 13 || i === 14) {
    const triangles = s % 2 === 0;
    const a = triangles ? "M0 0 H68 L0 68 Z" : "M0 0 H68 V68 H0 Z";
    const b = triangles ? "M68 0 V68 H0 Z" : a;
    const goal = triangles ? 1 : 2;
    const pieces = (joined: boolean) =>
      svg(
        255,
        86,
        g(
          8,
          8,
          path(a, triangles ? teal : blue) +
            g(
              joined ? (triangles ? 0 : 68) : 147,
              0,
              path(b, triangles ? sun : berry),
            ) +
            (joined ? "" : word(106, 42, "+", 27)),
        ),
      );
    const opts = [goal, 0, 7];
    return task(
      "Fit the pieces",
      "compose plane shapes",
      "Two equal halves of a paper star fit back into one star.",
      pick(
        triangles
          ? "Join these triangles along their longest sides. What do you get?"
          : "Fit one whole side of a square against the other square. What can you make?",
        i === 13 ? opts.map((v) => flatNames[v]) : tileOptions(opts, teal),
        "Picture the edges touching. Leave no gaps. Trace the outside.",
        triangles
          ? "The sloping sides meet in the middle. The four outside sides make a square."
          : "The squares share one side. Together they make a long rectangle.",
        {
          model: pieces(false),
          say: triangles ? "Two matching triangles." : "Two matching squares.",
          demo: pieces(true),
          labels: opts.map((v) => flatNames[v]),
        },
      ),
    );
  }
  const [object, goal] = at<[string, number]>(
    [
      ["round coin", 7],
      ["square napkin", 1],
      ["piece of square toast cut from one corner to the opposite corner", 0],
      ["long, rectangular door", 2],
      ["six-sided honeycomb cell", 5],
      ["stop sign with eight sides", 6],
      ["house with a pointed roof and four corners below the roof", 4],
      ["wheel seen from the side", 7],
    ],
    s,
  );
  const opts = [
    goal,
    ...[7, 5, 0, 2].filter((v) => v !== goal && !(goal === 1 && v === 2)),
  ].slice(0, 3);
  return task(
    "Shapes around us",
    "real objects",
    example,
    pick(
      `Which shape looks like a ${object}?`,
      tileOptions(opts, shade),
      clue,
      detailsNames[goal],
      { labels: opts.map((v) => flatNames[v]) },
    ),
  );
}

// Buried city • combine polyhedra and objects with curved surfaces.
const solidNames = [
  "cube",
  "rectangular prism",
  "square pyramid",
  "sphere",
  "cylinder",
  "cone",
  "triangular prism",
];
const attributes = [
  "It has six square faces.",
  "Its six faces are rectangles. Some are longer than others.",
  "Four triangles meet at the top. The bottom is a square.",
  "It curves all around. It has no flat faces.",
  "It has two flat circles and a curved side.",
  "It has one flat circle and a point.",
  "It has two triangle faces and three rectangle faces.",
];
const obj = [
  ["toy block with six square faces", "number cube from a board game"],
  ["long shoebox", "brick"],
  [
    "tent with four triangle walls and a square base",
    "glass roof with a square base and four triangles",
  ],
  ["marble", "soccer ball"],
  ["can of beans", "drum"],
  ["party hat", "ice cream cone"],
  ["tent with two triangle ends", "box with two triangle ends"],
];
function solid(id: number, color = teal, back = false) {
  const hidden = (d: string) =>
    back
      ? ' <g stroke-dasharray="4 4">' + path(d, "none", ink, 1.8) + "</g>"
      : "";
  const prism = (a: number, b: number, d: number) => {
    const top = `M${-a} ${-b}l${d} -14h${2 * a}l-${d} 14Z`;
    const side = `M${a} ${-b}l${d} -14v${b * 2}l-${d} 14Z`;
    return g(
      -d / 2,
      7,
      path(top, "#fff7d8") +
        path(side, "#6892bb") +
        box(-a, -b, 2 * a, 2 * b, color) +
        hidden(`M${-a} ${b}l${d} -14h${a * 2}M${-a + d} ${b - 14}v-${2 * b}`),
    );
  };
  const ellipse = `<ellipse cx="0" cy="-27" rx="35" ry="11" stroke="${ink}" stroke-width="2" fill="#fff7d8"/>`;
  switch (id) {
    case 0:
      return prism(29, 29, 17);
    case 1:
      return prism(37, 22, 16);
    case 2:
      return (
        path("M-45 35L0 -42L19 35Z", color) +
        path("M19 35L0 -42L44 12Z", "#6892bb") +
        hidden("M-45 35L-20 12H44M-20 12L0 -42")
      );
    case 3:
      return (
        circle(0, 0, 40, color) +
        path("M-32 23Q27 47 34 -19A39 39 0 0 1 -32 23", "#20457444", "none") +
        path("M-28 -8 Q-23 -23 -10 -26", "none", "#fff", 6)
      );
    case 4:
      return (
        path("M-35 -27V27 A35 11 0 0 0 35 27 V-27Z", color) +
        path("M-24 -23V25", "none", "#ffffff99", 5) +
        ellipse
      );
    case 5:
      return (
        path("M0 -40 L-36 26 A36 13 0 0 0 36 26Z", color) +
        path("M-5 -12L-20 23", "none", "#fff8e9", 5) +
        path("M-36 26A36 12 0 0 1 36 26", "none", ink, 1.6)
      );
    default:
      return (
        path("M-46 37 L-20 -18 L6 37Z", color) +
        path("M-20 -18 L19 -39 L45 16 L6 37Z", "#6892bb") +
        hidden("M-46 37L-7 16H45M-7 16L19 -39")
      );
  }
}
function solidBox(id: number, h = false, color = teal) {
  return svg(100, 100, g(50, 50, solid(id, color, h)));
}
function stack(w: number, h: number) {
  // Front view plus the visible top and side surfaces of a single layer.
  return g(
    0,
    10,
    seq(h, (y) =>
      seq(w, (x) =>
        g(
          x * 34,
          (h - y - 1) * 34,
          box(0, 0, 34, 34, teal) +
            (y === h - 1 ? path("M0 0L12 -10H46L34 0Z", "#fff2bd") : "") +
            (x === w - 1 ? path("M34 34L46 24V-10L34 0Z", "#729cc4") : ""),
        ),
      ),
    ),
  );
}
function city(i: number, s: number) {
  const id = s % 7,
    name = solidNames[id],
    shade = at(colors, id);
  const opts = [
    id,
    ...rotate([2, 3, 4, 5, 6], Math.floor(s / 7)).filter((v) => v !== id),
  ].slice(0, 4);
  const ex =
    "A round ball can roll any way you push it. A box stands on a flat face.";
  const clue = "Look for flat faces and curved surfaces. Look underneath, too.";
  const note = `It's a ${name}. ${attributes[id]}`;
  const model = { model: solidBox(id, false, shade), say: attributes[id] };
  const options = (a: number[]) => a.map((v) => solidBox(v, false, shade));
  const labels = (a: number[]) => a.map((v) => solidNames[v]);
  if (i === 1) {
    const flat = s % 2 === 0;
    return task(
      "Flat or solid?",
      "dimensions",
      ex,
      pick(
        "Is this shape flat or solid?",
        flat ? ["Flat", "Solid"] : ["Solid", "Flat"],
        "A flat shape has no thickness. A solid takes up space.",
        flat ? `The ${flatNames[id]} is flat.` : `A ${name} is solid.`,
        flat ? { model: tileBox(id, shade), say: details[id] } : model,
      ),
    );
  }
  if (i === 2 && s % 10 >= 2) {
    const [x, feature] = at<[number, string]>(
      [
        [0, "cube"],
        [1, "cube"],
        [6, "rectangular prism"],
        [2, "rectangular prism"],
        [0, "rectangular prism"],
        [1, "rectangular prism"],
        [4, "cube"],
        [5, "cube"],
      ],
      s - 2,
    );
    const matches = x === 0 || (x === 1 && feature === "rectangular prism");
    const coach =
      feature === "cube"
        ? "A cube has six square faces. Check all the faces."
        : "Check for six rectangle faces. A square counts as a rectangle too.";
    return task(
      "Identify the box",
      "rectangular faces",
      "A square has four square corners. That makes it a special rectangle.",
      yesNo(
        `Is this solid a ${feature}?`,
        matches,
        coach,
        attributes[x] +
          (x === 0 && feature === "rectangular prism"
            ? " Each square is a rectangle too, so a cube is a rectangular prism."
            : matches
              ? ` It’s a ${feature}.`
              : ` It isn’t a ${feature}.`),
        { model: solidBox(x, true, at(colors, x)), say: attributes[x] },
      ),
    );
  }
  if (i === 2) {
    const cube = s % 2 === 0,
      ids = cube ? [0, 1, 6] : [1, 0, 2];
    return task(
      "Check the faces",
      "box shapes",
      "A cube is a special rectangular prism. All of its faces are squares.",
      pick(
        cube
          ? "Which box is a cube?"
          : "Which rectangular prism has some long faces that aren't squares?",
        options(ids),
        "Compare the faces. A cube has six equal square faces.",
        cube
          ? "All the faces are equal squares, so this is a cube."
          : "The long box has six faces. Some are long rectangles.",
        { labels: labels(ids) },
      ),
    );
  }
  if (i === 3)
    return task(
      "Find a solid",
      "identify solids",
      ex,
      pick(`Which solid is a ${name}?`, options(opts), clue, note, {
        labels: opts.map((v) => attributes[v]),
      }),
    );
  if (i === 4 || i === 10) {
    const steps = [
      pick("What's the name of this solid?", labels(opts), clue, note, {
        ...model,
        slips: Object.fromEntries(
          opts
            .slice(1)
            .map((v, n) => [
              n + 1,
              `Think about a ${solidNames[v]}. ${attributes[v]} Does that match?`,
            ]),
        ),
      }),
    ];
    if (i === 10)
      steps.push(
        pick(
          `How can you tell it's a ${name}?`,
          opts.map((v) => attributes[v]),
          clue,
          note,
          model,
        ),
      );
    return task("Name the solid", "solid names", ex, ...steps);
  }
  if (i === 5 || i === 6) {
    // Restrict edges/faces/vertices to polyhedra to avoid varying conventions for curved surfaces.
    const data: number[][] = [
      [8, 12, 6],
      [8, 12, 6],
      [5, 8, 5],
      [],
      [],
      [],
      [6, 9, 5],
    ];
    const key = Math.floor(s / 4) % 3,
      feat = ["vertices", "edges", "faces"][key],
      ids = rotate([0, 2, 1, 6], s),
      x = ids[0],
      y = ids[1 + (Math.floor(s / 12) % 3)],
      a = data[x][key],
      b = data[y][key];
    const tip = [
      "Vertices are corners. Count the back corners too.",
      "An edge joins two faces. Look for the hidden edges too.",
      "Count every flat face, even the one on the bottom.",
    ][key];
    const fact = (p: number) =>
      `A ${solidNames[p]} has ${data[p][key]} ${feat}.`;
    const marks = svg(
      264,
      106,
      g(60, 55, solid(x, teal, true)) +
        g(200, 55, solid(y, sun, true)) +
        word(12, 24, "A") +
        word(150, 24, "B"),
    );
    return task(
      "Check the hidden parts",
      feat,
      "The side of a box is a face. Two faces meet at an edge.",
      i === 5
        ? count(
            `How many ${feat} does this solid have?`,
            a,
            tip,
            fact(x),
            {
              model: solidBox(x, true, shade),
              say: solidNames[x],
              slips: { 1: tip },
            },
            [...data[x].filter((q) => q !== a), a - 1],
          )
        : pick(
            `Which solid has more ${feat}?`,
            rotate(["A", "B", "They're equal"], a > b ? 0 : a < b ? 1 : 2),
            tip,
            fact(x) + " " + fact(y),
            {
              model: marks,
              say: `A is a ${solidNames[x]}. B is a ${solidNames[y]}.`,
            },
          ),
    );
  }
  if (i === 7 || i === 8) {
    const surfaces: [number, string, number][] = [
      [0, "the bottom", 1],
      [1, "the wide front", 2],
      [2, "the bottom", 1],
      [6, "the front", 0],
      [2, "the front", 0],
      [6, "the long side", 2],
      [0, "the top", 1],
      [1, "the long top", 2],
    ];
    if (i === 8) surfaces.push([4, "the bottom", 7], [5, "the bottom", 7]);
    const [x, what, face] = at(surfaces, s);
    const ids = [face, ...[0, 7, 4, 5].filter((q) => q !== face)].slice(0, 3);
    const who = solidNames[x];
    return task(
      "Trace one face",
      "solid to outline",
      "The end of a can leaves a circle in sand.",
      pick(
        i === 7
          ? `What shape is ${what} face of this ${who}?`
          : `Trace ${what} of this ${who}. What shape will you draw?`,
        tileOptions(ids, teal),
        `Think of pressing ${what} onto paper. Ignore the rest of the solid.`,
        `The outline is a ${flatNames[face]}.`,
        {
          model: solidBox(x, false, at(colors, x)),
          say: who,
          labels: ids.map((v) => flatNames[v]),
        },
      ),
    );
  }
  if (i === 9)
    return task(
      "Study a solid",
      "solid attributes",
      ex,
      pick(
        "Which clue fits this solid?",
        opts.slice(0, 3).map((v) => attributes[v]),
        clue,
        note,
        model,
      ),
    );
  if (i === 11) {
    const smooth = s % 2 === 0;
    const cat = at([3, 4, 5], s),
      flat = at([0, 1, 2, 6], Math.floor(s / 2));
    const ids = smooth
      ? [cat, flat, flat === 0 ? 2 : 0]
      : [flat, cat, cat === 3 ? 4 : 3];
    return task(
      "Sort the solids",
      "solid sorting",
      ex,
      pick(
        smooth
          ? "Which solid belongs in the group with curved surfaces?"
          : "Which solid belongs with the shapes that have only flat faces?",
        options(ids),
        clue,
        attributes[ids[0]],
        { labels: labels(ids) },
      ),
    );
  }
  if (i === 12 || i === 13) {
    const w = 2 + (s % (i === 12 ? 7 : 3)),
      h = i === 12 ? 1 : 2 + (Math.floor(s / 3) % 3);
    const show = (w: number, h: number) =>
      svg(34 * w + 20, 34 * h + 18, g(4, 4, stack(w, h)));
    const n = w * h;
    const boxes = [
      [w, h],
      [w + 1, h],
      [w, h + 1],
    ];
    const model = {
      model: show(w, h),
      say: `${h} ${h === 1 ? "row" : "rows"} of ${w} cubes.`,
    };
    return task(
      "Build with blocks",
      "compose solids",
      "Two cubes side by side make a longer box.",
      pick(
        `Make ${h === 1 ? "one row" : h + " rows"} of ${w} cubes. Which building matches?`,
        boxes.map(([u, v]) => show(u, v)),
        "Check the bottom row first. Then count how many rows are stacked.",
        `Each row has ${w} cubes. Look for ${h === 1 ? "one row" : h + " rows"}.`,
        { labels: boxes.map(([u, v]) => pile(v, "row") + " of " + u) },
      ),
      count(
        "How many little cubes make the whole building?",
        n,
        "Count each row once. The side and top are parts of the same cubes.",
        `${pile(h, "row")} of ${w} cubes ${h === 1 ? "makes" : "make"} ${n} cubes.`,
        {
          ...model,
          fill: { capacity: Math.max(12, n), kind: "blocks" },
          slips: {
            1: "Each cube has more than one face. Count just the front faces.",
          },
        },
        [n + w],
      ),
    );
  }
  const item = at(obj[id], Math.floor(s / 7)),
    sn = `The ${item} looks like a ${name}. ${attributes[id]}`;
  if (i === 14)
    return task(
      "Solids around us",
      "object to solid",
      ex,
      pick(
        `Which solid looks like ${article(item)} ${item}?`,
        options(opts),
        clue,
        sn,
        { labels: labels(opts) },
      ),
    );
  if (i === 15)
    return task(
      "Find a match",
      "solid to object",
      ex,
      pick(
        `Which object looks like this ${name}?`,
        opts.slice(0, 3).map((v) => at(obj[v], Math.floor(s / 7))),
        clue,
        sn,
        model,
      ),
    );
  return task(
    "Look inside an object",
    "object parts",
    ex,
    pick(
      `What solid would you use to model ${article(item)} ${item}?`,
      labels(opts),
      clue,
      sn,
      { demo: solidBox(id) },
    ),
    pick(
      `Why does that solid fit the ${item}?`,
      opts.slice(0, 3).map((v) => attributes[v]),
      clue,
      sn,
      model,
    ),
  );
}

// One circle sorts by outline, the other by a dot. Color is never the rule.
function venn(i: number, s: number) {
  const type = at([0, 1, 7], s),
    other = type === 0 ? 7 : 0,
    label = flatNames[type];
  const n = [
    1 + (s % 4),
    1 + (Math.floor(s / 4) % 3),
    1 + (Math.floor(s / 12) % 4),
  ];

  const member = (j: number) =>
    tile(j === 2 ? other : type, j === 2 ? sun : teal) +
    (j ? circle(0, 0, 15, ink) : "");
  const model = svg(
    315,
    176,
    word(92, 18, label + "s", 17) +
      word(220, 18, "With a dot", 17) +
      circle(114, 99, 75, "#66cbb52d") +
      circle(200, 99, 75, "#e7b94f33") +
      n
        .map((v, r) =>
          seq(v, (k) => {
            const loc =
              r === 1
                ? [157, 99 + (k - (v - 1) / 2) * 32]
                : [(r ? 213 : 69) + 32 * (k % 2), 81 + 36 * Math.floor(k / 2)];
            return g(loc[0], loc[1], member(r), 0.3);
          }),
        )
        .join(""),
  );
  const summary = `Left only, ${n[0]}. In both, ${n[1]}. Right only, ${n[2]}.`;
  const clue = "The space in the middle belongs to both circles.";
  const eg =
    "A bird with spots belongs with birds and with spotted animals. It goes in the middle.";
  if (i === 1) {
    const zone = Math.floor(s / 3) % 3;
    const query = [
      "are inside both circles",
      "are in the left circle, including the middle",
      "have a dot",
    ];
    const x = n[1] + (zone === 0 ? 0 : n[zone === 1 ? 0 : 2]);
    return task(
      "Count inside the loops",
      "Venn counts",
      eg,
      count(
        `How many shapes ${query[zone]}?`,
        x,
        clue,
        zone === 0
          ? `There ${x === 1 ? "is" : "are"} ${pile(x, "shape")} in the middle.`
          : `Count both parts of that circle. ${n[zone === 1 ? 0 : 2]} + ${n[1]} = ${x}.`,
        {
          model,
          say: summary,
          slips: {
            1:
              zone === 0
                ? "You counted more than the middle. Look inside both loops at once."
                : "Remember the middle. It belongs to both groups.",
          },
        },
        [zone === 0 ? n[0] + n[1] : n[zone === 1 ? 0 : 2]],
        9,
      ),
    );
  }
  const x = at([0, 1, 2], Math.floor(s / 3));
  const specimen = `${article(flatNames[x === 2 ? other : type])} ${flatNames[x === 2 ? other : type]} ${x === 0 ? "without" : "with"} a dot`;
  return task(
    "Sort into loops",
    "Venn groups",
    eg,
    pick(
      `Where would you put ${specimen}?`,
      rotate(["Left only", "In the middle", "Right only"], x),
      `The left circle is for ${label}s. The right circle is for shapes with dots. ${clue}`,
      x === 1
        ? "It fits both groups, so put it in the middle."
        : x === 0
          ? "It fits only the left group. There's no dot."
          : `It has a dot, but it isn't a ${label}. It belongs on the right.`,
      {
        model: `<div style="display:flex;align-items:center">${model}${svg(100, 100, g(50, 50, member(x)), 80)}</div>`,
        say: `On the left, ${label}s. On the right, shapes with dots. ${summary}`,
      },
    ),
  );
}
function share(n: number, method: number, unequal = false) {
  // Equal-area strips, grid and diagonals. A mismatched first edge is a deliberate foil.
  const w = 120,
    h = 76;
  const horizontal = method % 4 === 1;
  if (method % 4 === 2 && n === 4) {
    const x = unequal ? 39 : 60;
    return (
      box(0, 0, w, h, "#fff8dc") +
      box(0, 0, x, 38, teal) +
      path(`M${x} 0v76 M0 38h120`)
    );
  }
  if (method % 4 === 3 && n !== 3) {
    const y = unequal ? 49 : 76;
    return (
      box(0, 0, w, h, "#fff8dc") +
      path(n === 2 ? `M0 0H120V${y}Z` : `M0 0H120L60 ${y / 2}Z`, teal) +
      path(`M0 0L120 ${y}${n === 4 ? " M120 0L0 " + y : ""}`)
    );
  }
  const dim = horizontal ? h : w;
  const cut = (t: number) =>
    (t * dim) / n + (unequal && t === 1 ? dim / (n * 2) : 0);
  return seq(n, (k) => {
    const color = k === 0 ? teal : "#fff8dc";
    return horizontal
      ? box(0, cut(k), w, cut(k + 1) - cut(k), color)
      : box(cut(k), 0, cut(k + 1) - cut(k), h, color);
  });
}
const shareName = ["", "", "halves", "thirds", "fourths"];
const shareWord = ["", "", "half", "third", "fourth"];
function fractions(i: number, s: number) {
  const method = Math.floor(s / 2) % 4;
  const n =
    i === 2
      ? 2 + (s % 3)
      : [3, 6].includes(i)
        ? 2
        : [4, 7].includes(i)
          ? 4
          : s % 2
            ? 2
            : 4;
  const other = n === 4 ? 2 : 4;
  const ex =
    n === 2
      ? "A banner shared fairly by four teams gives each team one fourth."
      : "Two equal parts make halves. Each friend gets one half.";
  const clue =
    "Count the parts and check their sizes. Could each friend get the same amount?";
  const why = `The ${n} parts are the same size. Each part is one ${shareWord[n]}.`;
  const panel = (q: number, m: number = method, bad = false) =>
    svg(132, 88, g(6, 6, share(q, m, bad)));
  const mixed = [panel(n), panel(n, method, true), panel(other)];
  const labels = [
    `${n} equal parts`,
    `${n} parts of different sizes`,
    `${other} equal parts`,
  ];
  const slips = {
    1: "The number of parts fits, but look at their sizes. Is the share fair?",
    2: "Those pieces are equal. Count how many you need.",
  };
  if (i <= 2) {
    const bad = Math.floor(s / 3) % 2 === 1;
    return task(
      "Share fairly",
      "equal parts",
      ex,
      yesNo(
        `Is this banner split into ${n} equal parts?`,
        !bad,
        clue,
        bad
          ? "The pieces aren't all the same size. A fair share gives everyone the same amount."
          : why,
        {
          model: panel(n, method, bad),
          say: labels[bad ? 1 : 0],
          demo: panel(n),
        },
      ),
      pick(
        `Each friend gets one piece. Which banner has ${n} equal pieces?`,
        mixed,
        clue,
        why,
        {
          labels,
          slips,
        },
      ),
    );
  }
  if (i <= 5 && Math.floor(s / 8) % 2 === 1) {
    const m = s % 4;
    const bad = Math.floor(s / 4) % 2 === 0;
    // Keep the same number of pieces but make a shaded piece the wrong size.
    return task(
      "Check the shaded part",
      "reason about equal shares",
      ex,
      yesNo(
        `Is the shaded part one ${shareWord[n]} of the whole banner?`,
        !bad,
        clue,
        bad
          ? `There are ${n} pieces, but their sizes don't match. The shaded part is ${m === 3 ? "smaller" : "bigger"} than one ${shareWord[n]}.`
          : why,
        {
          model: panel(n, m, bad),
          say: `A banner has ${n} parts. One is shaded. The parts ${bad ? "differ in size" : "match in size"}.`,
          demo: panel(n, m),
        },
      ),
    );
  }
  if (i <= 5)
    return task(
      "Find equal shares",
      "identify " + shareName[n],
      ex,
      pick(`Which banner shows ${shareName[n]}?`, mixed, clue, why, {
        labels,
        slips,
      }),
      pick(
        "How much of this whole banner is shaded?",
        ["One " + shareWord[n], "One " + shareWord[other], "The whole banner"],
        "Give each equal piece the same name. Count the shaded ones.",
        why,
        { model: panel(n), say: labels[0] + ". One part is shaded." },
      ),
    );
  if (i <= 9) {
    // A 4-unit strip has three possible seams. Only equal spacing works.
    const across = Math.floor(s / 6) % 2 === 1;
    const guides = across
      ? svg(
          143,
          164,
          box(8, 2, 90, 160, "#fff8dc") +
            seq(3, (k) =>
              g(
                0,
                42 + k * 40,
                '<g stroke-dasharray="4 5">' +
                  path("M8 0h90", "none", "#407294") +
                  "</g>" +
                  word(120, 6, "ABC"[k], 19),
              ),
            ),
        )
      : svg(
          280,
          114,
          box(16, 8, 248, 71, "#fff8dc") +
            seq(3, (k) =>
              g(
                78 + k * 62,
                0,
                '<g stroke-dasharray="4 5">' +
                  path("M0 9v69", "none", "#407294") +
                  "</g>" +
                  word(0, 104, "ABC"[k], 20),
              ),
            ),
        );
    const first = pick(
      `Where would you cut to make ${shareName[n]}? The dotted lines show where you can cut.`,
      n === 2 ? ["B", "A", "C", "A and C"] : ["A, B and C", "B", "A and C"],
      "Picture the pieces after each cut. Check their sizes.",
      n === 2
        ? "One cut in the middle gives you two equal pieces."
        : "Use all three cuts. The four pieces have the same size.",
      {
        model: guides,
        say: across
          ? "Three evenly spaced lines. A is at the top, B is in the middle and C is at the bottom."
          : "Three evenly spaced lines. A is on the left, B is in the middle and C is on the right.",
        demo: panel(n, across ? 1 : 0),
        slips: {
          1:
            n === 2
              ? "A is closer to the edge. Which line is in the middle?"
              : "That makes two pieces. You still need to split each piece in half.",
          2:
            n === 2
              ? "C is closer to the edge. Which line is in the middle?"
              : "Two cuts across this strip make three parts.",
        },
      },
    );
    const alt = across
      ? method === 1
        ? 0
        : method
      : method === 0
        ? 1
        : method;
    const parts = 2 + (Math.floor(s / 2) % 4),
      panels = parts * n;
    const show = (filled: number) =>
      svg(
        24 * panels + 8,
        36,
        seq(panels, (k) =>
          box(4 + 24 * k, 5, 24, 24, k < filled ? teal : "#fff8dc"),
        ),
      );
    const third = count(
      `The long banner has ${panels} squares. Split it into ${shareName[n]}. How many squares are in one ${shareWord[n]}?`,
      parts,
      "Give one square to each friend. Take turns until every square has a home.",
      `Share ${panels} squares equally among ${n} friends. Each friend gets ${parts}.`,
      {
        model: show(0),
        say: `${panels} blank squares in one row.`,
        demo: show(parts),
        fill: { capacity: panels, kind: "blocks" },
        slips: {
          1: "That's the whole banner. Split the squares into equal groups.",
        },
      },
      [panels],
      panels,
    );
    return task(
      "Cut a banner",
      "partition into " + shareName[n],
      ex,
      first,
      pick(
        `Which other way can you make ${shareName[n]}?`,
        [
          panel(n, alt === 2 && n === 2 ? 3 : alt),
          panel(n, alt, true),
          panel(other, alt),
        ],
        clue,
        why,
        { labels, slips },
      ),
      third,
    );
  }
  const halves = s % 2 === 0;
  return task(
    "Compare shares",
    "same-size wholes",
    "Share one cake among more people. Each person gets a smaller piece.",
    pick(
      `Both banners are the same size. Which shaded piece is ${halves ? "larger" : "smaller"}?`,
      halves
        ? ["One half", "One fourth", "They're equal"]
        : ["One fourth", "One half", "They're equal"],
      "Compare the shaded areas. Look at how much space each takes up.",
      "Two fourths cover a half. One fourth is smaller than one half.",
      {
        model: svg(
          272,
          88,
          g(6, 6, share(2, method)) + g(146, 6, share(4, method)),
        ),
        say: "One banner has one half shaded. The other has one fourth shaded.",
        slips: {
          1: "Four is a bigger number, but four friends each get less of the same banner.",
          2: "The whole banners match. Check just the shaded pieces.",
        },
      },
    ),
  );
}
const groups: Record<string, [(i: number, s: number) => FieldTask, number]> = {
  HH: [market, 12],
  II: [census, 14],
  JJ: [patterns, 5],
  KK: [garden, 15],
  LL: [city, 16],
  MM: [venn, 2],
  NN: [fractions, 10],
  OO: [life, 3],
};
export const make: Maker = (code, seed) => {
  const [type, v] = code.split("."),
    i = Number(v),
    group = groups[type];
  if (
    !group ||
    !Number.isInteger(i) ||
    i < 1 ||
    i > group[1] ||
    !Number.isSafeInteger(seed) ||
    seed < 0
  )
    throw Error("Unknown garden task or seed: " + code);
  return group[0](i, seed);
};

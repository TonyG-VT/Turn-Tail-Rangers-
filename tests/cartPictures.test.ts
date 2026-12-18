import { expect, it, vi } from "vitest";
import {
  answer,
  lessons,
  question,
  readiness,
  submitWork,
  work,
  type Problem,
} from "../src/academy";
import { createExpedition } from "../src/expedition";
import { checkLoad, editLoad, loadItem, loadItems, openLoad } from "../src/east/loads";
import { loadView } from "../src/east/loadView";
import { handleWork, message, school } from "../src/trailUI";
import lines from "../src/lines.json";

vi.mock("../src/sound", () => ({ image: (id: string) => id }));

const spoken = new Set(Object.values(lines));
const example = (q: Problem) => {
  const s = createExpedition("fox");
  const w = (s.work = work(q, "ready"));
  return { w, draw: () => school(s) };
};

it("asks for every full cart and only the loose crystals that are there", () => {
  const fixed = [...readiness, ...lessons.flat()].filter(
    (q) => q.form === "read",
  );
  expect(fixed.map((q) => q.a)).toEqual([
    14, 12, 13, 19, 14, 40, 80, 32, 52, 89,
  ]);
  expect(fixed.every((q) => q.what === "crystals")).toBe(true);
  // The generator can also make any teen, whole ten or number from 20 to 99.
  const generated = Array.from({ length: 90 }, (_, i) => {
    const n = i + 10;
    return question(n % 10 === 0 ? 3 : n < 20 ? 2 : 4, "read", n);
  });
  for (const q of [...fixed, ...generated]) {
    const { w, draw } = example(q);
    const units = q.a % 10;
    const carts = Math.floor(q.a / 10);
    const expected =
      units === 0
        ? "Count ten crystals for each cart. How many in all?"
        : units === 1
          ? "Count ten crystals for each cart, then add the loose crystal. How many in all?"
          : "Count ten crystals for each cart, then add the loose ones. How many in all?";
    expect(q.label).toBe(expected);
    expect(message(w)).toBe(expected);
    expect(spoken.has(expected)).toBe(true);
    expect(answer(q)).toEqual([carts * 10 + units]);
    const main = draw();
    expect(main.match(/src="cart"/g)).toHaveLength(carts);
    expect(main.match(/<b>10<\/b>/g)).toHaveLength(carts);
    expect(main.match(/src="crystal"/g) ?? []).toHaveLength(units);
    w.hints = 2;
    expect(message(w)).toBe(
      "Count by tens first. Then count the loose crystals.",
    );
    const coach = draw().split('class="xcoach"')[1];
    expect(coach.match(/src="cart"/g)).toHaveLength(carts);
    expect(coach.match(/src="crystal"/g) ?? []).toHaveLength(units);
    expect(coach).not.toContain("bundle");
  }
});

it("refreshes old draft wording and keeps the 10 → hint → 14 retry intact", () => {
  const { w, draw } = example({ ...readiness[2], label: "old draft wording" });
  expect(message(w)).toBe(readiness[2].label);
  expect(draw()).toContain(`<h2>${message(w)}</h2>`);
  handleWork(w, "touch", 2);
  expect(draw().match(/gem crystal dim/g)).toHaveLength(1);
  handleWork(w, "inspect", 0);
  expect(draw().match(/src="crystal"/g)).toHaveLength(14);
  w.counts[0] = 10;
  expect(submitWork(w)).toBe("miss");
  expect(w.errors).toEqual(["Missed loose ones"]);
  handleWork(w, "hint", 0);
  expect(draw()).toContain(
    "Count by tens first. Then count the loose crystals.",
  );
  w.counts[0] = 14;
  expect(submitWork(w)).toBe("ok");
});

it("uses stones throughout packing, including the extra-cart response", () => {
  const { w, draw } = example(lessons[5][5]);
  w.counts = [7, 1, 0];
  expect(submitWork(w)).toBe("miss");
  expect(message(w)).toBe(
    "Each cart holds ten stones. Try taking one cart away.",
  );
  expect(spoken.has(message(w))).toBe(true);
  expect(draw()).not.toContain("crystal");
  handleWork(w, "minus", 0);
  handleWork(w, "hint", 0);
  expect(draw().match(/src="token16"/g)).toHaveLength(2);
  expect(draw()).toContain("61 stones");
  expect(draw()).toContain("loose stones");
});

it("keeps the rod and its individual blocks distinct from crystals", () => {
  const { w, draw } = example(question(2, "rods", 16));
  expect(draw().match(/gem block/g)).toHaveLength(6);
  handleWork(w, "inspect", 0);
  expect(draw().match(/gem block/g)).toHaveLength(16);
  expect(draw()).not.toContain("crystal");
});

it("dims the given berries in the coaching picture", () => {
  const { w, draw } = example(readiness[1]);
  w.hints = 2;
  const coach = draw().split('class="xcoach"')[1];
  expect(coach.match(/src="berry"/g)).toHaveLength(5);
  expect(coach.match(/gem berry dim/g)).toHaveLength(2);
});

it("moves a blue spark to the tray without adding a countable spark", () => {
  for (const q of lessons[1]) {
    const { w, draw } = example(q);
    w.hints = 1;
    expect(draw().match(/class="gem spark"/g)).toHaveLength(q.a + q.b);
    handleWork(w, "move", 0);
    const html = draw();
    expect(html.match(/class="gem spark"/g)).toHaveLength(q.a + q.b);
    expect(html.match(/class="gem spark dim"/g)).toHaveLength(1);
    expect(html).toContain('<i class="sky"><svg class="gem spark"');
  }
});

it("renders Eastbank load pictures accurately, fades aids, hides totals and keeps stones/rods distinct", () => {
  const art = (name: string) => name;
  // Read boards show exact cart and crystal counts without leaking the total until accepted.
  for (const p of loadItems.filter((x) => x.form === "read")) {
    const job = openLoad({
      stop: 16,
      item: p.item,
      source: "practice",
      parked: true,
      pair: ["fox", "pup"],
      attempt: 1,
      warnedCost: 0,
    });
    const html = loadView(job, { art });
    expect(html.match(/src="cart"/g) ?? []).toHaveLength(p.tens);
    expect(html.match(/src="crystal"/g) ?? []).toHaveLength(p.ones + 1); // +1 target icon
    expect(html.match(/class="load-ten-pill">10</g) ?? []).toHaveLength(p.tens);
    expect(html).toContain('data-hidden="true"');
    // Reduced read keeps carts/crystals but removes the 10 badges.
    const reduced = { ...job, draft: { ...job.draft, picture: "reduced" as const } };
    const reducedHtml = loadView(reduced, { art });
    expect(reducedHtml.match(/src="cart"/g) ?? []).toHaveLength(p.tens);
    expect(reducedHtml).not.toContain("load-ten-pill");
    // Opening a cart reveals the 2x5 ten-frame of 10 crystals inside.
    const opened = editLoad(job, "open:0");
    const openHtml = loadView(opened, { art });
    expect(openHtml).toContain("load-tenframe");
    expect(openHtml.match(/class="load-slot"/g)).toHaveLength(10);
  }

  // Rods boards keep segmented blocks distinct from crystals and never mention crystals.
  for (const p of loadItems.filter((x) => x.form === "rods")) {
    const job = openLoad({
      stop: 5,
      item: p.item,
      source: "practice",
      parked: true,
      pair: ["fox", "pup"],
      attempt: 1,
      warnedCost: 0,
    });
    const html = loadView(job, { art });
    expect(html.match(/class="load-rod"/g) ?? []).toHaveLength(p.tens);
    expect(html.match(/class="load-cube /g) ?? []).toHaveLength(p.ones + 1); // +1 target icon
    expect(html.toLowerCase()).not.toContain("crystal");
    expect(html).not.toContain("Open cart");
  }

  // D06 uses stones (token16) throughout and never mentions crystals.
  const d06 = openLoad({
    stop: 20,
    item: "D06",
    source: "practice",
    parked: true,
    pair: ["fox", "pup"],
    attempt: 1,
    warnedCost: 0,
  });
  const d06Html = loadView(d06, { art });
  expect(d06Html).toContain('src="token16"');
  expect(d06Html).toContain("Loose stones");
  expect(d06Html.toLowerCase()).not.toContain("crystal");

  // AA.7 starts with numeral alone; Help restores the picture; acceptance shows shipment + equality.
  const d04 = openLoad({
    stop: 20,
    item: "D04",
    source: "story",
    parked: true,
    pair: ["fox", "pup"],
    attempt: 1,
    warnedCost: 0,
  });
  const plainHtml = loadView(d04, { art });
  expect(plainHtml).toContain("load-stage-plain");
  expect(plainHtml).not.toContain('src="cart"');
  expect(plainHtml).not.toContain('src="crystal"');
  // Help on AA.7 shows the one-cart reference guide and keeps the numeral (never gives away 6 carts + 7 crystals).
  const helpedHtml = loadView(editLoad(d04, "help"), { art });
  expect(helpedHtml.match(/src="cart"/g)).toHaveLength(1);
  expect(helpedHtml).toContain("load-guide");
  expect(helpedHtml).toContain("<strong>67</strong>");
  let solved = editLoad(editLoad(d04, "digit:6"), "field:1");
  solved = checkLoad(editLoad(solved, "digit:7"), 2000);
  const doneHtml = loadView(solved, { art });
  expect(doneHtml).toContain("67 = 60 + 7");
  expect(doneHtml.match(/src="cart"/g)).toHaveLength(6);

  // Split (C04) displays 43 movable crystals without pre-filling fields.
  const c04 = openLoad({
    stop: 18,
    item: "C04",
    source: "story",
    parked: true,
    pair: ["fox", "pup"],
    attempt: 1,
    warnedCost: 0,
  });
  const c04Html = loadView(c04, { art });
  expect(c04Html.match(/class="load-split-gem /g)).toHaveLength(loadItem("C04").total);
  expect(c04Html).not.toContain("43 =");

  // Open (D08) hides the opened-tray cleanly once poured and accepted (no empty drawer shell).
  let d08 = openLoad({
    stop: 22,
    item: "D08",
    source: "combat",
    parked: true,
    pair: ["fox", "pup"],
    attempt: 1,
    warnedCost: 4,
  });
  d08 = editLoad(editLoad(d08, "open:4"), "pour");
  expect(loadView(d08, { art })).toContain("load-opened-tray");
  d08 = editLoad(editLoad(editLoad(editLoad(d08, "digit:8"), "field:1"), "digit:1"), "digit:4");
  const d08Done = checkLoad(d08, 3000);
  const d08DoneHtml = loadView(d08Done, { art });
  expect(d08DoneHtml).toContain("94 = 80 + 14");
  expect(d08DoneHtml).not.toContain("load-opened-tray");
});

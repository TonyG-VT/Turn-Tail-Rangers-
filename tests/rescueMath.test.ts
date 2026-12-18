import { readFileSync } from "node:fs";
import { expect, it, vi } from "vitest";
import {
  checkGlove,
  checkTotal,
  enterDigit,
  eraseDigit,
  evidence,
  gateRefill,
  help,
  outside,
  request,
  rescueTask,
  resumeRescueTask,
  reverse,
  shape,
  transfer,
  type Task,
} from "../src/learning";
import { boardAction, chapterTask } from "../src/gloveLesson";
import { missCost, start } from "../src/battle";
import type { Millbrook } from "../src/main";
import { board, story } from "../src/screens";
import lines from "../src/lines.json";

vi.mock("../src/sound", () => ({ image: (id: string) => id }));

const lift = () => rescueTask(1, "lift", "home", 1);
const bell = () => rescueTask(2, "spring", "home", 1);
function check(t: Task, n: number) {
  for (const d of String(n)) enterDigit(t, Number(d));
  checkTotal(t);
}
function html(task: Task, shield = 0) {
  const g = {
    j: { run: { task } },
    fight: start(true, shield, "pup", true),
  } as unknown as Millbrook;
  return board(g, "");
}

it("calls out the two moved sparks only after Check and counts the three outside once", () => {
  const t = lift();
  expect(t.pair).toEqual([8, 5]);
  expect(missCost(t.step)).toBe(0);
  transfer(t, 0);
  transfer(t, 1);
  enterDigit(t, 1);
  enterDigit(t, 5);
  expect(t.responses).toHaveLength(0);
  expect(t.hints).toHaveLength(0);
  checkTotal(t);
  expect(t.prompt).toBe("doubleTwo");
  expect(t.hints).toEqual(["doubleTwo"]);
  expect(t.stage).toBe("count");
  const hint = html(t);
  expect(hint).toContain(lines.doubleTwo);
  expect(hint).toContain("8 + 5 isn't");
  expect(hint).toContain("Tap each spark that's still outside.");
  expect(hint).toContain('class="missedTotal">15');
  expect(hint.match(/arrived emphasis/g)).toHaveLength(2);
  expect(hint).not.toContain("13");
  checkTotal(t);
  outside(t, 1);
  outside(t, 2);
  outside(t, 2);
  expect(t.touched).toEqual([2]);
  outside(t, 3);
  outside(t, 4);
  expect(t.stage).toBe("sum");
  expect(t.responses).toHaveLength(1);
  expect(html(t)).not.toContain("13");
  check(t, 13);
  checkTotal(t);
  expect(evidence(t, "home")).toMatchObject({
    total: 13,
    outside: 3,
    independent: false,
    demonstratedSkills: [],
    responses: [
      { answer: 15, moved: [0, 1], correct: false },
      { answer: 13, moved: [0, 1], correct: true },
    ],
  });
  expect(html(t)).toContain("8 + 5 = 8 + 2 + 3 = 10 + 3 = 13");
  expect(html(t)).toContain("Turn the wheel");
});

it("accepts every choice of two out of five or five out of eight, including a resumed group", () => {
  for (const flipped of [true, false]) {
    const original = lift();
    if (flipped) reverse(original);
    const { extra, need } = shape(original);
    for (let mask = 0; mask < 1 << extra; mask++) {
      const ids = Array.from({ length: extra }, (_, i) => i).filter(
        (i) => mask & (1 << i),
      );
      if (ids.length !== need) continue;
      const t = structuredClone(original);
      for (const i of ids) transfer(t, i);
      enterDigit(t, 1);
      const resumed = resumeRescueTask(JSON.parse(JSON.stringify(t)));
      enterDigit(resumed, 3);
      checkTotal(resumed);
      expect(evidence(resumed, "home")).toMatchObject({
        grouped: ids,
        outside: 3,
        reverse: flipped,
        strategy: true,
        independent: true,
        demonstratedSkills: ["P.11", "P.12"],
      });
    }
  }
});

it("powers the wheel for a bare or partially grouped 13 without claiming a ten-frame strategy", () => {
  for (const group of [0, 1]) {
    const t = lift();
    if (group) transfer(t, 4);
    check(t, 13);
    expect(evidence(t, "home")).toMatchObject({
      total: 13,
      independent: true,
      strategy: false,
      demonstratedSkills: [],
    });
  }
  const t = lift();
  check(t, 15);
  expect(t.prompt).toBe("guideTen");
  expect(t.moved).toEqual([]);
});

it("counts zero only on purpose and treats incomplete edits, undo, help and overfill as safe", () => {
  for (const t of [lift(), bell()]) {
    checkTotal(t);
    enterDigit(t, 0);
    eraseDigit(t);
    checkTotal(t);
    transfer(t, 0);
    transfer(t, 0, true);
    expect(t.responses).toEqual([]);
    check(t, 0);
    checkTotal(t);
    expect(t.responses).toEqual([
      expect.objectContaining({ answer: 0, correct: false }),
    ]);
    const { need } = shape(t);
    for (let i = 0; i <= need; i++) transfer(t, i);
    expect(t.prompt).toBe("extra");
    expect(t.moved).toHaveLength(need);
    help(t);
    expect(t.stage).toBe("count");
    expect(t.responses).toHaveLength(1);
    expect(html(t)).not.toContain('data-act="check"');
  }
});

it("keeps teaching on the same pieces and leaves the final count to the child", () => {
  const t = lift();
  transfer(t, 4);
  help(t);
  expect(t.prompt).toBe("qHelp");
  help(t);
  expect(t.moved).toEqual([4, 0]);
  expect(t.stage).toBe("count");
  expect(t.responses).toEqual([]);
  expect(html(t)).not.toContain("13");
  for (const i of [1, 2, 3]) outside(t, i);
  check(t, 13);
  expect(evidence(t, "home").mode).toBe("demonstrated");
});

it("hides running sums on the rescue keypad and reveals the Gate equation only after Check", () => {
  for (const t of [lift(), bell()]) {
    const { need, total } = shape(t);
    for (let i = 0; i < need; i++) {
      transfer(t, i);
      const panel = html(t);
      expect(panel).toContain('data-act="check"');
      expect(panel).not.toContain(" · " + (shape(t).base + i + 1) + "<");
      expect(panel).not.toMatch(/= \d|\d outside/);
      expect(panel).not.toContain(String(total));
      expect(panel).not.toContain('data-act="answer:');
      expect(t.prompt).not.toMatch(/^total\d/);
    }
  }
  const t = gateRefill("spring", "home", 1);
  for (let i = 0; i < 3; i++) transfer(t, i);
  expect(html(t)).toContain("7 + ? = 10");
  expect(html(t)).not.toContain("Glove ·");
  checkGlove(t);
  expect(html(t)).toContain("Glove · 10");
  expect(html(t)).toContain("7 + 3 = 10");
});

it("posts the exact cost of a bell miss and takes a fresh independent seven and five", () => {
  const t = bell();
  expect(t.pair).toEqual([7, 5]);
  expect(html(t)).toContain("If you get the number wrong, Brack hits you and your turn ends. You lose 2 hearts.");
  expect(html(t, 1)).toContain("If you get the number wrong, Brack hits you and your turn ends. You lose 1 heart.");
  expect(html(t, 2)).toContain("If you get the number wrong, Brack hits you and your turn ends. Your shield protects you.");
  for (const i of [1, 3, 4]) transfer(t, i);
  check(t, 12);
  expect(evidence(t, "home")).toMatchObject({
    initial: true,
    independent: true,
    strategy: true,
    total: 12,
    outside: 2,
    demonstratedSkills: ["P.11", "P.12"],
  });
  expect(html(t)).toContain("7 + 5 = 7 + 3 + 2 = 10 + 2 = 12");
});

it.each(["mirror", "spring"] as const)(
  "accepts a direct bell answer with %s and records only what the child showed",
  (power) => {
    for (const moves of [0, 1, 2, 3]) {
      const t = rescueTask(2, power, "home", 1);
      for (let i = 0; i < moves; ++i) transfer(t, i);
      expect(html(t)).not.toContain("Twelve");
      check(t, 12);
      expect(t.stage).toBe("done");
      expect(t.prompt).toBe(power === "mirror" ? "bellMirror" : "bellSpring");
      expect(html(t)).toContain("Twelve sparks!");
      expect(evidence(t, "home")).toMatchObject({
        strategy: moves === 3,
        grouped: t.moved,
        demonstratedSkills: moves === 3 ? ["P.11", "P.12"] : [],
        independent: true,
        total: 12,
        outside: 2,
      });
      t.prompt = "success";
      expect(resumeRescueTask(t).prompt).toBe(
        power === "mirror" ? "bellMirror" : "bellSpring",
      );
    }
  },
);

it("keeps a correct total that an earlier bell board had refused", () => {
  const t = bell();
  t.prompt = "guideTen";
  t.digits = "12";
  checkTotal(resumeRescueTask(t));
  expect(t.stage).toBe("done");
  expect(evidence(t, "home").strategy).toBe(false);
});

it("keeps a legacy lift's six sparks and distinguishes the basket and handle actions", () => {
  const t = request(1, "lift", "old", 1, [], false);
  t.pair = [8, 6];
  transfer(t, 5);
  resumeRescueTask(t);
  expect(t.moved).toEqual([5]);
  expect(t.pair).toEqual([8, 6]);
  expect(t.prompt).toBe("q86");
  transfer(t, 4);
  check(t, 14);
  expect(evidence(t, "old").outside).toBe(4);
  expect(t.prompt).toBe("liftWorking");
  const oldBell = bell();
  oldBell.pair = [8, 6];
  check(oldBell, 14);
  expect(oldBell.prompt).toBe("gloveWorking");
  const show = (lifted: boolean) =>
    story(
      {
        j: { run: { page: "lift", lifted, recruit: false }, available: {} },
        line: lifted ? "lever" : "lift",
      } as unknown as Millbrook,
      "",
    );
  expect(show(false)).toContain("Lower the basket");
  expect(show(true)).toContain('data-act="pullHandle"');
  expect(show(true)).toContain("Pull the handle");
});

it("lays out both tablet keypads as two groups of five and a separate group of actions", () => {
  const styles = readFileSync(
    new URL("../src/rescueMath.css", import.meta.url),
    "utf8",
  );
  const tablet = styles.slice(
    styles.indexOf("@media (min-width: 691px) and (max-width: 940px)"),
    styles.indexOf("@media (max-width: 940px)"),
  );
  expect(tablet).toContain("--key: clamp(56px, 7.9vw, 64px)");
  expect(tablet).toContain("repeat(6, var(--key))");
  expect(tablet).toContain("grid-area: 1 / 6");
  expect(tablet).toContain("grid-area: 1 / 7");
  expect(tablet).toContain("grid-area: 2 / 6 / 3 / 8");
  for (const task of [lift(), bell()]) {
    const keys = html(task).split('class="rescueKeys"')[1];
    expect([...keys.matchAll(/data-act="([^"]+)"/g)].map((m) => m[1])).toEqual([
      ...[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((n) => "digit:" + n),
      "erase",
      "tip",
      "check",
    ]);
  }
});

it("keeps S2 opaque through overfill, then opens just the remainder", () => {
  const t = chapterTask(1, "lift", "home", 1);
  const pile = () => html(t).match(/<div class="loose closedPile">.*?<\/div>/s)?.[0];
  const initial = pile();
  expect(initial).toContain('data-act="pile"');
  expect(html(t)).not.toContain('data-act="swap"');
  expect(html(t)).not.toContain('data-act="spark:');
  expect(html(t)).not.toContain("hole light");
  for (let i = 0; i < 3; i++) {
    boardAction(t, "pile");
    expect(pile()).toBe(initial);
  }
  expect(t.prompt).toBe("tenWheel");
  boardAction(t, "tip");
  expect(html(t).match(/class="orb newSpark"/g)).toHaveLength(3);
  expect(html(t)).not.toContain('data-act="back:');
  boardAction(t, "tip");
  expect(html(t)).toContain('data-act="tip"');
  expect(html(t)).not.toContain('data-act="digit:');
});

it("starts S3 with two labeled quantities and a disabled Check", () => {
  const t = chapterTask(2, "spring", "home", 1);
  const rendered = html(t);
  expect(rendered).toContain("<strong>7</strong>");
  expect(rendered).toContain("<strong>5</strong>");
  expect(rendered).toContain('data-act="check" disabled');
  expect(rendered).not.toMatch(/data-act="(swap|spark|pile)|class="tenGrid"/);
  boardAction(t, "tip");
  expect(html(t)).toContain('data-act="pile"');
  expect(html(t)).toContain('class="tenGrid"');
});

import { expect, it, vi } from "vitest";
import { question, work } from "../src/academy";
import { createExpedition } from "../src/expedition";
import { all, explain, openTask, taskFor } from "../src/fieldBook";
import { studyView } from "../src/studyView";
import { handleWork, school } from "../src/trailUI";
import { board } from "../src/screens";
import { options, request, submit } from "../src/learning";
import type { Millbrook } from "../src/main";

vi.mock("../src/sound", () => ({ image: (id: string) => id }));

it("leaves demo-only diagrams out of the question and shows them with the worked answer", () => {
  const covered = new Set();
  for (const { code } of all) {
    const study = openTask({}, code, "practice");
    const task = taskFor(study);
    for (const [index, step] of task.steps.entries()) {
      if (!step.demo || step.model) continue;
      const v = { ...study, index, task, pet: "fox", context: task.concept };
      const first = studyView(v);
      expect(first, code).not.toContain("lesson-figure");
      expect(first, code).not.toContain("lesson-message");
      v.hint = step.coach;
      const hint = studyView(v);
      expect(hint, code).toContain("lesson-message");
      expect(hint, code).not.toContain("lesson-figure");
      expect(hint, code).toContain('data-x="l:show"');
      explain(v, step);
      const shown = studyView(v);
      expect(shown, code).toContain(step.demo);
      expect(shown.indexOf("lesson-figure")).toBeGreaterThan(
        shown.indexOf("lesson-help"),
      );
      covered.add(code);
    }
  }
  expect(covered.size).toBe(69);
});

it("keeps a counting aid separate from the cart and loose crystals", () => {
  const s = createExpedition("fox");
  const w = (s.work = work(question(2, "read", 12), "ready"));
  const first = school(s);
  expect(first).not.toContain("therule");
  handleWork(w, "inspect", 0);
  expect(school(s)).toMatch(/class="therule".*class="xframe"/);
  handleWork(w, "inspect", 0);
  expect(school(s)).not.toContain("therule");
});

it("keeps one full-size switch while the story problem adds a tray", () => {
  const s = createExpedition("fox");
  const w = (s.work = work(question(1, "story", 6, 5), "ready"));
  for (const hints of [0, 1, 2]) {
    w.hints = hints;
    const html = school(s);
    expect(html.match(/data-x="swap"/g)).toHaveLength(1);
    expect(html).toContain("Switch groups ⇄");
    expect(html.includes('class="addrow"')).toBe(hints > 0);
    expect(html.includes('class="therule"')).toBe(hints > 0);
  }
});

it("replaces the charge choices with counting guidance after a miss", () => {
  const task = request(0, "mirror", "demo", 0, [], false);
  const g = { j: { run: { task } }, fight: { hp: 6 } } as unknown as Millbrook;
  const choices = options(task).length;
  expect(board(g, "").match(/data-act="answer:/g)).toHaveLength(choices);
  submit(task, 14);
  const html = board(g, "");
  expect(html).not.toContain('data-act="answer:');
  expect(html).toContain("Start at ten");
  expect(html).toContain("Show me");
  expect(
    html.match(/class="answer" aria-hidden="true" disabled/g),
  ).toHaveLength(choices);
});

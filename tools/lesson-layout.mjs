// Node 24. Run against a packed game, e.g.
// node tools/lesson-layout.mjs "release/Turntail Rangers.html" /path/to/evidence
// Uses the same synchronous, in-page button clicks as skills-e2e.mjs.
import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "@playwright/test";
import { all, make } from "../src/fieldBook.ts";
import { quiet } from "./quiet.mjs";

const [, , file, output] = process.argv;
assert(file && output, "Supply a packed HTML path and an output directory");
mkdirSync(output, { recursive: true });
const extra =
  "A.1 B.1 E.3 O.10 BB.1 EE.10 JJ.2 X.8 MM.1 LL.3 D.6 GG.4 FF.5".split(" ");
const pictures = ["A.2", "N.1", "FF.5", "A.1"];
const demoOnly = (q) => !!q.demo && !q.model;
const cases = all
  .map(({ code, adventure }) => ({
    code,
    focus: adventure - 3,
    ...make(code, 0),
  }))
  .filter(({ code, steps }) => steps.some(demoOnly) || extra.includes(code));
assert.equal(cases.filter(({ steps }) => steps.some(demoOnly)).length, 69);

// Keep subpixels and compare every control, including repeated keys and non-button slots.
function snapshot() {
  const board = document.querySelector(".lesson-board");
  const mask = board.parentElement;
  const rect = (el) => el.getBoundingClientRect();
  const bounds = rect(board);
  const work = board.querySelector(
    ".lesson-answers, .lesson-count, .lesson-build",
  );
  const boxes = (nodes) =>
    Array.from(nodes, (el) => {
      const { x, y, width, height } = rect(el);
      return [el.dataset.x || el.tagName, x, y, width, height];
    });
  const controls = boxes(
    work.querySelectorAll(
      "button,.lesson-slots span,.lesson-pieces i,.lesson-count strong",
    ),
  );
  const tools = boxes(
    board.querySelectorAll('[data-x="l:hint"], [data-x="l:example"]'),
  );
  const scroll = [];
  let off = 0;
  for (const el of [mask, board, ...mask.querySelectorAll("*")]) {
    const r = rect(el);
    if (!r.width || !r.height || !(el instanceof HTMLElement)) continue;
    const style = getComputedStyle(el);
    if (style.visibility === "hidden") continue;
    const dy = el.scrollHeight - el.clientHeight,
      dx = el.scrollWidth - el.clientWidth;
    if (
      (dy > 0 && /auto|scroll/.test(style.overflowY)) ||
      (dx > 0 && /auto|scroll/.test(style.overflowX))
    )
      scroll.push([el.className, dx, dy]);
    if (
      el.matches(
        "button,.lesson-message,.lesson-figure,.lesson-board,.lesson-note",
      )
    )
      off = Math.max(
        off,
        r.right - innerWidth,
        r.bottom - innerHeight,
        -r.top,
        -r.left,
      );
  }
  return {
    controls,
    tools,
    scroll,
    off,
    top: bounds.top,
    bottom: bounds.bottom,
    gap: rect(board.querySelector(".lesson-help")).top - rect(work).bottom,
    toButtons: tools[0][2] - rect(work).bottom,
    above: rect(work).top - rect(board.querySelector("h2")).bottom,
    message: board.querySelector(".lesson-message")?.textContent,
    figures: Array.from(board.querySelectorAll(".lesson-figure")).filter(
      (el) =>
        getComputedStyle(el).visibility !== "hidden" && el.innerHTML.trim(),
    ).length,
  };
}
function delta(before, after) {
  assert(before.length > 0);
  assert.deepEqual(
    before.map((b) => b[0]),
    after.map((b) => b[0]),
  );
  const max = (i) =>
    Math.max(
      ...before.flatMap((b, j) =>
        [i, i + 1].map((k) => Math.abs(b[k] - after[j][k])),
      ),
    );
  return [max(1), max(3)];
}
async function run(browser, width, height) {
  const size = width + "x" + height;
  const touch = width !== 1280;
  const page = await browser.newPage({
    viewport: { width, height },
    isMobile: touch,
    hasTouch: touch,
    reducedMotion: "reduce",
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await page.route(/^https?:/, (route) => {
    errors.push("External request");
    return route.abort();
  });
  await quiet(page);
  await page.addInitScript(() => {
    if (window.speechSynthesis) window.speechSynthesis.speak = () => {};
  });
  await page.goto(pathToFileURL(file).href);
  for (const action of ["demo", "allskills"])
    await page
      .locator('[data-act="' + action + '"]:visible')
      .last()
      .click();
  await page.locator(".vchap:visible").first().waitFor();
  await page.evaluate(() => document.fonts.ready);
  const press = (...ids) =>
    page.evaluate((keys) => {
      for (const key of keys) {
        const b = document.querySelector(
          '#beyond button[data-x="' + key + '"]',
        );
        if (
          !b ||
          b.disabled ||
          !b.checkVisibility({ visibilityProperty: true })
        )
          throw Error("Unavailable " + key);
        b.click();
      }
    }, ids);
  const rows = [];
  for (const { code, steps, focus, example } of cases) {
    await press("v:focus:" + focus, "v:math:" + code);
    for (const [index, q] of steps.entries()) {
      const id = size + " " + code + "/" + (index + 1);
      const hud = await page
        .locator("#beyond .xui")
        .evaluate((el) => ({
          ...el.dataset,
          ask: el.querySelector("h2").textContent,
        }));
      assert(
        hud.ref === code &&
          +hud.seed === 0 &&
          +hud.part === index &&
          hud.ask === q.ask,
        id + " " + JSON.stringify(hud),
      );
      const shot = async (suffix) => {
        if (!index && pictures.includes(code))
          await page.screenshot({
            path: join(output, size + "-" + code + suffix + ".png"),
          });
      };
      await shot("");
      const base = await page.evaluate(snapshot);
      const row = {
        code,
        step: index + 1,
        demoOnly: demoOnly(q),
        base,
        states: {},
      };
      const measure = async (name, expected) => {
        const state = await page.evaluate(snapshot);
        assert(
          state.message && (!expected || state.message === expected),
          id + " " + name,
        );
        if (name === "show" && q.demo)
          assert(state.figures > 0, id + " missing worked picture");
        row.states[name] = {
          answer: delta(base.controls, state.controls),
          help: delta(base.tools, state.tools),
          ...state,
        };
      };
      if (q.fill) {
        if ((q.fill.start || 0) === +q.options[q.key])
          await press(q.fill.start ? "l:minus" : "l:plus");
        await press("l:check");
      } else if (q.build) {
        const wrong = q.build.tiles.find(
          (t) =>
            !q.accept?.includes(Array(q.build.size).fill(t).join(" ")) &&
            Array(q.build.size).fill(t).join(" ") !== q.options[q.key],
        );
        await press(
          ...Array(q.build.size).fill("l:tile:" + q.build.tiles.indexOf(wrong)),
          "l:check",
        );
      } else await press("l:option:" + ((q.key + 1) % q.options.length));
      await measure("miss");
      await press("l:hint");
      await measure("hint", q.coach);
      await press("l:example");
      await measure("example", example);
      await press("l:show");
      await measure("show", q.worked);
      await shot("-show");
      rows.push(row);
      if (index + 1 < steps.length)
        await press(
          q.fill || q.build ? "l:check" : "l:option:" + q.key,
          "l:next",
        );
    }
    await press("l:back", "v:catalog");
  }
  await page.close();
  writeFileSync(join(output, size + ".json"), JSON.stringify({ errors, rows }));
  const failures = [];
  for (const r of rows)
    for (const [name, s] of Object.entries({ base: r.base, ...r.states }))
      if (
        s.off ||
        s.scroll.length ||
        s.answer?.some(Boolean) ||
        s.help?.some(Boolean) ||
        s.toButtons > 40 ||
        (r.demoOnly && s.above > 40)
      )
        failures.push([
          r.code,
          r.step,
          name,
          s.off,
          s.scroll,
          s.answer,
          s.help,
          s.toButtons,
          s.above,
        ]);
  console.log(
    size,
    cases.length,
    "skills",
    rows.length,
    "steps",
    failures.length,
    "issues",
    errors.length,
    "errors",
  );
  if (failures.length || errors.length) {
    console.log(JSON.stringify(failures.slice(0, 4)), errors.slice(0, 3));
    process.exitCode = 1;
  }
}
const browser = await chromium.launch({
  headless: true,
  args: ["--mute-audio", "--enable-unsafe-swiftshader"],
});
try {
  for (const [width, height] of [
    [1280, 800],
    [768, 1024],
    [1024, 768],
  ])
    await run(browser, width, height);
} finally {
  await browser.close();
}

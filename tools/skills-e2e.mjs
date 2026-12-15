// Node 22.18+ (TypeScript stripping enabled). Tests the delivered game through
// the UI in a new, isolated Chromium profile. No game object or save injection.
import assert from "node:assert/strict";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "@playwright/test";
import { quiet } from "./quiet.mjs";
import { all, taskFor } from "../src/fieldBook.ts";

// --deep continues from the restored report, then plays two more instances
// per new reference to check challenge mode, written responses and repetition.
const deep = process.argv.includes("--deep");
const file =
  process.argv.slice(2).find((a) => a !== "--deep") ||
  "release/Turntail Rangers.html";
const url = /^(https?|file):/.test(file)
  ? file
  : pathToFileURL(resolve(file)).href;
const browser = await chromium.launch({
  args: ["--mute-audio", "--enable-unsafe-swiftshader"],
});
const page = await browser.newPage({ viewport: { width: 1220, height: 720 } });
page.setDefaultTimeout(12000);
await quiet(page);
await page.addInitScript(() => {
  if (window.speechSynthesis) window.speechSynthesis.speak = () => {};
});
const errors = [];
page.on("pageerror", (e) => {
  errors.push(e.message.slice(0, 170));
  console.error("Game error", errors.at(-1));
});
const act = (id) =>
  page
    .locator('[data-act="' + id + '"]:visible')
    .last()
    .click();
const wait = (id) =>
  page
    .locator('.xui [data-x="' + id + '"]:visible')
    .first()
    .waitFor();
const summary = () => page.locator(".xui .vsummary").innerText();
const detail = () => page.locator(".xui .vpaper").innerText();
let presses = 0,
  steps = 0,
  complete = 0,
  skill = "opening",
  chapters = 0;
const sizes = [
  { width: 1220, height: 720 },
  { width: 768, height: 1024 },
  { width: 1024, height: 768 },
  { width: 390, height: 844 },
];
async function press(...keys) {
  presses += keys.length;
  // Game clicks replace the children of .xui synchronously. Look up each next
  // button anew. Scroll and reject hidden, disabled, or stale controls.
  return page.evaluate((ids) => {
    const hud = document.querySelector("#beyond .xui");
    if (!hud) throw Error("Missing field guide");
    for (const id of ids) {
      const button = hud.querySelector('button[data-x="' + id + '"]');
      if (
        !button ||
        button.disabled ||
        button.hidden ||
        button.getClientRects().length === 0 ||
        getComputedStyle(button).visibility === "hidden"
      ) {
        throw Error(
          "Unavailable " +
            id +
            " on " +
            hud.dataset.view +
            " " +
            hud.innerText.slice(0, 180),
        );
      }
      button.scrollIntoView({ block: "nearest", behavior: "instant" });
      button.click();
    }
    const mask = hud.querySelector(".lesson-mask");
    const btns = [...hud.querySelectorAll(".lesson-board button")];
    return {
      view: hud.dataset.view,
      code: hud.dataset.ref,
      part: +hud.dataset.part,
      seed: +hud.dataset.seed,
      challenge: hud.dataset.level === "1",
      next: !!hud.querySelector('[data-x="l:next"]'),
      ask: hud.querySelector(".lesson-question h2")?.textContent,
      help: hud.querySelector(".lesson-message")?.textContent || "",
      demo: !!hud.querySelector(".example-key"),
      widthError: !!mask && mask.scrollWidth > mask.clientWidth + 2,
      small: btns
        .filter((btn) => btn.clientWidth < 39 || btn.clientHeight < 39)
        .map((x) => x.dataset.x),
      message: hud.querySelector(".vstory p")?.textContent,
    };
  }, keys);
}
const storage = (rounds = 1) =>
  page.evaluate((rounds) => {
    const slot = localStorage.getItem("turntail-beyond-current");
    const data = JSON.parse(localStorage.getItem("beyond:" + slot) || "null")
      ?.run?.expedition?.campaign;
    const rows = Object.entries(data?.book || {});
    return {
      slot,
      refs: rows.length,
      seen: rows.reduce((n, [, v]) => n + v.total, 0),
      alone: rows.reduce((n, [, v]) => n + v.alone, 0),
      invalid: rows
        .filter(
          ([id, v]) =>
            v.total !== rounds ||
            v.rows.length < 1 ||
            v.alone !== (id === "A.1" ? rounds - 1 : rounds),
        )
        .map(([id]) => id),
    };
  }, rounds);
async function solve(code, round = 1) {
  skill = code;
  let field = await press("v:math:" + code);
  const task = taskFor({ code, seed: field.seed, challenge: field.challenge });
  assert.equal(field.code, code);
  assert.equal(field.view, "study");
  assert.equal(
    field.challenge,
    round === 3 && code !== "A.1",
    code + " challenge state",
  );
  if (code === "A.1" && round === 1) {
    const q = task.steps[0];
    assert(!q.build && !q.fill);
    const wrongIndex = (q.key + 1) % q.options.length;
    field = await press("l:option:" + wrongIndex);
    assert(!field.next && field.help);
    field = await press("l:hint");
    assert.equal(field.help, q.coach);
    field = await press("l:example");
    assert.equal(field.help, task.example);
    field = await press("l:hint", "l:show");
    assert.equal(field.help, q.worked);
    assert(field.demo);
  }
  if (code === "B.1") field = await press("l:hear");
  for (const [i, x] of task.steps.entries()) {
    assert.equal(field.ask, x.ask, code + " prompt");
    assert.equal(field.part, i);
    assert.equal(field.code, code);
    assert(!field.widthError, code + " overflows");
    assert.deepEqual(field.small, [], code + " small target");
    const correct = x.options[x.key],
      keys = [];
    if (x.fill) {
      const amount = Number(correct) - (x.fill.start || 0);
      assert(
        Number.isInteger(amount) &&
          Number(correct) >= 0 &&
          Number(correct) <= x.fill.capacity,
      );
      if (code === "A.2") keys.push("l:plus", "l:minus");
      keys.push(
        ...Array(Math.abs(amount)).fill(amount < 0 ? "l:minus" : "l:plus"),
        "l:check",
      );
    } else if (x.build) {
      const input = correct.split(" ");
      assert.equal(input.length, x.build.size);
      if (code === "B.1")
        keys.push("l:tile:0", "l:undo", "l:tile:0", "l:clear");
      for (const value of input) {
        const index = x.build.tiles.indexOf(value);
        assert(index >= 0, code + " has no tile " + value);
        keys.push("l:tile:" + index);
      }
      keys.push("l:check");
    } else keys.push("l:option:" + x.key);
    field = await press(...keys);
    assert(field.next, code + " answer rejected. " + field.help);
    assert.equal(field.help, x.worked);
    steps++;
    field = await press("l:next");
  }
  assert.equal(field.view, "worked");
  assert.match(field.message, code === "A.1" && round === 1 ? /help/i : /own/i);
  assert.equal((await press("v:book")).view, "book");
  complete++;
}
try {
  assert.equal(new Set(all.map((r) => r.code)).size, 345);
  await page.goto(url);
  await page.locator('[data-act="begin"]:visible').first().waitFor();
  await act("demo");
  await act("allskills");
  await wait("v:focus:0");
  const initial = await summary();
  console.log("Initial", initial.replaceAll("\n", " "));
  for (let chapter = 0; chapter < 18; chapter++) {
    await page.setViewportSize(sizes[chapter % 4]);
    const rows = all.filter((x) => x.adventure === chapter + 3);
    assert(rows.length);
    await press("v:focus:" + chapter);
    const shown = await page
      .locator('.xui [data-x^="v:math:"]')
      .evaluateAll((xs) => xs.map((x) => x.dataset.x.slice(7)));
    assert.deepEqual(shown.sort(), rows.map((x) => x.code).sort());
    for (const r of rows) await solve(r.code);
    await press("v:catalog");
    const report = await summary();
    assert(report.includes(complete + " of 357 skills tried"), report);
    assert(
      report.includes(
        complete - 1 + " independent demonstrations in " + complete + " tasks",
      ),
      report,
    );
    assert.equal(errors.length, 0);
    chapters++;
    console.log(
      "Adventure",
      chapter + 3,
      "complete",
      complete,
      "skills",
      steps,
      "steps",
      presses,
      "buttons",
    );
  }
  skill = "reload";
  const first = await storage(),
    before = await summary();
  console.log("Before reload", first, before.replaceAll("\n", " "));
  assert.deepEqual(first, {
    slot: "preview",
    refs: 345,
    seen: 345,
    alone: 344,
    invalid: [],
  });
  await page.reload();
  await act("demo");
  await act("resumePreview");
  await wait("v:focus:0");
  assert.deepEqual(await storage(), first);
  assert.equal(await summary(), before);
  await press("v:focus:0", "v:job:A.1");
  const help = await detail();
  assert.match(help, /With help/);
  assert.match(help, /0 independent · 1 completed/);
  assert(help.includes("×") && help.includes("✓"));
  await press("v:book", "v:catalog", "v:reviewList");
  await wait("v:review:A.1");
  await press("v:catalog", "v:focus:17", "v:job:NN.10");
  assert.match(await detail(), /1 independent · 1 completed/);
  assert.deepEqual(errors, []);
  console.log(
    "PASS",
    chapters,
    "adventures,",
    complete,
    "new skills,",
    steps,
    "resolved steps,",
    presses,
    "button clicks. Saved report, assisted retry and review queue verified.",
  );
  if (deep) {
    await press("v:book", "v:catalog");
    for (const n of [2, 3]) {
      for (let j = 0; j < 18; j++) {
        await page.setViewportSize(sizes[(n + j) % 4]);
        await press("v:focus:" + j);
        for (const r of all.filter((x) => x.adventure === j + 3))
          await solve(r.code, n);
        await press("v:catalog");
        console.log(
          "Pass",
          n,
          "chapter",
          j + 3,
          complete,
          "tasks,",
          steps,
          "steps",
        );
      }
      const saved = await storage(n);
      assert.deepEqual(saved, {
        slot: "preview",
        refs: 345,
        seen: n * 345,
        alone: n * 345 - 1,
        invalid: [],
      });
      const text = await summary();
      assert(text.includes("345 of 357 skills tried"));
      assert(
        text.includes(
          complete -
            1 +
            " independent demonstrations in " +
            complete +
            " tasks",
        ),
      );
      assert(text.includes("0 lesson badges earned"));
      assert(text.includes("0 mastered skills"));
      assert.deepEqual(errors, []);
    }
    console.log(
      "PASS",
      complete,
      "tasks,",
      steps,
      "steps,",
      presses,
      "clicks. Challenge controls and same-day limits verified.",
    );
  }
} catch (e) {
  console.error(
    "Failure at",
    skill,
    complete,
    "skills",
    steps,
    "steps",
    presses,
    "clicks",
  );
  await page.screenshot({ path: "reports/skills-error.png" }).catch(() => {});
  throw e;
} finally {
  await browser.close();
}

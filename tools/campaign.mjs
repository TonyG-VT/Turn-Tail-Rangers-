// Play the connected 3–20 route in an isolated profile using visible controls.
// node --experimental-strip-types tools/campaign.mjs [URL|file] [--from=3] [--to=20] [--pad] [--webkit] [--real]
// Fast mode multiplies RAF timestamps. In both modes, the arcade follows the player's
// "Show me" highlights through ordinary DOM clicks. Math answers come from the
// reference generator, so this exercises wiring and scoring, not key correctness.
import { chromium, webkit } from "@playwright/test";
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import { quiet } from "./quiet.mjs";
import { taskFor, keys } from "../src/fieldBook.ts";
const args = process.argv.slice(2);
const address =
  args.find((a) => !a.startsWith("--")) || "http://127.0.0.1:5317/";
const url = /^(https?:|file:)/.test(address)
  ? address
  : pathToFileURL(resolve(address)).href;
if (!["127.0.0.1", "localhost", ""].includes(new URL(url).hostname))
  throw Error("Use a local game build");
const from = Number(
  args.find((x) => x.startsWith("--from="))?.split("=")[1] || 3,
);
const to = Number(args.find((x) => x.startsWith("--to="))?.split("=")[1] || 20);
assert.ok(3 <= from && from <= to && to <= 20);
const pad = args.includes("--pad"),
  real = args.includes("--real");
const run = Date.now();
const useWebkit = args.includes("--webkit");
const browser = useWebkit
  ? await webkit.launch()
  : await chromium.launch({
      args: ["--mute-audio", "--enable-unsafe-swiftshader"],
    });
const page = await browser.newPage({
  viewport: pad ? { width: 820, height: 1180 } : { width: 1280, height: 768 },
  hasTouch: pad,
  isMobile: pad,
});
await quiet(page);
await page.addInitScript((fast) => {
  if (window.speechSynthesis) window.speechSynthesis.speak = () => {};
  if (fast) {
    const request = window.requestAnimationFrame.bind(window);
    const origin = performance.now();
    window.requestAnimationFrame = (callback) =>
      request((t) => callback(origin + (t - origin) * 3.25));
  }
}, !real);
page.setDefaultTimeout(8500);
const errors = [];
const bad = (e) => {
  errors.push(e);
  console.error("! " + e.slice(0, 200));
};
page.on("pageerror", (e) => bad(e.message));
page.on("response", (r) => {
  if (r.status() >= 400)
    bad("HTTP " + r.status() + " " + r.url().slice(0, 128));
});
page.on("requestfailed", (r) => {
  if (
    !/^(blob|data):/.test(r.url()) &&
    r.failure()?.errorText !== "net::ERR_ABORTED"
  )
    bad("Request failed " + r.url().slice(0, 128));
});
const actions = page.locator("#beyond .xui");
const sel = (id) => `[data-x="${id}"]`;
const shown = (id) => page.locator(sel(id)).isVisible();
let last, chapter;
const press = async (target) => {
  last = target;
  const q = page.locator(target + ":visible").last();
  await q[pad ? "tap" : "click"]();
};
const click = (id) => press(sel(id));
const waitView = (view) =>
  actions.evaluate((x, v) => x.dataset.view === v, view);
const awaitView = async (view) => {
  last = "wait " + view;
  await page
    .locator(`#beyond .xui[data-view="${view}"]`)
    .waitFor({ state: "attached" });
};
const track = async (view) => {
  await click("v:track");
  await awaitView(view);
};
const log = (...s) =>
  console.log("+" + Math.round((Date.now() - run) / 1000) + "s", ...s);
let steps = 0,
  tries = 0,
  rounds = 0;
const evidence = new Set();
async function solve() {
  await awaitView("study");
  const { ref, seed, level } = await actions.evaluate((e) => ({
    ...e.dataset,
  }));
  const task = taskFor({
    code: ref,
    seed: Number(seed),
    challenge: level === "1",
  });
  if (chapter <= 20) assert.equal(keys[ref].adventure, chapter);
  for (const [i, q] of task.steps.entries()) {
    assert.equal(await actions.getAttribute("data-part"), String(i));
    const answer = q.options[q.key];
    if (q.build) {
      for (const tile of answer.split(" ")) {
        const index = q.build.tiles.indexOf(tile);
        assert.ok(index >= 0, ref + " missing tile " + tile);
        await click("l:tile:" + index);
      }
      await click("l:check");
    } else if (q.fill) {
      const delta = Number(answer) - (q.fill.start || 0);
      for (let n = 0; n < Math.abs(delta); n++)
        await click(delta >= 0 ? "l:plus" : "l:minus");
      await click("l:check");
    } else await click("l:option:" + q.key);
    await click("l:next");
    steps++;
  }
  evidence.add(ref);
  tries++;
  return ref;
}
async function arcade() {
  await click("v:start");
  await press('[data-arc="start"]');
  await press('[data-arc="guide"]');
  last = "arcade controls";
  const count = await page.evaluate(
    () =>
      new Promise((resolve, reject) => {
        const start = performance.now();
        let clicks = 0;
        const play = () => {
          const game = document.querySelector(".arc-game");
          if (!game) {
            resolve(clicks);
            return;
          }
          if (performance.now() - start > 40000) {
            reject(new Error("Arcade stalled " + game.innerText.slice(-200)));
            return;
          }
          const b = game.querySelector("button[data-arc-next]:enabled");
          if (b && b.getClientRects().length && !b.closest("[inert]")) {
            b.click();
            clicks++;
          }
          requestAnimationFrame(play);
        };
        requestAnimationFrame(play);
      }),
  );
  assert.ok(count > 0);
  await awaitView("study");
  return count;
}
async function fight() {
  await track("fight");
  await click(chapter % 2 ? "g:spring" : "g:mirror");
  const ref = await solve();
  let k = 0;
  while (!(await shown("g:win"))) {
    assert.ok(await waitView("fight"), "Expected a live fight");
    assert.ok(++k < 16);
    assert.ok(!(await shown("g:retry")), "Unexpected defeat");
    if (
      (await page.locator(sel("g:guard")).getAttribute("data-danger")) === "yes"
    )
      await click("g:guard");
    else {
      await click("g:hit");
      await click("g:assist");
    }
  }
  rounds += k;
  await click("g:win");
  await awaitView("won");
  return [ref, k];
}
try {
  log(
    useWebkit ? "WebKit" : "Chromium",
    pad ? "touch" : "mouse",
    real ? "normal clock" : "accelerated frames",
    "from",
    from,
    "to",
    to,
  );
  await page.goto(url, { waitUntil: "domcontentloaded", timeout: 30000 });
  await press('[data-act="demo"]');
  await press('[data-act="valley"]');
  await click("v:go:" + (from - 3));
  for (chapter = from; chapter <= to; chapter++) {
    await awaitView("brief");
    await click("v:accept");
    const name = await page.locator(".vplace").innerText();
    assert.ok(name.toLowerCase().includes("trail " + chapter), name);
    log("Entering", name.replace(/\n/g, " · "));
    for (const item of [0, 1, 2]) {
      assert.equal(await page.locator(sel("v:track:item" + item)).count(), 1);
      await click("v:track");
      await page
        .locator(sel("v:track:item" + item))
        .waitFor({ state: "detached" });
    }
    await track("study");
    const gate = await solve();
    await track("game");
    const taps = await arcade();
    const shield = await solve();
    const [battle, k] = await fight();
    log(
      "Cleared",
      chapter,
      gate,
      shield,
      battle,
      "arcade presses",
      taps,
      "rounds",
      k,
    );

    // Walk through the exit for half the chapters, and use the winning dialogue for the rest.
    if (chapter % 2 === 0) {
      await click("v:back");
      await track(chapter === 20 ? "festival" : "brief");
    } else await click("v:next");
  }
  if (to === 20) {
    await awaitView("festival");
    const text = await page.locator(".vfest").innerText();
    assert.ok(
      text.includes(to - from + 1 + " trails cleared in preview"),
      text,
    );
    log(text.replace(/\n/g, " · "));
    await click("v:catalog");
    await awaitView("catalog");
    const report = await page.locator(".vsummary").innerText();
    log("Report", report.replace(/\n/g, " · "));
    assert.ok(report.toLowerCase().includes("preview"));
    assert.ok(report.includes(tries + " independent"), report);
  }
  assert.equal(tries, (to - from + 1) * 3);
  if (from === 3 && to === 20 && args.includes("--extra")) {
    await click("v:menu");
    for (const at of [0, 1, 3, 5, 7, 10]) {
      await click("v:map");
      await click("v:go:" + at);
      await click("v:track:rescue");
      await awaitView("rescue");
      await click("v:helpPet");
      await track("homecoming");
      await click("v:back");
      log("Reunited baby", at + 3);
    }
    await click("v:menu");
    await click("v:gear");
    await click("v:weave");
    assert.ok(await page.locator(sel("v:weave")).isDisabled());
    await click("v:menu");
    await click("v:reviewList");
    await click("v:mail");
    const batch = [];
    for (let n = 0; n < 3; n++) {
      await track("study");
      batch.push(await solve());
    }
    assert.equal(new Set(batch).size, 3);
    await awaitView("mailDone");
    log("Mixed delivery", batch);
    await click("v:back");
    await click("v:map");
    await click("v:go:0");
    await click("v:board");
    await click("v:take:03A");
    let orders = 0;
    for (; orders < 12; orders++) {
      if (await waitView("orderDone")) break;
      if (await waitView("errandBreak")) await click("v:back");
      await track("study");
      await solve();
    }
    assert.ok(orders > 0 && orders <= 10);
    await awaitView("orderDone");
    log("Trail completed in", orders, "more orders");
  }
  assert.deepEqual(errors, []);
  log(
    "PASS",
    to - from + 1,
    "adventures",
    tries,
    "tasks",
    evidence.size,
    "references",
    steps,
    "steps",
    rounds,
    "rounds",
  );
} catch (e) {
  console.error("FAIL at", chapter, last, String(e.stack || e).slice(0, 1000));
  try {
    console.error(
      await page.evaluate(() => [
        document.body.innerText.slice(-750),
        [...document.querySelectorAll("#beyond [data-x],button[data-arc]")]
          .slice(-24)
          .map((x) => x.dataset.x || x.dataset.arc),
      ]),
    );
    await page.screenshot({
      path: "reports/campaign-failure-" + run + ".png",
      timeout: 3000,
    });
  } catch {}
  process.exitCode = 1;
} finally {
  await browser.close();
}

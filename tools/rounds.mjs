import { quiet } from "./quiet.mjs";
import { chromium, webkit } from "@playwright/test";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
import fs from "node:fs";
import sharp from "sharp";
const pad = process.argv.includes("pad"),
  name = pad ? "routes-pad" : "routes";
const b = await (pad
  ? webkit.launch()
  : chromium.launch({ args: ["--mute-audio", "--enable-unsafe-swiftshader"] }));
const p = await b.newPage({
  viewport: pad ? { width: 820, height: 1180 } : { width: 1280, height: 720 },
  isMobile: pad,
  hasTouch: pad,
});
await quiet(p);
await p.addInitScript(() => {
  if (window.speechSynthesis) window.speechSynthesis.speak = () => {};
});
const err = [];
p.on("pageerror", (e) => {
  err.push(e.message.slice(0, 150));
  console.log("ERROR", err.at(-1));
});
p.setDefaultTimeout(7000);
const shot = async (id) => {
  await p.waitForTimeout(280);
  await sharp(await p.screenshot())
    .resize({ width: pad ? 480 : 790 })
    .png()
    .toFile("reports/" + name + id + ".png");
};
const act = async (id) =>
  p
    .locator('[data-act="' + id + '"]:visible')
    .last()
    .click();
const click = async (id) =>
  p
    .locator('[data-x="' + id + '"]:visible')
    .last()
    [pad ? "tap" : "click"]({ timeout: 5200 });
const qty = async () =>
  p.evaluate(
    () => JSON.parse(localStorage.getItem("beyond:preview")).run.expedition,
  );
try {
  await p.goto(
    process.argv.includes("dev")
      ? "http://127.0.0.1:5193/"
      : pathToFileURL(resolve("release/Turntail Rangers.html")).href,
  );
  await p.locator('[data-act="begin"]').waitFor();
  await act("demo");
  await act("rush");
  const wait = (ms) => p.waitForTimeout(ms);
  const go = async (label) => {
    const prev = await qty();
    console.log(prev.map, label);
    if (label === "guide") await click("guide");
    else {
      await click("map");
      const opts = p.locator(".xgrid button");
      const captions = await opts.allTextContents();
      const exact = captions.findIndex(
        (text) => text.replace(/^★ /, "") === label,
      );
      if (exact >= 0) await opts.nth(exact).click();
      else await opts.filter({ hasText: label }).first().click();
    }
    await p.waitForFunction((old) => {
      const cur = JSON.parse(localStorage.getItem("beyond:preview")).run
        .expedition;
      return (
        cur.map !== old ||
        cur.view !== "world" ||
        !document.querySelector(".xnodes")
      );
    }, prev.map);
  };
  const travel = async (...destinations) => {
    for (const k of destinations) await go(k);
  };
  const help = async () => {
    for (let n = 0; n < 2 && (await p.locator('[data-x="hint"]').count()); n++)
      await click("hint");
    await click("guide");
    await click("check");
    await click("collect");
  };
  const job = async (i, name) => {
    await go(name);
    await click("continue");
    for (let n = 0; n < 6; n++) {
      const s = await qty();
      if (
        s.side.includes(i) ||
        s.view !== "world" ||
        (await p.locator('[data-x="match:4"]').count())
      )
        break;
      await go("guide");
    }
    if (i === 10) {
      await click("match:3");
      await click("match:4");
    }
    if ((await qty()).view === "school") await help();
    if ((await qty()).view === "dialog") await click("continue");
    assert.ok((await qty()).side.includes(i), "Missing job " + i);
    console.log("✓", i);
  };
  await travel("Miners’ Hall");
  await job(9, "Tess");
  await travel("Eastbank Station", "Miners’ Hall");
  await job(11, "Mara");
  await travel("Eastbank Station", "Willow Docks");
  await job(7, "Reed");
  await go("Open");
  await click("continue");
  await travel("Millbrook Market");
  await shot("Market");
  await job(10, "Mara");
  await job(4, "Tilly");
  await job(2, "Whistle");
  await travel("Bakery");
  await job(6, "Nell");
  await travel("Market", "Sanctuary");
  await job(3, "Juniper");
  await travel("Market", "Sanctuary");
  await job(1, "fetch");
  await travel("Market", "General Store");
  await go("Shop");
  await click("buy:2");
  await click("back");
  await job(8, "Take a delivery");
  await travel("Market", "Apple Tree Lane", "Practice Green");
  await job(0, "Pip");
  await travel("Practice Green");
  await go("Rumble");
  await click("continue");
  await go("guide");
  await act("goal");
  await act("duel:pup");
  await act("assistPip");
  for (const id of ["pounce", "parry", "rest", "pounce"]) {
    await act("spar:" + id);
    await wait(1680);
  }
  await act("lodge");
  await act("outpost");
  await click("log");
  await shot("Log");
  const s = await qty();
  assert.equal(s.side.length, 12);
  assert.equal(s.book.filter((q) => q.strategy).length, 0);
  assert.equal(err.length, 0);
  console.log("OK", s.side, s.coins);
} catch (e) {
  console.log("FAILED", e.message.slice(0, 440));
  await shot("Fault");
  process.exitCode = 1;
} finally {
  await b.close();
}

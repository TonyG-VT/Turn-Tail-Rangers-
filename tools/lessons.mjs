import { quiet } from "./quiet.mjs";
import { chromium, webkit } from "@playwright/test";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
import fs from "node:fs";
import sharp from "sharp";
const pad = process.argv.includes("pad"),
  name = pad ? "class-pad" : "class";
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
  await click("menu");
  await click("orders");
  await shot("Orders");
  await click("lesson:4");
  await click("plus:0");
  await click("away");
  await click("pending");
  assert.equal((await qty()).work.counts[0], 1);
  await click("reset");
  await click("hint");
  await click("guide");
  await click("check");
  await click("collect");
  assert.equal((await qty()).book[0].strategy, false);
  const seen = new Set();
  for (let l = 0; l < 6; l++) {
    for (let i = 0; i < 19; i++) {
      let s = await qty();
      if (s.cursor[l] >= [11, 16, 11, 10, 12, 11][l]) break;
      await click("menu");
      await click("orders");
      await click("lesson:" + l);
      const q = (await qty()).work.q;
      const { form: f, a, b } = q,
        t = Math.floor(a / 10),
        u = a % 10;
      if (!seen.has(f)) await shot(f);
      seen.add(f);
      let seq = [];
      if (f === "frame" || f === "missing") seq = Array(10 - a).fill("plus:0");
      else if (f === "sum" || f === "story" || f === "bond") {
        if (f === "sum")
          seq = Array.from({ length: 10 - a }, (_, j) => "move:" + j);
        else
          seq = [
            ...Array(10 - a).fill("plus:0"),
            ...Array(a + b - 10).fill("plus:1"),
          ];
        seq.push(
          ...String(a + b)
            .split("")
            .map((x) => "digit:" + x),
        );
      } else if (f === "build")
        seq = [...Array(t).fill("pack"), ...Array(u).fill("one")];
      else if (f === "digits" || f === "unpack")
        seq = [...Array(t).fill("plus:0"), ...Array(u).fill("plus:1")];
      else if (f === "exchange") seq = ["unseal"];
      else
        seq = String(f === "tens" ? t : a)
          .split("")
          .map((x) => "digit:" + x);
      await p.evaluate((seq) => {
        for (const id of seq) {
          const n = document.querySelector('[data-x="' + id + '"]:enabled');
          if (!n) throw Error("unavailable " + id);
          n.click();
        }
      }, seq);
      await click("check");
      if (!(await qty()).work.done)
        throw Error("Failed " + f + " " + a + " + " + b);
      await click("collect");
    }
    console.log(l, (await qty()).cursor[l]);
  }
  await click("menu");
  await click("report");
  await shot("Report");
  await p.locator(".xreport summary").last().click();
  await shot("Details");
  await click("index");
  await shot("Index");
  await click("back");
  const s = await qty();
  console.log(
    "refs",
    new Set(s.book.map((x) => x.ref)).size,
    "exercises",
    s.book.length,
    s.cursor,
  );
  assert.equal(new Set(s.book.map((x) => x.ref)).size, 12);
  assert.equal(s.badges.length, 0);
  assert.equal(err.length, 0);
  await click("menu");
  await click("orders");
  await click("route:2");
  await click("guide");
  await p.waitForTimeout(2800);
  await shot("Post");
  console.log("OK");
} catch (e) {
  console.log("FAILED", e.message.slice(0, 450));
  await shot("Fault");
  process.exitCode = 1;
} finally {
  await b.close();
}

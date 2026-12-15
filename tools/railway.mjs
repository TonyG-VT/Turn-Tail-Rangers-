import { quiet } from "./quiet.mjs";
import { chromium, webkit } from "@playwright/test";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
import fs from "node:fs";
import sharp from "sharp";
const opts = new Set(process.argv.slice(2)),
  pad = opts.has("pad"),
  film = opts.has("film"),
  name = [...opts].join("-") || "rail";
const b = await (pad
  ? webkit.launch()
  : chromium.launch({ args: ["--mute-audio", "--enable-unsafe-swiftshader"] }));
const ctx = await b.newContext({
  viewport: pad ? { width: 820, height: 1180 } : { width: 1280, height: 760 },
  isMobile: pad,
  hasTouch: pad,
  ...(film
    ? { recordVideo: { dir: "reports", size: { width: 1280, height: 760 } } }
    : {}),
});
const page = await ctx.newPage(),
  err = [];
await quiet(page);
await page.addInitScript(() => {
  if (window.speechSynthesis) window.speechSynthesis.speak = () => {};
});
page.on("pageerror", (e) => {
  console.log(
    "ERROR",
    e.message.slice(0, 140),
    e.stack?.split("\n")[1]?.slice(0, 180),
  );
  err.push(e.message.slice(0, 145));
});
page.on("requestfailed", (r) => {
  if (!r.url().startsWith("blob:")) console.log("FAIL", r.url().slice(0, 110));
});
page.on("request", (r) => {
  if (/^https?:/.test(r.url()) && !r.url().includes("127.0.0.1"))
    err.push("remote request");
});
page.setDefaultTimeout(6500);
const sleep = (t) => page.waitForTimeout(t),
  sel = (id) => page.locator('[data-x="' + id + '"]:visible').last();
const click = async (id, delay = 65) => {
  const f = id.startsWith("@")
    ? page.locator('[data-act="' + id.slice(1) + '"]:visible').last()
    : sel(id);
  await f[pad ? "tap" : "click"]();
  if (delay) await sleep(film ? Math.max(delay, 460) : delay);
};
const state = () =>
  page.evaluate(
    () =>
      JSON.parse(
        localStorage.getItem(
          "beyond:" + localStorage.getItem("turntail-beyond-current"),
        ) || "{}",
      ).run?.expedition,
  );
const shot = async (label) => {
  await sleep(220);
  await sharp(await page.screenshot())
    .resize({ width: pad ? 500 : 830 })
    .png()
    .toFile("reports/" + name + "-" + label + ".png");
};
async function solve() {
  const w = (await state()).work,
    q = w.q;
  console.log("Math", w.source, q.form, q.a);
  if (q.form === "build") {
    for (let i = 0; i < Math.floor(q.a / 10); i++) await click("pack", 5);
    for (let i = 0; i < q.a % 10; i++) await click("one", 5);
  } else if (q.form === "digits" || q.form === "unpack") {
    for (let i = 0; i < Math.floor(q.a / 10); i++) await click("plus:0", 5);
    for (let i = 0; i < q.a % 10; i++) await click("plus:1", 5);
  } else if (q.form === "exchange") await click("unseal");
  else
    for (const n of String(q.form === "tens" ? q.a / 10 : q.a))
      await click("digit:" + n);
  await shot("load" + q.a);
  await click("check");
  if (!(await sel("collect").count())) await shot("miss");
  await click("collect");
}
let result = 0;
try {
  await page.goto(
    opts.has("dev")
      ? "http://127.0.0.1:5193/"
      : pathToFileURL(resolve("release/Turntail Rangers.html")).href,
  );
  await page.locator('[data-act="begin"]').waitFor();
  await shot("start");
  await click("@demo");
  await click("@rush", 450);
  await shot("east");
  let visits = 0,
    rematched = false;
  for (let n = 0; n < 170; n++) {
    const s = await state();
    if (!s) throw Error("Empty save");
    console.log(s.map, s.step, s.view, s.clash?.hp || "");
    if (s.step === 26) {
      assert.ok(s.earned.includes("vaultKey"));
      assert.ok(
        s.earned.includes("pass") &&
          s.earned.includes("copper") &&
          s.earned.includes("restored"),
      );
      assert.equal(Object.keys(s.times).length, 6);
      await shot("final");
      if (opts.has("connect")) {
        await click("feather");
        await sel("v:accept").waitFor();
        await click("v:accept");
        await sel("v:track:item0").waitFor();
        const newer = await state();
        assert.equal(newer.campaign.index, 0);
        assert.equal(newer.campaign.sites[0].phase, "search");
        await shot("bramblewood");
        console.log("Reached Bramblewood from Eastbank");
        break;
      }
      await click("back");
      await click("menu");
      await click("report");
      await shot("report");
      break;
    }
    if (s.view === "world") {
      await shot(s.map + s.step);
      if (!(await page.locator(".nodeX.hot").count()))
        throw Error("Missing route");
      await click("guide");
      await page.waitForFunction(
        (v) =>
          !document.querySelector(".nodeX") ||
          JSON.parse(localStorage.getItem("beyond:preview")).run.expedition
            .map !== v,
        s.map,
      );
    } else if (s.view === "dialog") {
      if (film || n === 1) await shot("talk" + s.step);
      await click("continue");
    } else if (s.view === "school") await solve();
    else if (s.view === "ride") {
      await sleep(580);
      await shot("ride" + s.ride.id);
      if (!s.ride.id) {
        await click("left");
        await click("pause");
        if (!film) {
          await page.reload();
          await click("@demo");
          await click("@resumePreview", 250);
        }
        await click("back");
        if (opts.has("short")) break;
      }
      if (pad && s.ride.id === 1) {
        await page.setViewportSize({ width: 1180, height: 820 });
      }
      const seq = ["LRL", "RLLR", "LRRLL", "RLRRL", "LRRRRL", "RLLRLR"][
        s.ride.id
      ];
      for (let i = 0; i < seq.length; i++) {
        if (i > 0)
          await page.waitForFunction(
            (i) =>
              JSON.parse(localStorage.getItem("beyond:preview")).run.expedition
                .ride?.section === i,
            i,
            { timeout: 15500 },
          );
        const d = seq[i] === "L" ? "left" : "right";
        if (await sel(d).count()) await click(d);
        if (i === 1 && s.ride.id === 3) await shot("chase");
        if (i === 2 && s.ride.id === 4) await shot("secret");
      }
      await sel("continue").waitFor({ timeout: 14000 });
    } else if (s.view === "battle") {
      visits++;
      await sleep(935);
      const m = await state();
      if (m.view !== "battle") continue;
      const f = m.clash;
      await shot("fight" + visits);
      if (f.round === 1 && f.enemy === "foreman") {
        await click("aim:left");
        await click("hero:mirror");
        await click("pet:power");
        await click("go");
      } else if (f.round % 3 === 2 && f.mirror) await click("hero:guard");
      else if (!f.spent) {
        await click("charge");
        if (opts.has("loss") && !rematched) {
          for (let j = 0; j < 4; j++) await click("check", 850);
          rematched = true;
          continue;
        }
      } else if (f.charge) {
        if (!f.hero) await click("hero:ram");
        await click(f.specials.length ? "pet:basic" : "pet:power");
        await click("go");
      } else if (f.round % 3 === 2 && f.mirror) await click("hero:guard");
      else {
        if (f.hp <= 5 && f.snack) await click("hero:snack");
        else if (f.round % 3 === 1 && !f.mirror) await click("hero:mirror");
        else await click("hero:hit");
        await click("pet:basic");
        await click("go");
      }
    } else if (s.view === "lost") {
      await shot("lost");
      if (visits > 14) throw Error("Retry loop");
      await click(s.failures >= 2 ? "retry:shield" : "retry");
    } else throw Error("Unknown mode");
  }
  assert.equal(err.length, 0);
  if (!opts.has("short")) assert.equal((await state()).step, 26);
  console.log("OK");
} catch (e) {
  console.log(e.message.slice(0, 470));
  await shot("error");
  result = 1;
} finally {
  if (film) console.log(await page.video().path());
  await ctx.close();
  await b.close();
}
process.exitCode = result;

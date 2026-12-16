import { quiet } from "./quiet.mjs";
import { chromium, webkit } from "@playwright/test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
const mode = process.argv[2] || "student";
const keys = mode === "keys",
  pad = mode === "pad",
  film = mode === "video",
  spring = mode === "spring" || pad;
const browser = await (pad
  ? webkit.launch()
  : chromium.launch({ args: ["--enable-unsafe-swiftshader", "--mute-audio"] }));
const context = await browser.newContext({
  viewport: pad ? { width: 820, height: 1180 } : { width: 1280, height: 720 },
  hasTouch: pad,
  isMobile: pad,
  ...(film
    ? { recordVideo: { dir: "reports", size: { width: 1280, height: 720 } } }
    : {}),
});
const p = await context.newPage();
const errors = [],
  audio = [];
p.on("pageerror", (e) => {
  console.log(
    "PAGE ERROR",
    e.message.slice(0, 185),
    String(e.stack).split("\n")[1]?.slice(0, 100),
  );
  errors.push(e.message);
});
p.on("response", (r) => {
  if (!r.ok() && r.status() !== 304)
    console.log(r.status(), r.url().slice(0, 100));
});
p.on("console", (c) => {
  if (c.type() === "error") console.log("CONSOLE", c.text().slice(0, 100));
});
p.on("request", (r) => {
  if (!/^(file:|data:|blob:|http:\/\/127\.0\.0\.1)/.test(r.url()))
    errors.push(r.url().slice(0, 70));
});
p.setDefaultTimeout(18000);
await p.exposeFunction("trackCue", (name, time) => audio.push({ name, time }));
if (!film) await quiet(p);
await p.addInitScript(() => { speechSynthesis.speak = () => {}; });
await p.addInitScript(() => {
  if (!localStorage.getItem("turntail-beyond-current"))
    localStorage.setItem("turntail-beyond-current", "home");
  const f = HTMLAudioElement.prototype.play;
  HTMLAudioElement.prototype.play = function () {
    this.muted = true;
    const id = this.dataset.cue;
    this.addEventListener(
      "playing",
      () => id === this.dataset.cue && window.trackCue(id, Date.now()),
      { once: true },
    );
    return f.apply(this, arguments);
  };
});
const wait = (ms) => p.waitForTimeout(ms);
fs.mkdirSync("reports", { recursive: true });
const shot = async (id) => {
  if (film) return;
  await wait(220);
  await p.screenshot({ path: "reports/" + mode + "-" + id + ".png" });
};
const sel = (id) => p.locator('[data-act="' + id + '"]:visible').last();
async function tap(id, pause = 550) {
  const b = sel(id);
  console.log("→", id);
  if (film) {
    await b.waitFor();
    await wait(230);
    await p
      .waitForFunction(() => !document.querySelector("[data-reading]"), null, {
        timeout: 8200,
      })
      .catch(() => {});
    if (
      [
        "powerLift",
        "toBridge",
        "face",
        "lodge",
        "next",
        "explore",
        "mirror",
      ].includes(id)
    )
      await wait(620);
  }
  if (keys) {
    await b.waitFor();
    for (
      let n = 0;
      n < 65 && !(await b.evaluate((el) => el === document.activeElement));
      n++
    )
      await p.keyboard.press("Tab");
    assert.ok(
      await b.evaluate((el) => el === document.activeElement),
      "Keyboard must reach " + id,
    );
    await p.keyboard.press("Enter");
  } else if (pad) await b.tap();
  else await b.click();
  if (film) {
    await wait(pause);
    await p
      .waitForFunction(() => !document.querySelector("[data-reading]"), null, {
        timeout: 8000,
      })
      .catch(() => {});
    await wait(140);
  }
}
async function quest(q) {
  await p.locator(".quest small").filter({ hasText: q }).waitFor();
  if (film) await wait(1600);
  await tap("goal");
}
async function turn(h = "strike", a = "bite") {
  await tap(h);
  await tap(a);
  await tap("go");
}
const inspect = () =>
  p.evaluate(() => JSON.parse(localStorage.getItem("beyond:home")).run);
async function x(id) {
  const m = p.locator('[data-x="' + id + '"]:visible').last();
  if (pad) await m.tap();
  else await m.click();
}
async function charge() {
  await sel("spark:0").waitFor();
  const [a, b] = (await inspect()).task.pair,
    n = 10 - a,
    total = a + b;
  for (let i = 0; i < n; i++) await tap("spark:" + i);
  await tap("answer:" + total, 1550);
  await tap("releasePower");
}
if (film) {
  const { attachAudio } = await import("./record.mjs");
  await attachAudio(p);
}
const start = Date.now();
let audioStart = null;
try {
  await p.goto(
    process.env.URL ||
      pathToFileURL(resolve("release/Turntail Rangers.html")).href,
  );
  await sel("begin").waitFor();
  await shot("title");
  if (film) await wait(1500);
  await tap("begin", 4400);
  await shot("story");
  await sel("skin:0").waitFor({ timeout: 30000 });
  if (film) await wait(1800);
  await shot("ranger");
  await tap("skin:" + (pad ? 2 : spring ? 0 : 1), 1700);
  await shot("starter");
  await tap("starter:" + (pad ? "turtle" : spring ? "fox" : "bat"), 950);
  await tap("startTeam", 1000);
  await shot("field");
  if (pad) {
    await p.setViewportSize({ width: 1180, height: 820 });
    await wait(350);
    await shot("landscape");
  }
  if (film) {
    await p.mouse.click(510, 552);
    await wait(1050);
    await p.keyboard.press("m");
    await tap("visit:thorns", 500);
    await p
      .locator('#markers [data-act="visit:chest"]')
      .first()
      .waitFor({ state: "attached" });
    await wait(3300);
    await p.keyboard.press("m");
    await tap("visit:chest", 1600);
  }
  await quest("Nell");
  await tap("next", 3600);
  await tap("next", 2900);
  await tap("next", 1400);
  await x("continue");
  await shot("tray");
  await x("plus:0");
  await x("plus:0");
  await x("plus:0");
  await x("check");
  await x("collect");
  await x("continue");
  await x("touch:0");
  await x("touch:2");
  await x("check");
  await x("collect");
  await x("continue");
  await x("digit:1");
  await x("digit:4");
  await x("check");
  await x("collect");
  assert.deepEqual((await inspect()).warm, [3, 3, 14]);
  await quest("Beetle");
  await sel("opening").waitFor();
  await shot("beetle");
  await tap("opening", 3100);
  await turn();
  await sel("mirror").waitFor();
  await shot("choice");
  await tap(spring ? "spring" : "mirror", 4600);
  await shot("glove");
  assert.ok((await sel("spark:0").locator("span").boundingBox()).width > 28);
  if (pad) {
    await p.setViewportSize({ width: 820, height: 1180 });
    await wait(350);
  }
  await charge();
  if (spring) await turn();
  await sel(spring ? "strike" : "guard").waitFor();
  await shot("charge");
  if (spring) await turn();
  else {
    assert.equal(await sel("go").count(), 1);
    await tap("guard");
  }
  await sel("explore").waitFor();
  await shot("win");
  await tap("explore", 1400);
  await quest(spring ? "rooftop" : "garden");
  await sel("clue").waitFor();
  await shot("creek");
  if (!spring) {
    await tap("plank:4", 1200);
    await tap("befriend", 2150);
    await p
      .locator(".river .promptBar")
      .filter({ hasText: "three hearts" })
      .waitFor();
    await shot("newFriend");
    await tap("plank:1", 640);
    await tap("plank:2", 900);
  } else {
    for (const i of [10, 11, 11, 11, 7]) await tap("plank:" + i, 320);
  }
  await p.locator('.riverActions [data-act="cross"]').waitFor();
  await shot("route");
  await tap("cross", 2200);
  await quest("Find Crumb");
  await sel("powerLift").waitFor();
  await shot("mill");
  await tap("powerLift", 4300);
  await shot("lift");
  await charge(2, 14);
  await quest("lever");
  await sel("toBridge").waitFor();
  await shot("pup");
  if (!film) await tap("nickname:Biscuit");
  await tap("toBridge", 1500);
  await shot("bridge");
  await quest("Stop Brack");
  await p.locator('[data-x="check"]').first().waitFor();
  const q = (await inspect()).expedition.work.q;
  for (let i = 0; i < 10 - q.a; i++) await x("move:" + i);
  for (const n of String(q.a + q.b)) await x("digit:" + n);
  await x("check");
  await x("collect");
  await wait(400);
  if (await sel("goal").count()) await tap("goal");

  if (pad) {
    await p.setViewportSize({ width: 1180, height: 820 });
    await wait(400);
  }
  await sel("face").waitFor();
  await shot("brack");
  await tap("face", 3000);
  await shot("boss");
  await turn("strike", "flame");
  await tap(spring ? "spring" : "mirror", 3900);
  await shot("final");
  if (spring) {
    await charge(5, 12);
  } else await charge(3, 12);
  if (spring) await turn();
  else {
    await tap("guard");
    await tap("switch");
    await turn("strike", "flame");
  }
  for (let i = 0; i < (spring ? 2 : 3); i++) await turn();
  await p.locator(".ending canvas").waitFor();
  await shot("victory");
  await p.locator('[data-x="guide"]:visible').first().waitFor({ timeout: 45000 });
  await shot("atEast");
  await x("guide");
  await x("continue");
  assert.equal((await inspect()).expedition.step, 1);
  await p.reload();
  await tap("resume");
  await x("menu");
  await x("report");
  await shot("six");
  assert.equal((await inspect()).rows.length, 3);
  assert.equal((await inspect()).expedition.step, 1);
  console.log("Voice cues", audio.map((x) => x.name).join(" "));
  assert.deepEqual(errors, []);
  console.log(mode, "OK", Math.round((Date.now() - start) / 1000), "s");
} catch (e) {
  console.log(
    "ERROR",
    String(e).slice(0, 460),
    (await p.locator("body").innerText()).slice(0, 360),
  );
  await shot("error");
  process.exitCode = 1;
} finally {
  const v = p.video();
  await context.close();
  if (v)
    fs.writeFileSync(
      "reports/movie.json",
      JSON.stringify({
        path: await v.path(),
        start,
        end: Date.now(),
        audioStart,
        audio,
      }),
    );
  await browser.close();
}

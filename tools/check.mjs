import { quiet } from "./quiet.mjs";
import { chromium } from "@playwright/test";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  args: ["--enable-unsafe-swiftshader", "--mute-audio"],
});
const p = await browser.newPage({ viewport: { width: 1220, height: 738 } });
const failures = [];
const events = [];
p.setDefaultTimeout(8500);
p.on("pageerror", (e) => {
  console.log(e.message.slice(0, 130));
  failures.push(e.message);
});
await p.exposeFunction("heard", (id) => {
  if (id !== "music" && id !== "effects") events.push(id);
});
await quiet(p);
await p.addInitScript(() => {
  const play = HTMLAudioElement.prototype.play;
  HTMLAudioElement.prototype.play = function () {
    this.addEventListener("playing", () => window.heard(this.dataset.cue), {
      once: true,
    });
    return play.apply(this, arguments);
  };
});
const url =
  pathToFileURL(resolve("release/Turntail Rangers.html")).href + "?canvas";
const sel = (id) => p.locator('[data-act="' + id + '"]:visible').last();
const wait = (ms) => p.waitForTimeout(ms);
async function doAll(...actions) {
  for (const a of actions) {
    console.log(a);
    if (typeof a === "number") await wait(a);
    else if (a.startsWith("#")) await p.keyboard.press(a.slice(1));
    else if (a.startsWith("skin:")) await sel(a).click({ timeout: 30000 });
    else await sel(a).click();
  }
}
const dump = () =>
  p.evaluate(() =>
    Object.fromEntries(
      ["demo", "preview", "home", "sample"].map((id) => [
        id,
        JSON.parse(localStorage.getItem("beyond:" + id) || "null"),
      ]),
    ),
  );
async function awaitEvent(id) {
  for (let i = 0; i < 25 && !events.includes(id); i++) await wait(80);
  assert.ok(events.includes(id), id);
}
try {
  await p.goto(url);
  await doAll("demo", "profile:demo", "begin");
  await p
    .locator(".prologue")
    .getByText(/The bridge went up/)
    .waitFor({ timeout: 25000 });
  await awaitEvent("story");
  await doAll("#r", 300);
  assert.deepEqual(events, ["story", "story"]);
  await sel("skin:0").waitFor({ timeout: 15000 });
  // R restarts the opening's narration. It still stops an ordinary prompt.
  await awaitEvent("ranger");
  await doAll("#r", 80);
  assert.equal(await p.locator("[data-reading]").count(), 0);
  await doAll("skin:0", 350, "nextScene", 300, "skin:2", 250);
  assert.deepEqual(events, ["story", "story", "ranger", "starter"]);
  await doAll(
    "#Escape",
    "toggle-voice",
    "toggle-motion",
    "close",
    "starter:turtle",
    "startTeam",
    350,
  );
  const last = events.length;
  await doAll("#Enter", "next", "next", "next", 260);
  assert.equal(events.length, last);
  await doAll("#r", 400);
  assert.equal(events.length, last + 1);
  const save = (await dump()).demo;
  await doAll("#Escape", "demo", "jump:split");
  await sel("spark:0").waitFor();
  const visible = await sel("spark:0").locator("span").boundingBox();
  assert.ok(visible.width > 25 && visible.height > 25);
  await sel("spark:0").dragTo(p.locator("#frame"));
  await wait(450);
  assert.equal(await p.locator(".arrived").count(), 1);
  await doAll("spark:1", "answer:15", 250);
  assert.equal(events.length, last + 1);
  await doAll("#r", 450);
  assert.equal(events.at(-1), "gloveTwo");
  await doAll("spark:2", "spark:3", "spark:4", "answer:13");
  await p.reload();
  await doAll("demo", "resumePreview", "releasePower");
  await sel("guard").waitFor();
  assert.equal(await sel("go").count(), 1);
  assert.equal((await dump()).preview.data.fight.hp, 4);
  await doAll("#Digit2");
  await sel("rematch").waitFor();
  await doAll("rematch", "opening");
  await sel("strike").waitFor();
  await doAll("strike", "bite", "go", "spring");
  await sel("strike").waitFor();
  assert.equal(await p.locator(".sparkCase").count(), 0);
  let data = await dump();
  assert.equal(data.preview.run.rows.length, 1);
  assert.deepEqual(data.demo, save);
  await doAll("#Escape", "demo", "profile:demo", "resumeProfile");
  assert.match(await p.locator(".quest").innerText(), /Beetle/);
  await doAll(
    "#Escape",
    "demo",
    "profile:home",
    "checkReady",
    "level:3",
    "begin",
    "skin:0",
    "startTeam",
    "warm:3",
    "warm:3",
    "warm:14",
  );
  await sel("goal").waitFor();
  assert.equal((await dump()).home.run.level, 2);
  await doAll(
    "settings",
    "demo",
    "profile:sample",
    "begin",
    "skin:2",
    "startTeam",
    "#Escape",
    "insights",
  );
  assert.match(await p.locator(".report").innerText(), /SIMULATED PRIOR/);
  data = await dump();
  assert.equal(data.sample.run.history.length, 4);
  assert.equal(data.home.run.history.length, 0);
  assert.deepEqual(data.demo, save);
  await doAll("demo", "jump:boss");
  await sel("strike").waitFor();
  await doAll("target:bell", "strike", "bite", "go", "mirror");
  await sel("spark:0").waitFor();
  assert.equal((await dump()).preview.data.fight.bell, 0);
  await doAll("tip", "tip", "answer:12", "releasePower");
  await sel("guard").waitFor();
  await doAll("guard");
  await sel("strike").waitFor();
  assert.equal((await dump()).preview.data.fight.reflected, true);
  await doAll("#Escape", "demo", "jump:village", 300, "#m", "visit:thorns");
  await wait(5300);
  await doAll("#m", "visit:chest", 1800);
  assert.ok((await dump()).preview.data.charm);
  await doAll(
    "#Escape",
    "demo",
    "jump:gate",
    "opening",
    "strike",
    "bite",
    "go",
    "spring",
    "answer:15",
    "answer:13",
    "releasePower",
    "strike",
    "bite",
    "go",
  );
  await sel("retry").waitFor();
  await doAll("retry", "opening", "strike", "bite", "go", "spring");
  await sel("strike").waitFor();
  assert.equal((await dump()).preview.run.rows.length, 1);
  await p.addInitScript(() => {
    Object.defineProperty(window, "indexedDB", {
      get() {
        throw Error("Unavailable");
      },
    });
    Object.defineProperty(window, "localStorage", {
      get() {
        throw Error("Unavailable");
      },
    });
  });
  await p.reload();
  await doAll("demo", "jump:split", "tip", "tip", "answer:13", "releasePower");
  await sel("guard").waitFor();
  await doAll("#Escape", "demo");
  assert.match(await p.locator(".presenter").innerText(), /This tab only/);
  assert.deepEqual(failures, []);
  console.log("OK", events.join(" "));
} catch (e) {
  console.log(
    "FAIL",
    String(e).slice(0, 310),
    String(e.stack).split("\n").slice(-3).join(" ").slice(-215),
    events.slice(-8),
  );
  console.log((await p.locator("body").innerText()).slice(0, 200));
  await p.screenshot({ path: "reports/check.png" });
  process.exitCode = 1;
} finally {
  await browser.close();
}

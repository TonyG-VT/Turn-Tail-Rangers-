import { quiet } from "./quiet.mjs";
import { chromium } from "@playwright/test";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  args: ["--enable-unsafe-swiftshader", "--mute-audio"],
});
const p = await browser.newPage({
  viewport: { width: 1180, height: 800 },
  hasTouch: true,
  reducedMotion: "reduce",
});
const errors = [];
p.on("pageerror", (e) => errors.push(e.message));
p.setDefaultTimeout(12000);
const sel = (act) => p.locator('[data-act="' + act + '"]:visible').last();
const tap = async (...actions) => {
  for (const a of actions) await sel(a).tap();
};
const snap = async () =>
  p.evaluate(() => JSON.parse(localStorage.getItem("beyond:preview")));
const jump = async (id) => {
  await p.keyboard.press("Escape");
  await tap("demo", "jump:" + id);
};
const recorrect = async (...sparks) => {
  for (const n of sparks) await tap("spark:" + n);
};
const startBoss = async () => {
  await tap("strike", "flame", "go", "mirror");
  await sel("answer:12").waitFor();
};
const screenshot = async (caption) =>
  p.screenshot({ path: "reports/verify-" + caption + ".png" });
try {
  await quiet(p);
  await p.addInitScript(() => { speechSynthesis.speak = () => {}; });
  await p.goto(
    process.env.URL ||
      pathToFileURL(resolve("release/Turntail Rangers.html")).href,
  );
  await tap("demo", "jump:split", "spark:0", "spark:1", "answer:15");
  await p.reload();
  await tap("demo", "resumePreview");
  await sel("spark:2").waitFor();
  let state = await snap();
  assert.equal(state.data.fight.hp, 4);
  assert.equal(state.data.fight.round, 3);
  assert.equal(state.run.task.responses.length, 1);
  await recorrect(2, 3, 4);
  await tap("answer:10");
  await sel("spark:2").waitFor();
  assert.equal((await snap()).data.fight.hp, 2);
  await recorrect(2, 3, 4);
  await tap("answer:10");
  await sel("retry").waitFor();
  await screenshot("defeat");
  assert.match(await p.locator(".result").innerText(), /count the sparks/);
  state = await snap();
  assert.equal(state.data.fight.hp, 0);
  assert.equal(state.data.mode, "lost");
  await tap("retry", "opening", "guard", "mirror");
  await sel("answer:1").waitFor();
  state = await snap();
  assert.equal(state.data.fight.hp, 8);
  assert.equal(state.run.task.responses.filter((x) => !x.correct).length, 3);
  await tap("answer:1", "answer:13", "releasePower");
  await sel("guard").waitFor();
  assert.equal(await sel("go").count(), 1);
  assert.equal(await sel("strike").count(), 1);
  assert.equal(await sel("bite").count(), 1);
  await tap("guard");
  await sel("explore").waitFor();
  state = await snap();
  assert.equal(state.run.rows.length, 1);
  assert.equal(state.run.rows[0].independent, false);
  assert.equal(state.data.fight.outcome, "reflected");
  console.log(
    "Gate OK. Damage persisted once, zero hearts, retry, assisted recovery, one tap reflection.",
  );
  await jump("mill");
  await tap("goal", "powerLift", "spark:0", "spark:1", "answer:10");
  await sel("spark:2").waitFor();
  assert.equal((await snap()).run.millHp, 7);
  await recorrect(2, 3, 4, 5);
  await tap("answer:10");
  await sel("spark:2").waitFor();
  assert.equal((await snap()).run.millHp, 4);
  await recorrect(2, 3, 4, 5);
  await tap("answer:10");
  await sel("answer:1").waitFor();
  assert.equal((await snap()).run.millHp, 1);
  await tap("answer:0");
  await sel("retry").waitFor();
  assert.equal((await snap()).run.millHp, 0);
  await tap("retry");
  await sel("answer:14").waitFor();
  assert.equal((await snap()).run.millHp, 10);
  await tap("answer:14", "releasePower", "goal", "toBridge");
  await sel("goal").waitFor();
  assert.match(await p.locator(".quest").innerText(), /Stop Brack/);
  await tap("goal");
  await sel("face").waitFor();
  await screenshot("guardian");
  await tap("face");
  await sel("strike").waitFor();
  await screenshot("boss");
  console.log("Mill OK. Defeat, retry and rescue go straight to the bridge.");
  await startBoss();
  await recorrect(0, 1, 2);
  for (const expected of [5, 2]) {
    await tap("answer:10");
    await sel("spark:3").waitFor();
    assert.equal((await snap()).data.fight.hp, expected);
    await recorrect(3, 4);
  }
  await tap("answer:10");
  await sel("retry").waitFor();
  assert.equal((await snap()).data.fight.hp, 0);
  await tap("retry");
  await sel("strike").waitFor();
  assert.equal((await snap()).data.fight.hp, 10);
  await tap("strike", "flame", "go", "mirror");
  await sel("answer:1").waitFor();
  await tap("answer:1", "answer:12", "releasePower", "guard");
  await sel("strike").waitFor();
  state = await snap();
  assert.equal(state.data.fight.enemy, 10);
  assert.equal(state.data.fight.reflected, true);
  assert.equal(state.data.fight.hp, 8);
  assert.equal(state.run.rows.length, 2);
  assert.equal(state.run.rows[1].independent, false);
  console.log(
    "Brack OK. Defeat on missed answers and recovery. Reflection deals 6 and spends no companion move.",
  );
  assert.deepEqual(errors, []);
} catch (err) {
  console.log((await p.locator("body").innerText()).slice(0, 350), errors);
  await screenshot("error");
  throw err;
} finally {
  await browser.close();
}

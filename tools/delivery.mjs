import { chromium } from "@playwright/test";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import assert from "node:assert/strict";
import { quiet } from "./quiet.mjs";
const browser = await chromium.launch({
  args: ["--mute-audio", "--enable-unsafe-swiftshader"],
});
const p = await browser.newPage({
  viewport: { width: 1366, height: 768 },
  reducedMotion: "reduce",
});
const errors = [];
p.on("pageerror", (e) => errors.push(e.message.slice(0, 100)));
p.setDefaultTimeout(12500);
await quiet(p);
const key = async (id) => {
  const t = p.locator('[data-act="' + id + '"]:visible').last();
  await t.waitFor();
  for (let i = 0; i < 45; i++) {
    if (await t.evaluate((el) => el === document.activeElement)) {
      await p.keyboard.press("Enter");
      return;
    }
    await p.keyboard.press("Tab");
  }
  throw Error("Not reachable " + id);
};
const round = async (n) =>
  p.waitForFunction(
    (n) => JSON.parse(localStorage["beyond:preview"]).run.duel.round === n,
    n,
  );
try {
  const current =
    process.env.URL ||
    pathToFileURL(resolve("release/Turntail Rangers.html")).href;
  await p.goto(current);
  await key("demo");
  await key("jump:lodge");
  await key("goal");
  await key("duel:fox");
  await key("spar:rest");
  await round(1);
  await key("spar:rest");
  await round(2);
  await key("duel:fox");
  await round(0);
  await key("assistPip");
  await key("spar:pounce");
  await round(1);
  await key("spar:parry");
  await round(2);
  await key("spar:rest");
  await round(3);
  await key("spar:pounce");
  await round(4);
  assert.equal(
    await p.evaluate(
      () => JSON.parse(localStorage["beyond:preview"]).run.ribbon,
    ),
    true,
  );
  await key("lodge");
  await key("goal");
  await key("region:3");
  await key("catalog");
  assert.equal(
    await p.locator('[data-grade-choice="3"]').getAttribute("aria-pressed"),
    "true",
  );
  await p.keyboard.press("Escape");
  await p.reload();
  await key("demo");
  await key("resumePreview");
  await p.locator(".atlas").waitFor();
  assert.deepEqual(errors, []);
  console.log(
    "PASS keyboard rival loss, win on retry, grade selection and saved preview",
  );
} finally {
  await browser.close();
}

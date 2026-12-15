// Visit opening references from the full catalog without advancing the linear delivery order.
import { quiet } from "./quiet.mjs";
import { chromium } from "@playwright/test";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { strict as assert } from "node:assert";
import { refs } from "../src/academy.ts";
const b = await chromium.launch({
  args: ["--mute-audio", "--enable-unsafe-swiftshader"],
});
const p = await b.newPage({ viewport: { width: 1180, height: 680 } });
p.setDefaultTimeout(6000);
await quiet(p);
const errors = [];
p.on("pageerror", (e) => errors.push(e.message.slice(0, 122)));
await p.addInitScript(() => {
  if (window.speechSynthesis) window.speechSynthesis.speak = () => {};
});
const click = async (a) =>
  p
    .locator('[data-x="' + a + '"]:visible')
    .last()
    .click();
const get = () =>
  p.evaluate(
    () => JSON.parse(localStorage.getItem("beyond:preview")).run.expedition,
  );
try {
  await p.goto(pathToFileURL(resolve("release/Turntail Rangers.html")).href);
  await p.locator('[data-act="begin"]').waitFor();
  await p.locator('[data-act="demo"]').click();
  await p.locator('[data-act="allskills"]').click();
  for (const code of refs.flat()) {
    await p
      .getByText("Practice a Millbrook or railway skill", { exact: true })
      .click();
    await click("v:leave:single:" + code);
    await p.locator('[data-x="away"]:visible').waitFor();
    const q = (await get()).work.q;
    assert.equal(q.ref, code);
    await click("away");
    await click("menu");
    await click("report");
    await click("gradeBook");
    console.log(code, q.form);
  }
  const save = await get();
  assert.deepEqual(save.cursor, [0, 0, 0, 0, 0, 0]);
  assert.equal(save.drafts.length, 12);
  assert.deepEqual(errors, []);
  console.log("PASS opening drills and draft isolation");
} catch (e) {
  console.error(e.message.slice(0, 350));
  await p.screenshot({ path: "reports/direct-check.png" });
  process.exitCode = 1;
} finally {
  await b.close();
}

import { chromium } from "@playwright/test";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { quiet } from "./quiet.mjs";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  args: ["--enable-unsafe-swiftshader", "--mute-audio"],
});
const p = await browser.newPage({
  reducedMotion: "reduce",
  viewport: { width: 1280, height: 740 },
});
p.setDefaultTimeout(11000);
const errors = [];
p.on("pageerror", (e) => errors.push(e.message.slice(0, 130)));
await quiet(p);
const sel = (id) => p.locator('[data-act="' + id + '"]:visible').last();
const tap = async (...ids) => {
  for (const id of ids) {
    console.log(id);
    await sel(id).click();
  }
};
const shot = async (id) => {
  await p.waitForTimeout(250);
  await p.screenshot({ path: "reports/extra-" + id + ".png" });
};
const save = async () =>
  await p.evaluate(() => JSON.parse(localStorage["beyond:preview"] || "null"));
const next = async (n) =>
  p.waitForFunction(
    (i) =>
      JSON.parse(localStorage["beyond:preview"] || "null")?.run?.duel
        ?.round === i,
    n,
  );
try {
  await p.goto(
    process.env.URL ||
      pathToFileURL(resolve("release/Turntail Rangers.html")).href,
  );
  await tap("demo", "catalog");
  const catalog = p.locator(".catalog");
  await shot("catalog");
  for (let grade = 0; grade < 6; grade++) {
    await catalog.locator('[data-grade-choice="' + grade + '"]').click();
    for (const [src, n] of [
      ["vt", [24, 23, 27, 33, 34, 34][grade]],
      ["ref", [369, 357, 354, 414, 401, 392][grade]],
    ]) {
      await catalog.locator('[data-source="' + src + '"]').click();
      assert.equal(
        await catalog
          .locator(".scopeRows>details>" + (src === "ref" ? "div" : "details"))
          .count(),
        n,
      );
    }
  }
  await catalog.locator('[data-grade-choice="1"]').click();
  await catalog.locator("input").fill("P.12");
  assert.match(await catalog.innerText(), /Make ten to add/);
  await shot("reference");
  await catalog.locator('[data-source="vt"]').click();
  await catalog.locator("input").fill("1.OA.C.6");
  await catalog.locator(".scopeRows details details summary").first().click();
  await shot("vt");
  await p
    .locator("button[data-link]")
    .filter({ hasText: "Find Pairs That Make 10" })
    .first()
    .click();
  await shot("prior");
  assert.equal(
    await p.locator('[data-grade-choice="0"]').getAttribute("aria-pressed"),
    "true",
  );
  await p.locator("button[data-back]").click();
  assert.equal(
    await p.locator('[data-grade-choice="1"]').getAttribute("aria-pressed"),
    "true",
  );
  assert.match(await catalog.innerText(), /Find Pairs That Make 10/);
  await tap("close", "demo", "jump:creek", "clue");
  await p.locator(".tile.point").waitFor();
  await tap("plank:4");
  await p.reload();
  await tap("demo", "resumePreview");
  assert.equal((await save()).run.creek.tiles[4], 5);
  await tap("befriend");
  await p.waitForFunction(
    () => JSON.parse(localStorage["beyond:preview"]).run.bunny === true,
  );
  await tap("rewind");
  assert.equal((await save()).run.bunny, true);
  await p.keyboard.press("Escape");
  await tap("demo", "jump:lodge");
  await shot("hall");
  await p.keyboard.press("m");
  await tap("visit:friends");
  await tap("mate:pup");
  await p.keyboard.press("m");
  await tap("visit:pond");
  await tap("plank:4", "befriend");
  await p.waitForFunction(
    () => JSON.parse(localStorage["beyond:preview"]).run.bunny === true,
  );
  await tap("lodge", "goal", "duel:pup", "spar:rest");
  await next(1);
  await shot("injury");
  await p.reload();
  await tap("demo", "resumePreview");
  assert.equal((await save()).run.duel.hearts, 6);
  await tap("spar:rest");
  await next(2);
  await shot("loss");
  await tap("duel:pup", "spar:rest");
  await next(1);
  await tap("bunHeal");
  assert.equal((await save()).run.duel.hearts, 9);
  assert.equal(await sel("bunHeal").count(), 0);
  await tap("spar:parry");
  await next(2);
  await tap("lodge");
  assert.ok(!(await save()).run.ribbon);
  await p.keyboard.press("m");
  await tap("visit:atlas", "region:4", "catalog");
  assert.equal(
    await p.locator('[data-grade-choice="4"]').getAttribute("aria-pressed"),
    "true",
  );
  await tap("close", "insights");
  assert.match(await p.locator(".report").innerText(), /0\/3/);
  assert.deepEqual(errors, []);
  console.log(
    "PASS both curriculum sources, save & resume, friend change, creek from Lodge, defeat, healing and report isolation",
  );
} catch (e) {
  await shot("error");
  console.log(
    e.message.slice(0, 300),
    errors,
    (await p.locator("body").innerText()).slice(0, 300),
  );
  process.exitCode = 1;
} finally {
  await browser.close();
}

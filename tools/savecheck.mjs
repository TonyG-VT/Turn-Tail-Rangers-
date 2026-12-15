import { chromium } from "@playwright/test";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
import { quiet } from "./quiet.mjs";
const url = pathToFileURL(
  resolve(process.argv[2] || "release/Turntail Rangers.html"),
).href;
const b = await chromium.launch({
  args: ["--mute-audio", "--enable-unsafe-swiftshader"],
});
const launch = async (seed, slot = "home") => {
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await quiet(p);
  if (seed)
    await p.addInitScript(
      ({ seed, slot }) => {
        for (const key in seed) localStorage.setItem(key, seed[key]);
        localStorage.setItem("turntail-beyond-current", slot);
      },
      { seed, slot },
    );
  p.setDefaultTimeout(6100);
  await p.goto(url);
  await p.locator('[data-act="begin"]').waitFor();
  return p;
};
try {
  const p = await launch();
  const a = (p, id) =>
    p
      .locator('[data-act="' + id + '"]:visible')
      .last()
      .click();
  await a(p, "begin");
  await p.locator('[data-act="skin:2"]').waitFor({ timeout: 30000 });
  await a(p, "skin:2");
  await a(p, "starter:bat");
  await a(p, "startTeam");
  const save = await p.evaluate(() =>
    JSON.parse(localStorage.getItem("beyond:home")),
  );
  assert.equal(save.schema, 3);
  assert.equal(save.run.starter, "bat");
  const older = { ...save, schema: 2 };
  delete older.run.expedition;
  const cp = JSON.stringify(older);
  await p.close();
  const q = await launch({ "rangers:home": cp });
  await a(q, "resume");
  await q.locator('[data-act="goal"]').waitFor();
  await a(q, "market");
  await q.waitForSelector("#beyond");
  const next = await q.evaluate(() => [
    localStorage.getItem("rangers:home"),
    JSON.parse(localStorage.getItem("beyond:home")),
  ]);
  assert.equal(next[0], cp);
  assert.equal(next[1].run.session, save.run.session);
  assert.equal(next[1].run.expedition.map, "market");
  assert.equal(next[1].run.expedition.pet, "bat");
  await q.close();
  const r = await launch({
    "beyond:home": JSON.stringify({
      ...save,
      run: { ...save.run, expedition: { version: 1, map: "gone" } },
    }),
  });
  assert.equal(await r.locator('[data-act="resume"]').count(), 0);
  await a(r, "begin");
  await r.locator(".prologue canvas").waitFor();
  await r.close();
  console.log(
    "OK. Version 2 imported into the new namespace. Original bytes unchanged. Invalid expedition ignored.",
  );
} finally {
  await b.close();
}

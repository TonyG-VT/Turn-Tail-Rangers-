// Visit the live site in a headless browser, muted: first visit (loading screen, saved copy), Play,
// then a second visit. Usage: node live-test.mjs URL OUT_DIR chromium|webkit
import fs from "node:fs";
import path from "node:path";
import { chromium, webkit } from "/Users/tony.guillaro/Code/nerdy-games/turntail-rangers/node_modules/playwright/index.mjs";
import { quiet } from "/Users/tony.guillaro/Code/nerdy-games/turntail-rangers/tools/quiet.mjs";

const [, , base, outArg, which = "chromium"] = process.argv;
// The build folder the live loading page opens, read from the live index.html (such as b2/).
const BUILD = /var BUILD = "([^"]+)"/.exec(await (await fetch(new URL("index.html", base))).text())[1];
const BUILD_RE = new RegExp("/" + BUILD.replace("/", "\\/") + "$");
const OUT = path.resolve(outArg);
fs.mkdirSync(OUT, { recursive: true });
const engine = which === "webkit" ? webkit : chromium;
const browser = await engine.launch({ headless: true });
const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
const result = { browser: which, url: base, visits: {}, errors: [], game_requests: [] };
const t0 = Date.now();
const secs = () => +((Date.now() - t0) / 1000).toFixed(1);
ctx.on("requestfinished", async (req) => {
  if (!BUILD_RE.test(new URL(req.url()).pathname)) return;
  const res = await req.response();
  result.game_requests.push(`${secs()}s ${req.resourceType()} status=${res && res.status()} from_worker=${res ? res.fromServiceWorker() : "?"}`);
});

async function visit(label) {
  const page = await ctx.newPage();
  await quiet(page);
  await page.addInitScript(() => { try { window.speechSynthesis.speak = () => {}; } catch {} });
  page.on("pageerror", (e) => result.errors.push(label + ": " + String(e)));
  page.on("console", (m) => { if (m.type() === "error") result.errors.push(label + ": " + m.text()); });
  const v = (result.visits[label] = {});
  const start = Date.now();
  const at = () => +((Date.now() - start) / 1000).toFixed(1);
  await page.goto(base, { waitUntil: "commit" });
  if (label === "first") {
    await page.waitForTimeout(5000);
    v.bar_5s = await page.evaluate(() => document.getElementById("fill")?.style.width ?? "(gone)").catch(() => "(navigating)");
    await page.screenshot({ path: path.join(OUT, `${which}-first-loading-5s.png`) });
  }
  await page.waitForURL("**/" + BUILD, { timeout: 300000 });
  v.to_game_s = at();
  const play = page.getByRole("button", { name: label === "first" ? /^Play/ : /^(Play|Continue)/ }).first();
  await play.waitFor({ timeout: 300000 });
  v.play_visible_s = at();
  await page.screenshot({ path: path.join(OUT, `${which}-${label}-title.png`) });
  if (label === "first") {
    await play.click();
    await page.waitForTimeout(3000);
    await page.screenshot({ path: path.join(OUT, `${which}-first-after-play.png`) });
    v.text_after_play = (await page.locator("body").innerText()).slice(0, 80);
  }
  v.stored = await page.evaluate(async () => (await (await caches.open("turntail-builds")).keys()).map((k) => k.url));
  await page.close();
}
for (const label of ["first", "second"]) {
  try { await visit(label); } catch (e) { result.errors.push(label + " FAILED: " + String(e).split("\n")[0]); }
}
await browser.close();
fs.writeFileSync(path.join(OUT, `${which}-live.json`), JSON.stringify(result, null, 2));
console.log(JSON.stringify(result, null, 1));

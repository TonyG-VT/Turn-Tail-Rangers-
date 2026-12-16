// Serve the Netlify upload folder the way Netlify serves files (max-age=0, must-revalidate, ETag,
// content type by extension) at a limited speed, and visit it in a headless browser, muted.
// Usage: node serve-test2.mjs SITE_DIR OUT_DIR BYTES_PER_SECOND chromium|webkit allow|block
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { chromium, webkit } from "/Users/tony.guillaro/Code/nerdy-games/turntail-rangers/node_modules/playwright/index.mjs";
import { quiet } from "/Users/tony.guillaro/Code/nerdy-games/turntail-rangers/tools/quiet.mjs";

const [, , dirArg, outArg, rateArg, which = "chromium", sw = "allow"] = process.argv;
const DIR = path.resolve(dirArg);
const OUT = path.resolve(outArg);
const RATE = Number(rateArg || 3e6);
fs.mkdirSync(OUT, { recursive: true });
// The build folder the loading page opens, read from its own index.html (such as b2/).
const BUILD = /var BUILD = "([^"]+)"/.exec(fs.readFileSync(path.join(DIR, "index.html"), "utf8"))[1];
const TYPES = { ".html": "text/html; charset=UTF-8", ".js": "application/javascript; charset=UTF-8", ".webp": "image/webp" };
const log = [];
const tags = new Map();
const etag = (p) => {
  if (!tags.has(p)) tags.set(p, '"' + crypto.createHash("sha1").update(fs.readFileSync(p)).digest("hex") + '"');
  return tags.get(p);
};
const t0 = Date.now();
const secs = () => +((Date.now() - t0) / 1000).toFixed(2);

const server = http.createServer(async (req, res) => {
  let u = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (u.endsWith("/")) u += "index.html";
  const p = path.join(DIR, u);
  const entry = { at: secs(), path: u, dest: req.headers["sec-fetch-dest"], mode: req.headers["sec-fetch-mode"] };
  if (req.headers["service-worker"]) entry.sw_script = true;
  if (!p.startsWith(DIR + path.sep) || !fs.existsSync(p) || !fs.statSync(p).isFile() || u.includes("_headers")) {
    res.writeHead(404);
    res.end();
    log.push({ ...entry, status: 404 });
    return;
  }
  const tag = etag(p);
  const headers = {
    "Cache-Control": "public, max-age=0, must-revalidate",
    ETag: tag,
    "Content-Type": TYPES[path.extname(p)] || "application/octet-stream",
    "X-Robots-Tag": "noindex",
  };
  if (req.headers["if-none-match"] === tag) {
    res.writeHead(304, headers);
    res.end();
    log.push({ ...entry, status: 304 });
    return;
  }
  const buf = fs.readFileSync(p);
  res.writeHead(200, { ...headers, "Content-Length": buf.length });
  const start = Date.now();
  const CHUNK = 64 * 1024;
  let aborted = false;
  req.on("close", () => { if (!res.writableEnded) aborted = true; });
  for (let off = 0; off < buf.length && !aborted; ) {
    const end = Math.min(buf.length, off + CHUNK);
    if (!res.write(buf.subarray(off, end))) await new Promise((r) => res.once("drain", r));
    off = end;
    const wait = start + (off / RATE) * 1000 - Date.now();
    if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  }
  res.end();
  log.push({ ...entry, status: 200, bytes: buf.length, aborted, done_at: secs() });
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const base = `http://127.0.0.1:${server.address().port}/`;

const engine = which === "webkit" ? webkit : chromium;
const browser = await engine.launch({ headless: true });
const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, serviceWorkers: sw });
const result = { browser: which, service_workers: sw, rate_bytes_per_s: RATE, shots: [], errors: [], visits: {} };

async function visit(label, how) {
  const page = await ctx.newPage();
  await quiet(page);
  await page.addInitScript(() => {
    try { window.speechSynthesis.speak = () => {}; } catch {}
  });
  page.on("pageerror", (e) => result.errors.push(label + ": " + String(e)));
  page.on("console", (m) => { if (m.type() === "error") result.errors.push(label + ": " + m.text()); });
  const v = (result.visits[label] = {});
  const start = Date.now();
  const at = () => +((Date.now() - start) / 1000).toFixed(2);
  const shot = async (name) => {
    const file = path.join(OUT, `${which}-${label}-${name}.png`);
    await page.screenshot({ path: file });
    result.shots.push(`${label}-${name} @${at()}s ${page.url().replace(base, "/")}`);
  };
  if (how === "reload-game") {
    await page.goto(base + BUILD, { waitUntil: "commit" });
  } else {
    await page.goto(base, { waitUntil: "commit" });
  }
  if (label === "first") {
    await page.waitForTimeout(1000);
    v.bar_1s = await page.evaluate(() => document.getElementById("fill")?.style.width ?? "(gone)").catch(() => "(navigating)");
    await shot("1s");
    await page.waitForTimeout(3500);
    v.bar_4_5s = await page.evaluate(() => document.getElementById("fill")?.style.width ?? "(gone)").catch(() => "(navigating)");
    v.note_4_5s = await page.evaluate(() => document.getElementById("note")?.textContent ?? "(gone)").catch(() => "(navigating)");
    await shot("4.5s");
  }
  await page.waitForURL("**/" + BUILD, { timeout: 240000 });
  v.to_game_s = at();
  const play = page.getByRole("button", { name: label === "first" ? /^Play/ : /^(Play|Continue)/ }).first();
  await play.waitFor({ timeout: 240000 });
  v.play_visible_s = at();
  v.controlled_by_worker = await page.evaluate(() => !!(navigator.serviceWorker && navigator.serviceWorker.controller));
  await shot("title");
  if (label === "first") {
    await play.click();
    await page.waitForTimeout(3000);
    await shot("after-play-3s");
    v.text_after_play = (await page.locator("body").innerText()).slice(0, 120);
    v.saved_keys = await page.evaluate(() => Object.keys(localStorage));
  }
  v.stored = await page.evaluate(async () => {
    if (!("caches" in window)) return "no caches";
    const s = await caches.open("turntail-builds");
    return (await s.keys()).map((k) => k.url.replace(location.origin, ""));
  }).catch((e) => "error " + e);
  await page.close();
}

const steps = [["first"], ["second"], ["third", "reload-game"]];
for (const [label, how] of steps) {
  try { await visit(label, how); } catch (e) { result.errors.push(label + " FAILED: " + String(e).split("\n")[0]); }
}
result.requests = log;
await browser.close();
server.close();
fs.writeFileSync(path.join(OUT, `${which}-${sw}-result.json`), JSON.stringify(result, null, 2));
const game = log.filter((r) => r.path === "/" + BUILD + "index.html");
console.log(JSON.stringify({
  browser: which, sw, visits: result.visits, errors: result.errors, shots: result.shots,
  game_requests: game.map((r) => `${r.at}s ${r.status} dest=${r.dest} mode=${r.mode}${r.aborted ? " ABORTED" : ""}`),
  other_requests: log.filter((r) => r.path !== "/" + BUILD + "index.html").map((r) => `${r.at}s ${r.path} ${r.status} dest=${r.dest}${r.sw_script ? " sw-script" : ""}`),
}, null, 1));

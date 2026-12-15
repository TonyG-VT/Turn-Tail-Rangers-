// Pictures of the loading screen at several screen sizes, with the game download held slow so the
// loading screen stays up. Usage: node shots.mjs SITE_DIR OUT_DIR
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { chromium, webkit } from "/Users/tony.guillaro/Code/nerdy-games/turntail-rangers/node_modules/playwright/index.mjs";
import { quiet } from "/Users/tony.guillaro/Code/nerdy-games/turntail-rangers/tools/quiet.mjs";

const DIR = path.resolve(process.argv[2]);
const OUT = path.resolve(process.argv[3]);
fs.mkdirSync(OUT, { recursive: true });
const TYPES = { ".html": "text/html; charset=UTF-8", ".js": "application/javascript; charset=UTF-8", ".webp": "image/webp" };
const server = http.createServer(async (req, res) => {
  let u = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (u.endsWith("/")) u += "index.html";
  const p = path.join(DIR, u);
  if (!p.startsWith(DIR + path.sep) || !fs.existsSync(p)) { res.writeHead(404); res.end(); return; }
  const buf = fs.readFileSync(p);
  res.writeHead(200, { "Content-Type": TYPES[path.extname(p)] || "application/octet-stream", "Content-Length": buf.length });
  if (u === "/b1c/index.html") {
    // About 18% in the first 4 seconds, then hold: the screen stays on the loading page.
    let off = 0;
    req.on("close", () => { off = buf.length; });
    while (off < 0.18 * buf.length) {
      res.write(buf.subarray(off, off + 256 * 1024));
      off += 256 * 1024;
      await new Promise((r) => setTimeout(r, 100));
    }
    return; // never finishes; the browser is closed first
  }
  res.end(buf);
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const base = `http://127.0.0.1:${server.address().port}/`;
const sizes = [
  ["laptop", 1280, 800, chromium],
  ["wide", 1920, 1080, chromium],
  ["ipad-landscape", 1180, 820, webkit],
  ["ipad-portrait", 820, 1180, webkit],
  ["phone", 390, 844, webkit],
];
for (const [name, w, h, engine] of sizes) {
  const browser = await engine.launch({ headless: true });
  const ctx = await browser.newContext({ viewport: { width: w, height: h } });
  const page = await ctx.newPage();
  await quiet(page);
  await page.goto(base);
  await page.waitForTimeout(4600);
  await page.screenshot({ path: path.join(OUT, `${name}.png`) });
  console.log(name, w + "x" + h, page.url().replace(base, "/"), await page.evaluate(() => document.getElementById("fill").style.width));
  await browser.close();
}
server.close();
process.exit(0);

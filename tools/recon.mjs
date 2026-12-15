import { chromium, webkit } from "@playwright/test";
import { quiet } from "./quiet.mjs";
import { pathToFileURL } from "node:url";
import sharp from "sharp";
const mode = process.argv[2] || "lap",
  pad = mode === "pad";
const b = await (pad
  ? webkit.launch()
  : chromium.launch({ args: ["--mute-audio", "--enable-unsafe-swiftshader"] }));
const p = await b.newPage({
  viewport: pad ? { width: 820, height: 1180 } : { width: 1280, height: 736 },
  hasTouch: pad,
  isMobile: pad,
});
await quiet(p);
await p.addInitScript(() => {
  if (window.speechSynthesis) window.speechSynthesis.speak = () => {};
});
p.on("pageerror", (e) => console.log(e.message.slice(0, 120)));
p.setDefaultTimeout(5900);
const snap = async (id) => {
  await p.waitForTimeout(350);
  await sharp(await p.screenshot())
    .resize({ width: pad ? 508 : 822 })
    .png()
    .toFile("reports/" + mode + "-" + id + ".png");
};
const click = async (id) => {
  const l = p
    .locator(
      id.startsWith("@")
        ? '[data-act="' + id.slice(1) + '"]:visible'
        : '[data-x="' + id + '"]:visible',
    )
    .last();
  await l[pad ? "tap" : "click"]();
};
try {
  await p.goto(
    process.argv[3] || pathToFileURL("release/Turntail Rangers.html").href,
  );
  await p.locator("[data-act=begin]").waitFor();
  await snap("title");
  await click("@demo");
  await snap("demo");
  await click("@valley");
  await snap("map");
  await click("v:go:0");
  await snap("intro");
  await click("v:accept");
  await snap("field");
  await click("v:board");
  await snap("board");
  await click("v:math:A.1");
  await snap("lesson");
  await click("l:back");
  await click("v:catalog");
  await snap("catalog");
  await click("v:menu");
  await snap("menu");
  await click("v:map");
  await click("v:go:17");
  await click("v:accept");
  await snap("finalfield");
  for (let j = 0; j < 3; j++) {
    await click("v:track");
    await p.waitForFunction(
      (j) =>
        document.querySelectorAll('[data-x^="v:track:item"]').length === 2 - j,
      j,
    );
  }
  await click("v:track");
  await p.locator(".lesson-board").waitFor();
  await snap("finalchallenge");
  console.log("OK");
} catch (e) {
  console.log(e.message.slice(0, 180));
  await snap("error");
} finally {
  await b.close();
}

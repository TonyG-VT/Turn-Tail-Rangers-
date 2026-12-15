// Node 24. Run against the frozen HTML or pass a packed HTML file as argument.
// All actions use real buttons, keys or touches. No scene skipping or save edits.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { chromium } from "@playwright/test";
import { quiet } from "./quiet.mjs";

const file = process.argv[2] ?? "builds/b2b-opening/Turntail Rangers.html";
console.log(
  file,
  createHash("sha256").update(readFileSync(file)).digest("hex"),
);
const browser = await chromium.launch({
  headless: true,
  args: ["--mute-audio", "--enable-unsafe-swiftshader"],
});
const errors = [];
const [news, question] = [
  "The bridge went up, and Crumb fell onto a ledge!",
  "Can you help him get back to his mom?",
];
const action = (p, id) => p.locator(`[data-act="${id}"]:visible`).last();
const click = async (p, ...ids) => {
  for (const id of ids) await action(p, id).click();
};
const save = (p) =>
  p.evaluate(() => JSON.parse(localStorage.getItem("beyond:home")));
const canvas = (p) => p.locator(".prologue canvas");
const caption = (p, text) =>
  p
    .locator(".prologue")
    .getByText(text, { exact: true })
    .waitFor({ timeout: 25000 });
const picker = async (p, timeout = 10000) => {
  await action(p, "skin:0").waitFor({ timeout });
  assert.equal(await p.locator(".prologue").count(), 0);
  assert.equal(await p.locator(".heroCard:visible").count(), 3);
  assert.equal(await p.locator("h1").innerText(), "Pick your ranger");
};
const village = (p) =>
  p
    .locator(".quest small")
    .filter({ hasText: /Talk to Nell/ })
    .waitFor();

async function launch(reducedMotion = "no-preference") {
  const p = await browser.newPage({
    viewport: { width: 1280, height: 800 },
    hasTouch: true,
    reducedMotion,
    offline: true,
  });
  p.setDefaultTimeout(12000);
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text().slice(0, 140));
  });
  await p.route(/^https?:/, (route) => {
    errors.push("External request");
    return route.abort();
  });
  await quiet(p);
  await p.addInitScript(() => {
    if (window.speechSynthesis) speechSynthesis.speak = () => {};
    // Observe actual media events, including natural completion of the guide.
    window.cues = [];
    window.clips = new Set();
    const play = HTMLAudioElement.prototype.play;
    HTMLAudioElement.prototype.play = function () {
      this.muted = true;
      if (!window.clips.has(this)) {
        window.clips.add(this);
        for (const event of ["playing", "ended", "error"]) {
          this.addEventListener(event, () => {
            window.cues.push([event, this.dataset.cue, performance.now()]);
          });
        }
      }
      return play.call(this);
    };
    // Only the final dissolve should overlap the picker's field music.
    const tone = OscillatorNode.prototype.start;
    OscillatorNode.prototype.start = function (...args) {
      // Settings makes its own tap before inserting the panel in this task.
      queueMicrotask(() => {
        if (
          document.querySelector(".prologue") &&
          !document.querySelector("#modal .sheet")
        )
          window.cues.push([
            "playing",
            document.querySelector(".prologue .setup[inert]")
              ? "dissolve"
              : "synth",
            performance.now(),
          ]);
      });
      return tone.apply(this, args);
    };
  });
  await p.goto(pathToFileURL(file).href);
  await action(p, "begin").waitFor();
  return p;
}

async function begin(p, label) {
  assert.match(await action(p, "begin").innerText(), label);
  await click(p, "begin");
  await canvas(p).waitFor();
  assert.equal(await action(p, "nextScene").count(), 0);
  assert.equal(await p.locator(".heroCard").count(), 0);
}
async function checkAudio(p, expected) {
  const events = await p.evaluate(() => window.cues);
  const starts = events
    .filter(([kind]) => kind === "playing")
    .map(([, id]) => id);
  assert.deepEqual(
    events.filter(([kind]) => kind === "error"),
    [],
  );
  assert.deepEqual(
    [
      ...new Set(
        starts.filter((id) =>
          ["music", "effects", "story", "synth", "dissolve"].includes(id),
        ),
      ),
    ].sort(),
    expected.sort(),
  );
  return starts;
}
async function disable(p, ...keys) {
  await click(p, "settings");
  for (const key of keys) {
    await click(p, "toggle-" + key);
    assert.equal(
      await action(p, "toggle-" + key).getAttribute("aria-pressed"),
      "false",
    );
  }
  await click(p, "close");
}
async function frame(p) {
  // Sample rendered pixels without including the settings panel or captions.
  return canvas(p).evaluate((scene) => {
    const tile = document.createElement("canvas");
    tile.width = 128;
    tile.height = 80;
    tile.getContext("2d").drawImage(scene, 0, 0, tile.width, tile.height);
    return tile.toDataURL();
  });
}

async function checkResize(p) {
  const time = await canvas(p).getAttribute("data-time");
  for (const [width, height] of [
    [2560, 1080],
    [768, 1024],
    [1280, 800],
  ]) {
    await p.setViewportSize({ width, height });
    await p.waitForFunction(() => {
      const c = document.querySelector(".prologue canvas");
      return (
        Math.abs(c.width / c.height - c.clientWidth / c.clientHeight) < 0.005
      );
    });
    const view = await canvas(p).boundingBox();
    assert(Math.abs(view.width - Math.min(width, height * 1.6)) < 1);
    if (height > width) assert(view.height >= height * 0.8);
    else assert(Math.abs(view.width - 1.6 * view.height) < 1);
    for (const element of [canvas(p), p.locator(".riverCaption")]) {
      const box = await element.boundingBox();
      assert(box.x >= -1 && box.y >= -1);
      assert(
        box.x + box.width <= width + 1 && box.y + box.height <= height + 1,
      );
    }
    assert.equal(await canvas(p).getAttribute("data-time"), time);
    console.log(
      "PASS resized while paused",
      width,
      height,
      "view",
      view.width,
      view.height,
    );
  }
}

async function checkHandoff(p, play) {
  // Leave the pointer at the actual Play position, even after visiting Settings.
  await p.mouse.move(play.x + play.width / 2, play.y + play.height / 2);
  await p.waitForFunction(() => {
    const scene = document.querySelector(".prologue canvas");
    if (!scene) return true;
    const layer = document.querySelector(".prologue .setup");
    if (!layer) return false;
    (window.dissolve ??= []).push({
      time: Number(scene.dataset.time),
      opacity: Number(getComputedStyle(layer).opacity),
      inert: layer.inert && !layer.querySelector("[data-act], [data-primary]"),
      cards: layer.querySelectorAll(".heroCard").length,
    });
    return false;
  });
  const frames = await p.evaluate(() => window.dissolve);
  assert(frames?.length >= 3, "Missing picker dissolve");
  assert(frames[0].opacity < 0.3 && frames.at(-1).opacity > 0.7);
  for (const frame of frames) {
    assert(frame.inert && frame.cards === 3);
    assert(Math.abs(frame.opacity - (frame.time - 18.6) / 0.4) < 0.005);
  }
  await picker(p);
  await p.waitForTimeout(200);
  const cards = p.locator(".heroCard");
  const neutral = await cards.evaluateAll((elements) =>
    elements.map((card) => {
      const css = getComputedStyle(card);
      return [
        css.backgroundImage,
        css.filter,
        css.translate,
        card.classList.contains("picked"),
      ];
    }),
  );
  assert(await cards.first().evaluate((el) => el.matches(":hover")));
  assert.deepEqual(neutral[0], neutral[1]);
  assert.deepEqual(neutral[0], neutral[2]);
  assert.equal(neutral[0][3], false);
  await cards.nth(1).hover();
  await cards.nth(1).focus();
  await p.keyboard.press("Tab");
  const reed = cards.nth(2);
  assert(
    await reed.evaluate(
      (el) =>
        el.matches(":focus-visible") &&
        getComputedStyle(el).outlineStyle !== "none",
    ),
  );
  const colors = await cards.evaluateAll((elements) =>
    elements.map((el) => getComputedStyle(el).backgroundImage),
  );
  assert(colors.every((value) => value === neutral[0][0]));
  console.log(
    "PASS inert picker dissolve,",
    frames.length,
    "samples, Play pointer over Fern, hover and keyboard focus distinct from selection",
  );
}

async function playAndContinue(p) {
  const play = await action(p, "begin").boundingBox();
  await begin(p, /^Play/);
  await p.touchscreen.tap(600, 410);
  await p.keyboard.press("Enter");
  await p.keyboard.press("Space");
  await p.waitForFunction(() =>
    ["effects", "music"].every((cue) =>
      window.cues.some(([kind, id]) => kind === "playing" && id === cue),
    ),
  );
  const moving = await frame(p);
  await p.waitForTimeout(300);
  assert(moving !== (await frame(p)), "Full motion should move");
  await p.keyboard.press("Escape");
  await action(p, "toggle-motion").waitFor();
  const paused = await frame(p);
  await p.waitForTimeout(650);
  assert(paused === (await frame(p)), "Settings should freeze the picture");
  assert(
    await p.evaluate(() => [...window.clips].every((clip) => clip.paused)),
    "Pause the mix",
  );
  await click(p, "toggle-motion", "toggle-voice");
  await p.keyboard.press("Escape");
  await p.locator('.prologue canvas[data-shot="1"]').waitFor();
  const still = await frame(p);
  await p.waitForTimeout(300);
  assert(still === (await frame(p)), "Motion off should hold the shot");
  await p.keyboard.press("Escape");
  await click(p, "toggle-motion", "close");
  await p.waitForTimeout(300);
  assert(still !== (await frame(p)), "Motion on should resume animation");
  await caption(p, news);
  await p.waitForTimeout(300);
  assert(
    !(await p.evaluate(() => window.cues.some(([, id]) => id === "story"))),
  );
  await p.keyboard.press("Escape");
  await action(p, "toggle-voice").waitFor();
  await checkResize(p);
  await click(p, "toggle-voice", "close");
  await p.waitForFunction(() =>
    window.cues.some(([kind, id]) => kind === "playing" && id === "story"),
  );
  await caption(p, question);
  await checkHandoff(p, play);
  await p.waitForFunction(() =>
    window.cues.some(([kind, id]) => kind === "playing" && id === "ranger"),
  );
  const starts = await checkAudio(p, ["effects", "music", "story", "dissolve"]);
  assert.equal(starts.filter((id) => id === "story").length, 1);
  assert.equal(starts.filter((id) => id === "ranger").length, 1);
  assert(
    await p.evaluate(() =>
      [...window.clips].every(
        (clip) =>
          !["story", "effects", "music"].includes(clip.dataset.cue) ||
          clip.paused,
      ),
    ),
  );
  const fern = await action(p, "skin:0").boundingBox();
  await p.keyboard.press("Enter");
  await click(p, "nextScene");
  await picker(p);
  await click(p, "skin:1", "starter:turtle", "startTeam");
  await village(p);
  const { run } = await save(p);
  assert.equal(run.skin, 1);
  assert.equal(run.starter, "turtle");
  assert.deepEqual(run.warm, []);
  await p.reload();
  await click(p, "resume");
  await village(p);
  assert.equal((await save(p)).run.session, run.session);
  assert.equal(await p.locator(".prologue").count(), 0);
  await checkAudio(p, []);
  console.log(
    "PASS Play, taps and keys, settings pause, motion and voice toggles, subtitles, picker, Back, village, saved Continue",
  );
  return { x: fern.x + fern.width / 2, y: fern.y + fern.height / 2 };
}

async function newGame(p, fern) {
  await p.reload();
  await disable(p, "music", "effects");
  await click(p, "demo", "checkReady", "close");
  await begin(p, /^New game/);
  await caption(p, question);
  await p.locator(".prologue .voice").click();
  await caption(p, news);
  await caption(p, question);
  const reading = p.locator(".prologue .voice[data-reading]");
  assert.equal(await reading.count(), 1);
  await p.keyboard.press("r");
  assert.equal(await reading.count(), 0);
  assert(
    await p.evaluate(() =>
      [...window.clips].some(
        (clip) => clip.dataset.cue === "story" && clip.paused,
      ),
    ),
    "R should stop an explicit replay",
  );
  await p.keyboard.press("r");
  await caption(p, news);
  assert.equal(await reading.count(), 1);
  await caption(p, question);
  // Hold a finger exactly where the first ranger will appear, across the cut.
  const cdp = await p.context().newCDPSession(p);
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [fern],
  });
  await picker(p);
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  await p.waitForTimeout(350);
  await picker(p);
  const starts = await checkAudio(p, ["story"]);
  assert.equal(starts.filter((id) => id === "story").length, 3);
  // The scene clock may pause the guide within one frame of the MP3 end.
  const tail = await p.evaluate(() => {
    const guide = [...window.clips].find(
      (clip) => clip.dataset.cue === "story",
    );
    return guide.duration - guide.currentTime;
  });
  assert(tail < 0.1, "R replay lost " + tail + " seconds of the guide");
  await action(p, "skin:0").tap();
  await click(p, "startTeam", "warm:3", "warm:3", "warm:14");
  await village(p);
  assert.deepEqual((await save(p)).run.warm, [3, 3, 14]);
  console.log(
    "PASS New game, voice only, speaker replay, R stop and replay, held touch, warm-up",
  );
}

async function silentAndReduced() {
  const p = await launch("reduce");
  await disable(p, "music", "effects", "voice");
  await begin(p, /^Play/);
  const stills = new Set();
  await p.waitForTimeout(400);
  for (let i = 0; i < 20; i++) {
    stills.add(await frame(p));
    await p.waitForTimeout(500);
  }
  await caption(p, news);
  stills.add(await frame(p));
  await caption(p, question);
  stills.add(await frame(p));
  await picker(p);
  assert(
    stills.size >= 4 && stills.size <= 8,
    "Expected cuts between still views, saw " + stills.size,
  );
  assert.deepEqual(await checkAudio(p, []), []);
  console.log(
    "PASS muted, subtitles intact, reduced motion,",
    stills.size,
    "distinct pictures in 22 samples",
  );
  await p.close();
}

async function soundSwitches() {
  for (const [off, on] of [
    ["music", "effects"],
    ["effects", "music"],
  ]) {
    const p = await launch();
    await disable(p, "voice", off);
    await begin(p, /^Play/);
    await p.waitForFunction(
      (cue) =>
        window.cues.some(([kind, id]) => kind === "playing" && id === cue),
      on,
    );
    await p.waitForTimeout(1200);
    await checkAudio(p, [on]);
    await p.reload();
    await click(p, "resume");
    await picker(p, 3000);
    await p.close();
  }
  console.log(
    "PASS separate music and effects controls, Continue from interrupted opening",
  );
}

try {
  const p = await launch();
  const fern = await playAndContinue(p);
  await newGame(p, fern);
  await p.close();
  await silentAndReduced();
  await soundSwitches();
  assert.deepEqual(errors, []);
  console.log("PASS no page errors, console errors or network requests");
} finally {
  await browser.close();
}

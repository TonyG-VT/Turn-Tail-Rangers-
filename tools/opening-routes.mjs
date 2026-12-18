// Node 24. Arguments: packed HTML, optional JPEG evidence directory.
// Add --windows as the last argument to run just the six layout checks.
// All actions use real buttons, keys or touches. No scene skipping or save edits.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "@playwright/test";
import { quiet } from "./quiet.mjs";

const file = process.argv[2] ?? "builds/b2e-opening/Turntail Rangers.html";
const evidence = process.argv[3];
const build = createHash("sha256").update(readFileSync(file)).digest("hex");
const windows = [
  [2560, 1080],
  [1920, 1080],
  [1024, 768],
  [768, 1024],
  [390, 844],
  [1280, 800],
];
console.log(file, build);
const browser = await chromium.launch({
  headless: true,
  args: [
    "--mute-audio",
    "--disable-background-networking",
    "--enable-unsafe-swiftshader",
  ],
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

async function launch(reducedMotion = "no-preference", stills = false) {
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
    for (const { prototype } of [OscillatorNode, AudioBufferSourceNode]) {
      const start = prototype.start;
      prototype.start = function (...args) {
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
        return start.apply(this, args);
      };
    }
  });
  if (stills) await p.clock.install();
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
  for (const [width, height] of windows) {
    await p.setViewportSize({ width, height });
    await p.waitForFunction(() => {
      const c = document.querySelector(".prologue canvas");
      return (
        Math.abs(c.width / c.height - c.clientWidth / c.clientHeight) < 0.005
      );
    });
    const view = await canvas(p).boundingBox();
    assert(Math.abs(view.width - width) < 1);
    assert(Math.abs(view.height - height) < 1);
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

async function checkWindows() {
  // Only the stills use a controlled clock. The routes below play end to end.
  const p = await launch("no-preference", true);
  await p.evaluate(() => document.fonts.ready);
  await p.clock.pauseAt(new Date((await p.evaluate(() => Date.now())) + 500));
  await begin(p, /^Play/);
  const report = { build, views: [], issues: [] };
  if (evidence) mkdirSync(evidence, { recursive: true });
  await p.clock.fastForward(14200);
  await p.clock.runFor(100);
  await caption(p, news);
  for (const kind of ["opening", "picker"]) {
    if (kind === "picker") {
      await p.clock.fastForward(6050);
      await p.clock.runFor(100);
      await picker(p);
      await p.mouse.move(2, 2);
    }
    for (const [width, height] of windows) {
      const size = width + "x" + height;
      const check = (pass, label) => {
        if (!pass) report.issues.push([size, kind, label]);
      };
      await p.setViewportSize({ width, height });
      await p.clock.runFor(32);
      if (kind === "opening") {
        const rect = await canvas(p).boundingBox();
        const sub = await p.locator(".riverCaption").boundingBox();
        const scene = await canvas(p).evaluate((c) => ({
          seconds: Number(c.dataset.time),
          width: c.width,
          height: c.height,
        }));
        check(
          Math.abs(rect.x) < 1 &&
            Math.abs(rect.y) < 1 &&
            Math.abs(rect.width - width) < 1 &&
            Math.abs(rect.height - height) < 1,
          "canvas leaves bars",
        );
        check(
          Math.abs(scene.width / scene.height - width / height) < 0.005,
          "canvas ratio",
        );
        check(
          sub.x >= -1 &&
            sub.y >= -1 &&
            sub.x + sub.width <= width + 1 &&
            sub.y + sub.height <= height + 1,
          "caption overflow",
        );
        if (width === 768) check(sub.x >= 48, "portrait caption margin");
        if (width === 2560)
          check(height - sub.y - sub.height >= 50, "wide caption margin");
        report.views.push({ kind, size, rect, scene, sub });
      } else {
        const layout = await p.locator(".setup article").evaluate((panel) => {
          const bounds = panel.getBoundingClientRect();
          const cards = [...panel.querySelectorAll(".heroCard")].map((el) =>
            el.getBoundingClientRect().toJSON(),
          );
          const [a, b, c] = cards;
          return {
            panel: bounds.toJSON(),
            cards,
            left: a.left - bounds.left,
            right: bounds.right - c.right,
            gaps: [b.left - a.right, c.left - b.right],
            overflow: [
              panel.scrollWidth - panel.clientWidth,
              panel.scrollHeight - panel.clientHeight,
            ],
          };
        });
        const { panel, left, right, gaps, cards, overflow } = layout;
        check(
          panel.left >= 0 &&
            panel.top >= 0 &&
            panel.right <= width &&
            panel.bottom <= height,
          "panel offscreen",
        );
        check(
          overflow.every((v) => v === 0),
          "scrollable panel",
        );
        check(
          left > 0 && right > 0 && Math.abs(left - right) < 1,
          "unequal margins",
        );
        check(gaps[0] > 0 && Math.abs(gaps[0] - gaps[1]) < 1, "unequal gaps");
        check(
          cards.every(
            (r) =>
              Math.abs(r.width - cards[0].width) < 1 &&
              r.left > panel.left &&
              r.top > panel.top &&
              r.right < panel.right &&
              r.bottom < panel.bottom,
          ),
          "card width or clipping",
        );
        report.views.push({ kind, size, ...layout });
        console.log(
          "Picker",
          size,
          "outer margins",
          left,
          right,
          "gaps",
          ...gaps,
        );
      }
      if (evidence)
        await p.screenshot({
          path: join(evidence, kind + "-" + size + ".jpg"),
          quality: 95,
        });
    }
  }
  await p.close();
  if (evidence)
    writeFileSync(
      join(evidence, "windows.json"),
      JSON.stringify(report, null, 2) + "\n",
    );
  assert.deepEqual(report.issues, []);
  console.log(
    "PASS full-bleed canvas and three equal, complete ranger cards at all six sizes",
  );
}

async function checkHandoff(p, play) {
  // Leave the pointer at the actual Play position, even after visiting Settings.
  await p.mouse.move(play.x + play.width / 2, play.y + play.height / 2);
  await p.waitForFunction(() => {
    const scene = document.querySelector(".prologue canvas");
    if (!scene) return true;
    if (Number(scene.dataset.time) < 18) return false;
    const layer = document.querySelector(".prologue .setup");
    const caption = document.querySelector(".riverCaption");
    const opacity = (el) =>
      !el || getComputedStyle(el).display === "none"
        ? 0
        : Number(getComputedStyle(el).opacity);
    (window.dissolve ??= []).push({
      time: Number(scene.dataset.time),
      caption: opacity(caption),
      backdrop: opacity(layer),
      panel: opacity(layer?.querySelector("article")),
      inert:
        !layer ||
        (layer.inert && !layer.querySelector("[data-act], [data-primary]")),
      cards: layer?.querySelectorAll(".heroCard").length,
    });
    return false;
  });
  const frames = await p.evaluate(() => window.dissolve);
  for (const key of ["caption", "backdrop", "panel"]) {
    assert(
      frames?.some((frame) => frame[key] > 0.05 && frame[key] < 0.95),
      "Missing intermediate opacity for " + key,
    );
  }
  assert(frames.at(-1).panel > 0.7);
  assert(
    frames.some((f) => f.backdrop < 1 && f.panel > 0.05),
    "Picker must overlap the dissolve",
  );
  for (const frame of frames) {
    assert(frame.inert);
    if (frame.time <= 19.01)
      assert.equal(frame.caption, 1, "Question must hold through pause");
    if (frame.backdrop > 0) {
      assert.equal(frame.cards, 3);
      assert.equal(frame.caption, 0, "Caption still visible over lodge");
      if (frame.backdrop >= 0.95) assert(frame.panel > 0.25, "Empty plaza");
    }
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
  const overFern = await cards.first().evaluate((el) => el.matches(":hover"));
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
    "samples, pointer over Fern =",
    overFern,
    "hover and keyboard focus distinct from selection",
  );
}

async function playAndContinue(p) {
  const play = await action(p, "begin").boundingBox();
  await p.evaluate(() => {
    window.intro = [];
    function sample() {
      const el = document.querySelector(".prologue .cover");
      if (el)
        window.intro.push({
          opacity: Number(getComputedStyle(el).opacity),
          inert: el.inert && !el.querySelector("[data-act], [data-primary]"),
        });
      if (el || !document.querySelector(".prologue"))
        requestAnimationFrame(sample);
    }
    addEventListener("click", () => requestAnimationFrame(sample), {
      once: true,
      capture: true,
    });
  });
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
  const intro = await p.evaluate(() => window.intro);
  assert(
    intro.some((f) => f.opacity > 0.05 && f.opacity < 0.95),
    "Missing title dissolve",
  );
  assert(
    intro.every((f) => f.inert),
    "Title controls still active",
  );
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
          !["story", "effects"].includes(clip.dataset.cue) || clip.paused,
      ),
    ),
  );
  // The music contains a short bed under the ranger prompt. Its playback
  // must neither be cut off with the scene nor loop across later screens.
  await p.waitForFunction(
    () =>
      [...window.clips].every(
        (clip) => clip.dataset.cue !== "music" || clip.paused,
      ),
    undefined,
    { timeout: 3500 },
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
  await checkWindows();
  if (!process.argv.includes("--windows")) {
    const p = await launch();
    const fern = await playAndContinue(p);
    await newGame(p, fern);
    await p.close();
    await silentAndReduced();
    await soundSwitches();
  }
  assert.deepEqual(errors, []);
  console.log("PASS no page errors, console errors or network requests");
} finally {
  await browser.close();
}

// Node 24, Homebrew ffmpeg and studio build-checks. Use fresh output names.
// node tools/opening-film.mjs "builds/b2d-opening/Turntail Rangers.html" OUT [stills|1280x800|2560x1080|768x1024]
import assert from "node:assert/strict";
import { execFileSync, spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { once } from "node:events";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { pipeline } from "node:stream/promises";
import { setTimeout as delay } from "node:timers/promises";
import { pathToFileURL } from "node:url";
import { chromium } from "@playwright/test";
import { quiet } from "./quiet.mjs";

const [, , game, output, mode = "all"] = process.argv;
const sizes = ["1280x800", "2560x1080", "768x1024"];
assert(game && output && ["all", "stills", "zoom", ...sizes].includes(mode));
const hash = (file) =>
  createHash("sha256").update(readFileSync(file)).digest("hex");
const build = hash(game);
const save = (name, data) =>
  writeFileSync(
    join(output, name + ".json"),
    JSON.stringify({ build, ...data }, null, 2) + "\n",
    { flag: "wx" },
  );
const shots = [
  [0.31, "A bark for you"],
  [3.9, "There’s Mom"],
  [6.3, "Brack at the lever"],
  [8, "The planks tip"],
  [9.83, "Over the edge"],
  [10.47, "Four paws on rock"],
  [14.3, "Safe, but stuck"],
  [17.9, "One small paw"],
];
const fps = 30;
// The run, charge, lift and release now share one continuous view.
const hardCuts = ["1", "5", "6", "7"];

async function space() {
  for (;;) {
    const df = execFileSync("df", ["-g", homedir()], { encoding: "utf8" });
    console.log(df);
    const free = Number(df.trim().split("\n").at(-1).split(/\s+/)[3]);
    assert(Number.isFinite(free));
    if (free >= 45) return;
    await delay(300000);
  }
}

async function stills(page, play) {
  const dir = join(output, "stills");
  mkdirSync(dir);
  const frames = [];
  // Freeze only this visit. The films below use the browser's real clock.
  await page.clock.pauseAt(
    new Date((await page.evaluate(() => Date.now())) + 500),
  );
  await play.click();
  const canvas = page.locator(".prologue canvas");
  let at = 0;
  for (const [index, [seconds, title]] of shots.entries()) {
    // Image decode can span several real frames on the first shot. Read back
    // the scene time each step so that a slow first draw cannot shift the rest.
    for (let i = 0; i < 8 && seconds - at > 0.022; i++) {
      await page.clock.runFor(Math.round((seconds - at) * 1000));
      at = Number(await canvas.getAttribute("data-time"));
    }
    assert(
      Math.abs(at - seconds) < 0.04,
      "Scene clock drift at " + seconds + ": " + at,
    );
    assert.equal(await canvas.getAttribute("data-shot"), String(index));
    // Playwright advances JS time but the 300 ms reset fade uses the browser's
    // real animation clock. The first shot is already past that fade in game.
    if (index === 0 && (await page.locator(".fade").count()))
      await page
        .locator(".fade")
        .evaluate((el) =>
          Promise.all(
            el.getAnimations().map((animation) => animation.finished),
          ),
        );
    const name =
      String(index + 1).padStart(2, "0") +
      "-" +
      title.replaceAll(" ", "-") +
      ".jpg";
    await page.screenshot({ path: join(dir, name), quality: 96 });
    frames.push({ name, title, at });
  }
  save("stills", { frames });
  // Compose on an empty page in memory. No intermediate HTML or frame files.
  const sheet = await page.context().newPage();
  await sheet.setViewportSize({ width: 2200, height: 800 });
  await sheet.setContent(`<style>
    body{background:#182a32;color:#fff8e4;font:24px system-ui;margin:36px}
    h1{font-size:34px}main{display:grid;grid-template-columns:repeat(4,1fr);gap:26px 18px}
    figure{margin:0}img{display:block;width:100%;margin-bottom:8px;border-radius:8px}
    b{color:#ffca59}small{float:right}
  </style><h1>Turntail Rangers · A bark by the river</h1><main>${frames
    .map(
      ({ name, title, at }, index) =>
        `<figure><img src="data:image/jpeg;base64,${readFileSync(join(dir, name)).toString("base64")}">
      <small>${at.toFixed(2)} s</small><b>${index + 1}</b> &nbsp;${title}</figure>`,
    )
    .join("")}</main>`);
  await sheet.evaluate(() =>
    Promise.all([...document.images].map((i) => i.decode())),
  );
  await sheet.screenshot({
    path: join(output, "contact-sheet.jpg"),
    quality: 95,
    fullPage: true,
  });
}

// A disconnected MediaStream destination receives the exact mix instead of
// the sound card. Route HTML narration and samples through the same graph.
function captureMix() {
  const connect = AudioNode.prototype.connect;
  const play = HTMLMediaElement.prototype.play;
  const tracks = new Map();
  const sources = new WeakSet();
  AudioNode.prototype.connect = function (target, ...args) {
    if (target !== this.context.destination)
      return connect.call(this, target, ...args);
    if (!tracks.has(this.context)) {
      const sink = this.context.createMediaStreamDestination();
      const recorder = new MediaRecorder(sink.stream, {
        mimeType: "audio/webm;codecs=opus",
        audioBitsPerSecond: 192000,
      });
      const chunks = [];
      recorder.ondataavailable = (e) => chunks.push(e.data);
      tracks.set(this.context, { at: Date.now(), sink, recorder, chunks });
      recorder.start(500);
    }
    connect.call(this, tracks.get(this.context).sink, ...args);
    return target;
  };
  HTMLMediaElement.prototype.play = function () {
    if (!sources.has(this)) {
      const ctx = tracks.keys().next().value ?? new AudioContext();
      ctx.createMediaElementSource(this).connect(ctx.destination);
      sources.add(this);
    }
    return play.call(this);
  };
  window.finishMix = () =>
    Promise.all(
      [...tracks.values()].map(
        ({ at, recorder, chunks }) =>
          new Promise((resolve, reject) => {
            recorder.onstop = () => {
              const reader = new FileReader();
              reader.onload = () =>
                resolve({ at, data: reader.result.split(",")[1] });
              reader.onerror = reject;
              reader.readAsDataURL(new Blob(chunks));
            };
            recorder.stop();
          }),
      ),
    );
}

async function record(page, play, size, viewport, withSound) {
  const session = await page.context().newCDPSession(page);
  const frames = [];
  session.on("Page.screencastFrame", ({ data, metadata, sessionId }) => {
    session.send("Page.screencastFrameAck", { sessionId }).catch(() => {});
    frames.push({
      at: Number.isFinite(metadata.timestamp)
        ? metadata.timestamp * 1000
        : Date.now(),
      jpeg: Buffer.from(data, "base64"),
    });
  });
  await page.evaluate(() => {
    window.cuts = [];
    window.sceneTicks = [];
    window.addEventListener("click", () => (window.clickAt = Date.now()), {
      once: true,
      capture: true,
    });
    function poll() {
      const canvas = document.querySelector(".prologue canvas");
      const shot =
        canvas?.dataset.shot ??
        (document.querySelector(".heroCard") ? "picker" : null);
      if (shot && shot !== window.cuts.at(-1)?.shot) {
        window.cuts.push({ shot, at: Date.now(), time: canvas?.dataset.time });
      }
      if (canvas)
        window.sceneTicks.push([Date.now(), Number(canvas.dataset.time)]);
      if (shot !== "picker") requestAnimationFrame(poll);
    }
    requestAnimationFrame(poll);
  });
  await session.send("Page.startScreencast", {
    format: "jpeg",
    // Keep the large viewport's JPEG stream within the capture bandwidth.
    quality: viewport.width > 1920 ? 90 : 92,
    everyNthFrame: 1,
    maxWidth: viewport.width,
    maxHeight: viewport.height,
  });
  // Let Chromium finish starting its audio service on the disposable title
  // page. The game still opens its own context at Play. No audio nodes are
  // attached here, and no part of the click or the first shot is trimmed.
  await page.evaluate(async () => {
    const context = new AudioContext({ latencyHint: "interactive" });
    await context.close();
  });
  await page.waitForTimeout(4000);
  await play.click();
  await page.getByRole("heading", { name: "Pick your ranger" }).waitFor();
  await page.waitForTimeout(2100); // Includes the entire 1.675 s picker prompt.
  await session.send("Page.stopScreencast");
  const tracks = withSound ? await page.evaluate(() => window.finishMix()) : [];
  assert(!withSound || tracks.length);
  const { cuts, clickAt, sceneTicks } = await page.evaluate(() => ({
    cuts: window.cuts,
    clickAt: window.clickAt,
    sceneTicks: window.sceneTicks,
  }));
  assert.deepEqual(
    cuts.map((c) => c.shot),
    ["0", "1", "2", "3", "4", "5", "6", "7", "picker"],
  );
  const start = clickAt - 250;
  const duration = (cuts.at(-1).at + 1900 - start) / 1000;
  // Chromium may finish the next JPEG before the previous one, especially
  // across a cut. Searching an unsorted queue can hold one image forever.
  const lateFrames = frames.filter(
    (f, i) => i && f.at < frames[i - 1].at,
  ).length;
  frames.sort((a, b) => a.at - b.at);
  assert(frames.length && frames[0].at <= start, "Missing title frame");
  // CDP timestamps are uneven. Sample the nearest actual picture at each
  // 30 Hz tick without changing the duration or interpolating new pictures.
  const selected = [];
  let freshSamples = 0;
  let i = 0;
  for (let n = 0; n < Math.round(duration * fps); n++) {
    const t = start + (n * 1000) / fps;
    while (
      frames[i + 1] &&
      Math.abs(frames[i + 1].at - t) <= Math.abs(frames[i].at - t)
    )
      i++;
    // An uneven stream can put the same source nearest two ticks. Prefer
    // the next real frame if it falls within this tick's 33 ms interval.
    // Keep longer stalls intact so they still fail the repeat check.
    if (
      selected.at(-1) === frames[i] &&
      frames[i + 1] &&
      frames[i + 1].at < t + 1000 / fps &&
      t >= cuts[0].at &&
      t < cuts.at(-1).at
    ) {
      i++;
      freshSamples++;
    }
    selected.push(frames[i]);
  }
  const lagMs = Math.max(
    ...selected.map((frame, n) => {
      const tick = start + (n * 1000) / fps;
      return tick >= cuts[0].at && tick <= cuts.at(-1).at
        ? Math.abs(frame.at - tick)
        : 0;
    }),
  );
  assert(
    lagMs < 150,
    "No fresh picture near at least one scene tick: " + lagMs + " ms",
  );
  const file = join(output, "film-" + size + ".mp4");
  assert.equal(hash(game), build, "Packed file changed while recording");
  const timeline = cuts.map((c) => ({ ...c, at: c.at - start }));
  const marks = keyframes(selected, timeline);
  await encode(file, selected, tracks, start, marks);
  const stamps = selected.map((f) => Math.round(f.at - start));
  const report = {
    file,
    sha256: hash(file),
    clickMs: clickAt - start,
    cutsMs: timeline,
    forcedKeyframes: marks,
    audioStartsMs: tracks.map((t) => t.at - start),
    sourceFrames: frames.length,
    selectedFrames: selected.length,
    sourceDuplicates: selected.flatMap((f, n) =>
      f === selected[n - 1] ? [n] : [],
    ),
    // The page clock and Chromium's presentation timestamps form two
    // independent records. The final MP4 still needs a pixel comparison.
    sceneTicks: sceneTicks.map(([at, seconds]) => [at - start, seconds]),
    freshSamples,
    lateFrames,
    lagMs,
    stampsMs: stamps,
    ...measure(file, viewport, withSound, timeline, marks),
  };
  save("film-" + size, report);
  console.log(size, report.sha256, report.shake, report.changes);
  if (report.shake.verdict !== "PASS" || report.changes.some((c) => !c.shot))
    process.exitCode = 1;
  assert.deepEqual(
    report.changes.map((c) => c.shot),
    hardCuts,
  );
  for (const frame of [...marks, ...report.changes.map((c) => c.frame)])
    assert(report.keyframes.includes(frame), "Missing keyframe " + frame);
}

// A canvas draw can precede its presentation by one or two film frames.
// Find the actual cut in the selected JPEGs before handing them to x264.
// Also put seek points on the continuous beats and the two dissolves.
function keyframes(frames, timeline) {
  const marks = timeline.map(({ at }) => Math.round((at * fps) / 1000));
  const windows = hardCuts.map((shot) => {
    const first = marks[Number(shot)] - 4;
    return frames.slice(first, first + 8).map((frame) => frame.jpeg);
  });
  const changes = luma(
    ["-f", "image2pipe", "-c:v", "mjpeg", "-i", "pipe:0"],
    "scale=in_range=full:out_range=limited,format=yuv420p,",
    Buffer.concat(windows.flat()),
  );
  assert.equal(changes.length, windows.length * 8);
  const offsets = hardCuts.map((shot, i) => {
    // Ignore each window's first sample, which follows an unrelated picture.
    const diffs = changes.slice(i * 8 + 1, i * 8 + 8);
    const offset = diffs.indexOf(Math.max(...diffs)) - 3;
    marks[Number(shot)] += offset;
    return offset;
  });
  const delay = offsets.sort((a, b) => a - b)[Math.floor(offsets.length / 2)];
  return marks.map((n, i) =>
    hardCuts.includes(timeline[i].shot) ? n : n + delay,
  );
}

// Pipe JPEGs and each browser track straight into one encoder.
async function encode(file, frames, tracks, start, marks) {
  const args = [
    "-nostdin",
    "-n",
    "-v",
    "error",
    "-f",
    "image2pipe",
    "-framerate",
    String(fps),
    "-c:v",
    "mjpeg",
    "-i",
    "pipe:0",
  ];
  const filters = tracks.map(({ at }, index) => {
    args.push("-f", "webm", "-i", "pipe:" + (index + 3));
    const shift =
      at >= start
        ? `adelay=${at - start}:all=1`
        : `atrim=start=${(start - at) / 1000},asetpts=PTS-STARTPTS`;
    return `[${index + 1}:a]${shift}[a${index}]`;
  });
  args.push("-map", "0:v");
  if (tracks.length) {
    filters.push(
      tracks.map((_, i) => `[a${i}]`).join("") +
        `amix=inputs=${tracks.length}:normalize=0,apad[mix]`,
    );
    args.push(
      "-filter_complex",
      filters.join(";"),
      "-map",
      "[mix]",
      "-c:a",
      "aac",
      "-b:a",
      "192k",
    );
  }
  args.push(
    "-vf",
    "scale=in_range=full:out_range=limited,format=yuv420p",
    "-color_range",
    "tv",
    "-c:v",
    "libx264",
    "-force_key_frames",
    "expr:" + marks.map((n) => "eq(n," + n + ")").join("+"),
    "-forced-idr",
    "1",
    "-crf",
    "17",
    "-preset",
    "fast",
    "-movflags",
    "+faststart",
    "-t",
    String(frames.length / fps),
    file,
  );
  const proc = spawn("ffmpeg", args, {
    stdio: ["pipe", "ignore", "inherit", ...tracks.map(() => "pipe")],
  });
  const ended = once(proc, "close");
  await Promise.all([
    pipeline(
      frames.map((f) => f.jpeg),
      proc.stdin,
    ),
    ...tracks.map((t, i) =>
      pipeline([Buffer.from(t.data, "base64")], proc.stdio[3 + i]),
    ),
  ]);
  assert.equal((await ended)[0], 0);
}

function luma(source, filter = "", input) {
  const stats = execFileSync(
    "ffmpeg",
    [
      "-v",
      "error",
      ...source,
      "-an",
      "-vf",
      filter +
        "signalstats,metadata=mode=print:key=lavfi.signalstats.YDIF:file=-",
      "-f",
      "null",
      "-",
    ],
    { encoding: "utf8", input },
  );
  return [...stats.matchAll(/YDIF=([.\de+-]+)/g)].map((m) => Number(m[1]));
}

// Match the portrait insert against the game's eased camera move. Decode
// the original Y plane, so the residual uses the same units as YDIF.
function portraitZoom(file, origin) {
  const w = 768,
    h = 1024;
  const first = Math.floor(origin + fps * 5.27);
  const last = Math.ceil(origin + fps * 7.65);
  const y = execFileSync(
    "ffmpeg",
    [
      "-v",
      "error",
      "-threads",
      "2",
      "-i",
      file,
      "-an",
      "-vf",
      `select='between(n,${first},${last})',extractplanes=y`,
      "-f",
      "rawvideo",
      "-",
    ],
    { maxBuffer: (last - first + 2) * w * h },
  );
  assert.equal(y.length, (last - first + 1) * w * h);
  function width(t) {
    function ease(a, b) {
      const u = Math.min(1, Math.max(0, (t - a) / (b - a)));
      return u * u * (3 - 2 * u);
    }
    return 1 - 0.39 * (ease(5.27, 6.07) - ease(6.53, 7.65));
  }
  const result = [];
  for (let frame = first + 1; frame <= last; frame++) {
    const t = (frame - origin) / fps;
    const expected = width(t) / width(t - 1 / fps);
    if (expected === 1) continue;
    const now = (frame - first) * w * h;
    // Transform pixel centres around the bearing. Allow a scale fit, never
    // a translation, when computing the full-resolution residual.
    function error(scale, step, dx = 0, dy = 0) {
      let delta = 0,
        count = 0;
      for (let j = 0; j < h; j += step) {
        const v = Math.round((j - 608.268) * scale + 608.268 + dy);
        if (v < 0 || v >= h) continue;
        for (let i = 0; i < w; i += step) {
          const u = Math.round((i - 347.404) * scale + 347.404 + dx);
          if (u < 0 || u >= w) continue;
          delta += Math.abs(y[now + j * w + i] - y[now - w * h + v * w + u]);
          count++;
        }
      }
      return delta / count;
    }
    let scale = expected,
      best = Infinity;
    for (let n = -15; n <= 15; n++) {
      const trial = expected + n / 1000;
      const score = error(trial, 12);
      if (score < best) {
        best = score;
        scale = trial;
      }
    }
    let drift = 0;
    for (let u = -2; u <= 2; u++)
      for (let v = -2; v <= 2; v++) {
        const score = error(scale, 12, u, v);
        if (score < best) {
          best = score;
          drift = Math.hypot(u, v);
        }
      }
    const residual = error(scale, 1);
    const pass =
      residual <= 20 && drift <= 1 && Math.abs(scale - expected) < 0.01;
    result.push({ frame, expected, scale, drift, residual, pass });
  }
  return result;
}

function measure(file, viewport, sound, timeline, marks) {
  const info = JSON.parse(
    execFileSync("ffprobe", [
      "-v",
      "error",
      "-show_entries",
      "stream=codec_name,codec_type,width,height,avg_frame_rate,duration,nb_frames:packet=pts_time,flags,codec_type",
      "-of",
      "json",
      file,
    ]),
  );
  const video = info.streams.find((s) => s.codec_type === "video");
  const keyframes = info.packets
    .filter((p) => p.codec_type === "video" && p.flags.includes("K"))
    .map((p) => Math.round(Number(p.pts_time) * fps));
  assert.equal(video.width, viewport.width);
  assert.equal(video.height, viewport.height);
  assert.equal(video.avg_frame_rate, fps + "/1");
  assert.equal(
    info.streams.some((s) => s.codec_type === "audio"),
    sound,
  );
  const python = join(homedir(), ".local/opt/coacd-1.0.14/bin/python");
  const script = join(
    homedir(),
    ".claude/skills/build-checks/scripts/shake.py",
  );
  // Other Macs can still record. A missing studio check must not report a pass.
  let shake = { verdict: "UNAVAILABLE" };
  if (existsSync(script) && existsSync(python)) {
    const check = spawnSync(python, ["-I", script, file, "--json"], {
      encoding: "utf8",
    });
    assert([0, 1].includes(check.status), check.stderr);
    [shake] = JSON.parse(check.stdout);
    assert.equal(shake.frames, Number(video.nb_frames));
  }
  // A frozen recording can have perfect shake numbers. Independently compare
  // the encoded title, each beat and the active picker against the prior view.
  const sampleFrames = [
    0,
    ...timeline.map((c) => Math.round(((c.at + 450) * fps) / 1000)),
  ];
  const sampleChanges = luma(
    ["-i", file],
    "select='" + sampleFrames.map((n) => "eq(n," + n + ")").join("+") + "',",
  );
  assert.equal(sampleChanges.length, sampleFrames.length);
  assert(
    sampleChanges.slice(1).every((d) => d > 1),
    "Frozen shot in encoded film " + sampleChanges,
  );
  const values = luma(["-i", file]);
  assert.equal(values.length, Number(video.nb_frames));
  const zoom =
    viewport.width === 768 ? portraitZoom(file, marks[6] - 13 * fps) : [];
  for (const step of zoom) step.raw = values[step.frame];
  const changes = [];
  values.forEach((value, frame) => {
    const move = zoom.find((z) => z.frame === frame);
    if (move ? move.pass : value <= 20) return;
    const ms = Math.round((frame * 1000) / fps);
    // Only camera cuts qualify for an exception to the jump check.
    const shot =
      timeline.find(
        (c) => hardCuts.includes(c.shot) && Math.abs(c.at - ms) <= 100,
      )?.shot ?? null;
    changes.push({ frame, ms, value, shot });
  });
  return {
    streams: info.streams,
    keyframes,
    shake,
    changes,
    zoom,
    sampleFrames,
    sampleChanges,
  };
}

async function run(which) {
  const still = which === "stills";
  const sound = which === sizes[0];
  const [width, height] = (still ? sizes[0] : which).split("x").map(Number);
  const viewport = { width, height };
  await space();
  assert.equal(hash(game), build, "Packed file changed");
  assert(
    !existsSync(join(output, still ? "stills" : "film-" + which + ".mp4")),
  );
  // On a Mac with only a matching headless shell, a cached full Chromium
  // path can be supplied for hardware-accelerated headless recording.
  const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE;
  const browser = await chromium.launch({
    headless: true,
    executablePath,
    channel: executablePath ? "chromium" : undefined,
    args: ["--mute-audio", "--disable-background-networking"],
  });
  try {
    if (!still) {
      // Warm Chromium's renderer before measuring motion. This disposable
      // profile cannot carry a save or settings into the recorded visit.
      const warm = await browser.newPage({ viewport, offline: true });
      await quiet(warm);
      await warm.addInitScript(() => {
        speechSynthesis.speak = () => {};
      });
      await warm.goto(pathToFileURL(game).href);
      await warm.locator('button[data-act="begin"]').click();
      await warm.locator(".prologue canvas").waitFor();
      await warm.waitForTimeout(1200);
      await warm.close();
    }
    const context = await browser.newContext({
      viewport,
      deviceScaleFactor: 1,
      offline: true,
    });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.addInitScript(() => {
      speechSynthesis.speak = () => {};
    });
    if (sound) await page.addInitScript(captureMix);
    else await quiet(page);
    if (still) await page.clock.install();
    await page.goto(pathToFileURL(game).href);
    const play = page
      .locator('button[data-act="begin"]')
      .filter({ hasText: "Play" });
    await play.waitFor();
    await page.evaluate(() => document.fonts.ready);
    if (still) await stills(page, play);
    else await record(page, play, which, viewport, sound);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}

if (mode === "zoom") {
  console.log(JSON.stringify(portraitZoom(game, Number(output))));
  process.exit(0);
}
mkdirSync(output, { recursive: true });
for (const which of mode === "all" ? ["stills", ...sizes] : [mode])
  await run(which);

// Node 24, Homebrew ffmpeg and studio build-checks. Use fresh output names.
// node tools/opening-film.mjs "builds/b2f-opening/Turntail Rangers.html" OUT [stills|1280x800|2560x1080|768x1024]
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
assert(game && output && ["all", "stills", ...sizes].includes(mode));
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
  // The score already has its own Web Audio gain. Never connect a
  // media element twice or route around that gain when recording.
  const create = AudioContext.prototype.createMediaElementSource;
  AudioContext.prototype.createMediaElementSource = function (element) {
    const source = create.call(this, element);
    sources.add(element);
    return source;
  };
  HTMLMediaElement.prototype.play = function () {
    if (!sources.has(this)) {
      const ctx = tracks.keys().next().value ?? new AudioContext();
      ctx.createMediaElementSource(this).connect(ctx.destination);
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
    window.lens = [];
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
      if (canvas) {
        const time = Number(canvas.dataset.time);
        window.sceneTicks.push([Date.now(), time]);
        if (canvas.width === 768 && time >= 3.4 && time <= 6.7) {
          const { a, e, f } = canvas.getContext("2d").getTransform();
          window.lens.push({ time, a, e, f });
        }
      }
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
  const { cuts, clickAt, sceneTicks, lens } = await page.evaluate(() => ({
    cuts: window.cuts,
    clickAt: window.clickAt,
    sceneTicks: window.sceneTicks,
    lens: window.lens,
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
  // The audio graph is timestamped in-page. CDP timestamps the video
  // later, at presentation. Measure that queue from the four visible
  // cuts against their page-clock events, independently of the sound.
  const presentation = timeline
    .flatMap(({ shot, at }, i) =>
      hardCuts.includes(shot) ? [(marks[i] * 1000) / fps - at] : [],
    )
    .sort((a, b) => a - b);
  const presentationMs = Math.round((presentation[1] + presentation[2]) / 2);
  assert(Math.abs(presentationMs) < 100, "Unstable presentation timing");
  // A graph timestamp tells us when MediaRecorder was created. The first
  // sample of the score can be earlier (media seek) or later (decoder
  // startup). Register the entire disconnected mix once, before encoding.
  const sync = withSound
    ? registerMix(tracks, marks, start, presentationMs)
    : null;
  const aligned = tracks.map((track) => ({
    ...track,
    at: track.at + presentationMs + sync.correctionMs,
  }));
  await encode(file, selected, aligned, start, marks);
  const stamps = selected.map((f) => Math.round(f.at - start));
  const report = {
    file,
    sha256: hash(file),
    clickMs: clickAt - start,
    cutsMs: timeline,
    forcedKeyframes: marks,
    sync,
    graphStartsMs: tracks.map((t) => t.at - start),
    presentation,
    presentationMs,
    audioStartsMs: aligned.map((t) => t.at - start),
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
    lens,
    ...measure(file, viewport, withSound, timeline, lens, marks[6] - 13 * fps),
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

// The score runs on the scene clock. Correlate only the unvoiced run
// against the original music. No sound is replaced or timed separately.
function registerMix(tracks, marks, start, presentationMs) {
  assert.equal(tracks.length, 1, "Expected one stereo page mix");
  const rate = 12000;
  const samples = (file, input) => {
    const bytes = execFileSync(
      "ffmpeg",
      [
        "-v",
        "error",
        "-i",
        file,
        "-vn",
        "-ac",
        "1",
        "-ar",
        String(rate),
        "-f",
        "f32le",
        "-",
      ],
      { input, maxBuffer: 8 * 1024 * 1024 },
    );
    return new Float32Array(bytes.buffer, bytes.byteOffset, bytes.length / 4);
  };
  const score = samples("public/opening/music.mp3");
  const mix = samples("pipe:0", Buffer.from(tracks[0].data, "base64"));
  const from = 1.5 * rate,
    to = 4.5 * rate;
  assert(Math.min(score.length, mix.length) > to + rate / 10);
  function correlation(lag, step) {
    let aa = 0,
      bb = 0,
      ab = 0;
    for (let i = from; i < to; i += step) {
      const a = score[i],
        b = mix[i + lag];
      aa += a * a;
      bb += b * b;
      ab += a * b;
    }
    return ab / Math.sqrt(aa * bb);
  }
  let best = -Infinity,
    lag = 0;
  for (let j = -rate / 10; j <= rate / 10; j++) {
    const value = correlation(j, 8);
    if (value > best) {
      lag = j;
      best = value;
    }
  }
  const match = correlation(lag, 1);
  assert(match > 0.55, "No reliable game-clock reference in recorded music");
  // Two whole-second shot starts give the frame grid of this recording.
  // The other cuts can be rounded differently because they fall between ticks.
  const origins = [marks[6] - 13 * fps, marks[7] - 16 * fps];
  assert(Math.abs(origins[0] - origins[1]) <= 1);
  const pictureMs = (1000 * (origins[0] + origins[1])) / (2 * fps);
  const scoreMs = (1000 * lag) / rate;
  const originalMs = tracks[0].at - start + presentationMs + scoreMs;
  // Round toward the first complete millisecond inside the new frame.
  const correctionMs = Math.ceil(pictureMs - originalMs);
  assert(Math.abs(correctionMs) <= 50, "Page audio clock drift");
  return { match, scoreMs, origins, pictureMs, originalMs, correctionMs };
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

// During the portrait push and pull, the raw full-frame difference can
// exceed the cut threshold. Check pixels against actual canvas matrices on
// adjacent game ticks. No arbitrary registration, pan or fit is allowed.
function portraitMotion(file, lens, origin) {
  if (!lens.length) return [];
  const w = 768,
    h = 1024,
    area = w * h;
  const first = Math.floor(origin + fps * 3.5);
  const last = Math.ceil(origin + fps * 6.6);
  const planes = execFileSync(
    "ffmpeg",
    [
      "-v",
      "error",
      "-i",
      file,
      "-an",
      "-vf",
      `select='between(n,${first},${last})',extractplanes=y`,
      "-f",
      "rawvideo",
      "-",
    ],
    { maxBuffer: (last - first + 2) * area },
  );
  assert.equal(planes.length, (last - first + 1) * area);
  const report = [];
  for (let frame = first + 1; frame <= last; frame++) {
    const time = (frame - origin) / fps;
    const base = (frame - first) * area;
    function difference(prev, next, step) {
      const scale = prev.a / next.a;
      const dx = prev.e - next.e * scale,
        dy = prev.f - next.f * scale;
      let sum = 0,
        n = 0;
      for (let j = 0; j < h; j += step) {
        const y = Math.floor((j + 0.5) * scale + dy);
        if (y < 0 || y >= h) continue;
        for (let i = 0; i < w; i += step) {
          const x = Math.floor((i + 0.5) * scale + dx);
          if (x < 0 || x >= w) continue;
          sum += Math.abs(
            planes[base + j * w + i] - planes[base - area + y * w + x],
          );
          n++;
        }
      }
      return sum / n;
    }
    // A cut time is quantised to 30 Hz. Resolve that uncertainty by
    // matching at low resolution, then test every pixel in the overlap.
    let best = Infinity,
      pair;
    for (const next of lens.filter((k) => Math.abs(k.time - time) < 0.05))
      for (const prev of lens) {
        const dt = next.time - prev.time;
        if (dt < 0.014 || dt > 0.052) continue;
        const score = difference(prev, next, 8);
        if (score < best) {
          best = score;
          pair = [prev, next];
        }
      }
    assert(pair, "No matching camera samples at " + frame);
    const [prev, next] = pair;
    report.push({
      frame,
      from: prev.time,
      to: next.time,
      residual: difference(prev, next, 1),
    });
  }
  return report;
}

function measure(file, viewport, sound, timeline, lens, origin) {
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
  const motion = portraitMotion(file, lens, origin);
  const changes = [];
  values.forEach((value, frame) => {
    const move = motion.find((m) => m.frame === frame);
    if (move) move.raw = value;
    if ((move?.residual ?? value) <= 20) return;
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
    motion,
    changes,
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

mkdirSync(output, { recursive: true });
for (const which of mode === "all" ? ["stills", ...sizes] : [mode])
  await run(which);

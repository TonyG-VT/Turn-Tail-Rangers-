// Mix packaged voices at the observed playback times. Only game audio is captured.
import fs from "node:fs";
import { execFileSync } from "node:child_process";
const draft = process.argv.includes("--draft");
const m = JSON.parse(
  fs.readFileSync("reports/" + (draft ? "draft" : "movie") + ".json"),
);
const bed = "reports/" + (draft ? "draftaudio" : "gameaudio") + ".webm";
const clips = m.audio;
const duration = (file) =>
  Number(
    execFileSync("ffprobe", [
      "-v",
      "error",
      "-show_entries",
      "format=duration",
      "-of",
      "csv=p=0",
      file,
    ]).toString(),
  );
const last =
  Number(
    execFileSync("ffprobe", [
      "-v",
      "error",
      "-select_streams",
      "a:0",
      "-show_entries",
      "packet=pts_time",
      "-of",
      "csv=p=0",
      bed,
    ])
      .toString()
      .trim()
      .split("\n")
      .at(-1),
  ) + 0.06;
const vlen = duration(m.path);
const shift = Math.max(0, vlen - (m.end - m.start) * 0.001);
const from = Math.max(0, shift + (m.audioStart - m.start) / 1000 - 1.65);
const align = Math.round(1000 * shift);
const tempo = last / ((m.end - m.audioStart) / 1000);
// If an automated tap advanced Nell's first card early, leave the card on screen
// long enough to hear her line. Normal play always advances at the player's pace.
const intro = clips.findIndex((c) => c.name === "nell");
const hold =
  intro >= 0 && clips[intro + 1]?.time - clips[intro].time < 3000 ? 5.24 : 0;
const pauseAt = hold ? (clips[intro].time - m.start + align) / 1000 + 0.32 : 0;
if (hold) for (const c of clips.slice(intro + 1)) c.time += hold * 1000;
const bedLoop = hold
  ? ",aloop=loop=1:size=" +
    Math.round(48000 * hold) +
    ":start=" +
    Math.round(48000 * (pauseAt - hold))
  : "";
const filters = [
  "[1:a]atempo=" +
    tempo.toFixed(6) +
    ",volume=1.42,adelay=" +
    (align + m.audioStart - m.start) +
    ":all=1" +
    bedLoop +
    "[bed]",
];
const inputs = ["-i", m.path, "-i", bed],
  mix = ["[bed]"];
const captionTime = (t) =>
  new Date(Math.max(0, t)).toISOString().slice(11, 23).replace(".", ",");
const transcript = JSON.parse(fs.readFileSync("src/lines.json"));
const captions = [];
clips.forEach(({ name, time }, i) => {
  const path = "public/snd/" + name + ".mp3";
  const length = duration(path);
  const gap = (clips[i + 1]?.time ?? m.end + hold * 1000) - time;
  const rate = Math.max(1, (1000 * length) / Math.max(1, gap - 55));
  if (rate > 1.24) {
    console.log("Omitted interrupted line", name);
    return;
  }
  const delay = Math.round(time - m.start + align);
  filters[filters.length] =
    "[" +
    (mix.length + 1) +
    ":a]aresample=48000,pan=stereo|c0=c0|c1=c0,atempo=" +
    rate.toFixed(4) +
    ",volume=0.93,adelay=" +
    delay +
    ":all=1[v" +
    i +
    "]";
  inputs.push("-i", path);
  mix.push("[v" + i + "]");
  captions.push(
    [
      captions.length + 1,
      captionTime(delay - from * 1000) +
        " --> " +
        captionTime(delay - from * 1000 + (1000 * length) / rate),
      transcript[name],
    ].join("\n"),
  );
});
fs.writeFileSync("reports/voice.srt", captions.join("\n\n") + "\n");
filters.push(
  mix.join("") +
    "amix=inputs=" +
    mix.length +
    ":duration=longest:normalize=0,alimiter=limit=.93:level=0,apad[audio]",
);
const out = draft
  ? "reports/preview.mp4"
  : "reports/Turntail-Rangers-Walkthrough.mp4";
console.log({ out, vlen, from, tempo, shift, lines: captions.length });
execFileSync("ffmpeg", [
  "-nostdin",
  "-hide_banner",
  "-loglevel",
  "error",
  "-y",
  ...inputs,
  "-filter_complex",
  filters.join(";"),
  "-map",
  "0:v",
  "-map",
  "[audio]",
  "-ss",
  String(from),
  "-t",
  String(draft ? 14 : vlen - from - 0.4 + hold),
  ...(hold
    ? [
        "-vf",
        "setpts='PTS+gte(T," + pauseAt + ")*" + hold + "/TB'",
        "-fps_mode",
        "cfr",
      ]
    : []),
  "-c:v",
  "libx264",
  "-threads",
  "6",
  "-preset",
  "veryfast",
  "-pix_fmt",
  "yuv420p",
  "-crf",
  "20",
  "-c:a",
  "aac",
  "-b:a",
  "160k",
  "-movflags",
  "+faststart",
  "-metadata",
  "title=Turntail Rangers • The Bridge That Barked",
  out,
]);

if (!draft) {
  const chapters = [
    ["story", "The bridge goes up"],
    ["path", "The hidden trail"],
    ["intro", "Gate Beetle"],
    ["firstGlove", "8 + 5 and guided correction"],
    ["creek", "Crossing Willow Creek"],
    ["lift", "The rescue lift"],
    ["follow", "Brack guards the bridge"],
    ["bell", "Brack the guardian"],
    ["q75", "A new arrangement"],
    ["cross", "The reunion"],
    ["hall", "Ranger Lodge"],
    ["pip", "Taking on Pip and Rumble"],
    ["region1", "K–5 map and learning report"],
  ]
    .map(([key, label]) => ({
      label,
      from: Math.max(
        0,
        (clips.find((c) => c.name === key)?.time ?? 0) -
          m.start +
          align -
          Math.round(from * 1000),
      ),
    }))
    .filter((x) => x.from > 0);
  if (chapters.length) chapters[0].from = 0;
  const meta = chapters
    .map(({ from: at, label }, i) =>
      [
        "[CHAPTER]",
        "TIMEBASE=1/1000",
        "START=" + at,
        "END=" + (chapters[i + 1]?.from ?? Math.round(1000 * duration(out))),
        "title=" + label,
      ].join("\n"),
    )
    .join("\n");
  fs.writeFileSync("reports/chapters.txt", ";FFMETADATA1\n" + meta + "\n");
  execFileSync("ffmpeg", [
    "-hide_banner",
    "-loglevel",
    "error",
    "-y",
    "-i",
    out,
    "-i",
    "reports/voice.srt",
    "-i",
    "reports/chapters.txt",
    "-map",
    "0:v:0",
    "-map",
    "0:a:0",
    "-map",
    "1:s:0",
    "-map_chapters",
    "2",
    "-metadata:s:s:0",
    "language=eng",
    "-disposition:s:0",
    "0",
    "-c:v",
    "copy",
    "-c:a",
    "copy",
    "-c:s",
    "mov_text",
    "-movflags",
    "+faststart",
    "reports/Walkthrough.mp4",
  ]);
  console.log(chapters);
}

import { KokoroTTS } from "kokoro-js";
import fs from "node:fs";
import { execFileSync } from "node:child_process";
const tts = await KokoroTTS.from_pretrained(
  "onnx-community/Kokoro-82M-v1.0-ONNX",
  { device: "cpu", dtype: "q8" },
);
for (const [name, line] of Object.entries(
  JSON.parse(fs.readFileSync("src/lines.json")),
)) {
  if (process.argv.includes("--only") && !process.argv.includes(name)) continue;
  // The cliff conversation uses Nell's recorded voice, even on a fresh build.
  if (name === "nellCliff" || name === "nellHall") continue;
  const target = "public/snd/" + name + ".mp3";
  if (fs.existsSync(target) && !process.argv.slice(2).includes(name)) continue;
  const audio = await tts.generate(line, {
    voice: ["nell", "gate", "well", "home"].includes(name)
      ? "bf_emma"
      : "af_heart",
    speed: 1,
  });
  await audio.save("art/" + name + ".wav");
  execFileSync("ffmpeg", [
    "-v",
    "error",
    "-y",
    "-i",
    "art/" + name + ".wav",
    "-af",
    "highpass=f=68,loudnorm=I=-17:TP=-1.5:LRA=8",
    "-ar",
    "24000",
    "-codec:a",
    "libmp3lame",
    "-b:a",
    "56k",
    target,
  ]);
  console.log(name);
}

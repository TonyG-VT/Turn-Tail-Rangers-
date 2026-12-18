import { readFileSync } from "node:fs";
import { eastEffects, loopSeconds } from "../src/music.ts";
import { openingCues } from "../src/openingCues.ts";

// Require the opening tracks and this release's dialogue. Reading by name
// makes a missing cue a build error and keeps unused recordings out.
export function packedAudio(lines, longway = {}) {
  const files = [
    ...Object.keys(lines).map((key) => `snd/${key}.mp3`),
    ...Object.keys(longway).map((key) => `longway/${key}.mp3`),
    ...openingCues.map((cue) => cue.file),
    ...Object.keys(loopSeconds).map((key) => `music/${key}.mp3`),
    ...Object.values(eastEffects),
    "snd/trainOut.mp3",
  ];
  return Object.fromEntries(
    files.map((file) => [
      file,
      "data:audio/mpeg;base64," + readFileSync("public/" + file, "base64"),
    ]),
  );
}

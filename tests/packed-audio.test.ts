import { readFileSync, readdirSync } from "node:fs";
import { expect, it } from "vitest";
import { openingCues } from "../src/openingCues";
import { packedAudio } from "../tools/packed-audio.mjs";

it("embeds every opening track and only requested dialogue in the one-file game", () => {
  const audio = packedAudio({ story: true });
  const tracks = readdirSync("public/opening")
    .filter((name) => name.endsWith(".mp3"))
    .map((name) => "opening/" + name);

  expect(openingCues.map((cue) => cue.channel).sort()).toEqual([
    "effects",
    "effects",
    "music",
  ]);
  expect(Object.keys(audio).sort()).toEqual(
    [...tracks, "snd/story.mp3"].sort(),
  );
  for (const file of Object.keys(audio)) {
    const [type, bytes] = audio[file].split(",");
    expect(type).toBe("data:audio/mpeg;base64");
    expect(bytes.length).toBeGreaterThan(0);
    expect(bytes).toBe(readFileSync("public/" + file, "base64"));
  }
});

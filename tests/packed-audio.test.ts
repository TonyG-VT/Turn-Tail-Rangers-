import { readFileSync, readdirSync } from "node:fs";
import { expect, it } from "vitest";
import { footfall, runEnd } from "../src/opening";
import { openingCues } from "../src/openingCues";
import { packedAudio } from "../tools/packed-audio.mjs";

it("lets the last pad finish and stops the track before replay", () => {
  const cue = openingCues.find(({ file }) => file === "opening/paws.mp3")!;
  const last = footfall(7, false, false);
  expect(cue.at).toBe(0);
  // The 76 ms pad starts 4 ms after the toe reaches its mark.
  expect(cue.until).toBeGreaterThanOrEqual(last + 0.08);
  expect(cue.until).toBeLessThanOrEqual(runEnd + 0.1);
});

it("embeds the opening, train and only requested dialogue in the one-file game", () => {
  expect(readdirSync("public/music").filter(name => name.endsWith(".ogg"))).toEqual([]);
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
    [
      ...tracks,
      "snd/story.mp3",
      "snd/trainOut.mp3",
      "music/field.mp3",
      "music/battle-2.mp3",
      "music/boss.mp3",
      "music/boss-2.mp3",
      "music/rail-2.mp3",
      "music/depths-2.mp3",
    ].sort(),
  );
  for (const file of Object.keys(audio)) {
    const [type, bytes] = audio[file].split(",");
    expect(type).toBe("data:audio/mpeg;base64");
    expect(bytes.length).toBeGreaterThan(0);
    expect(bytes).toBe(readFileSync("public/" + file, "base64"));
  }
});

import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { expect, it } from "vitest";
import lines from "../src/lines.json";

// Only spoken dialogue belongs here. A portrait on a mission or reward
// card does not make its subject the speaker.
const dialogue = {
  Nell: [
    "nell",
    "gate",
    "well",
    "ex2398172799",
    "ex148193436",
    "ex1479439437",
    "ex3689709019",
    "ex3701927984",
    "range5line0",
    "range13line0",
  ],
  Pip: [
    "pip",
    "winPip",
    "losePip",
    "winAgain",
    "ex1027764254",
    "ex3233892616",
    "ex2728789533",
    "ex1840880103",
    "ex1156338297",
    "ex3128938079",
    "range1line0",
    "range9line0",
  ],
  Otto: [
    "ex2463992014",
    "ex1008179467",
    "ex2689289964",
    "range7line0",
    "range16line0",
  ],
  Tess: [
    "ex872866047",
    "ex1718282740",
    "ex4070500435",
    "ex1014146518",
    "ex1439669575",
    "ex1567215978",
    "ex3505076828",
    "ex3325481620",
    "ex1293526957",
    "ex1362755070",
    "ex1178856912",
    "ex3904530273",
    "ex3186372512",
    "ex3219358539",
    "ex3770869223",
    "range0line0",
    "range15line0",
  ],
};

function fingerprint(files: string[]) {
  const hash = createHash("sha256");
  for (const file of files.sort()) {
    const bytes = readFileSync("public/snd/" + file);
    const digest = createHash("sha256").update(bytes).digest("hex");
    hash.update(`${file} ${digest}\n`);
  }
  return hash.digest("hex");
}

it("ships the approved recording for every character line", () => {
  const files = Object.values(dialogue)
    .flat()
    .map((key) => {
      expect(lines, key).toHaveProperty(key);
      return key + ".mp3";
    });
  expect(fingerprint(files)).toBe(
    "a320e1689b7017dff9c25a25b6579fbacafc02aee26a31fa01624a2bcf31ff93",
  );
});

it("preserves all other B1c recordings, including narration and creature cards", () => {
  const cast = new Set(
    Object.values(dialogue)
      .flat()
      .map((key) => key + ".mp3"),
  );
  const other = readdirSync("public/snd").filter(
    (file) => file.endsWith(".mp3") && !cast.has(file),
  );
  expect(fingerprint(other)).toBe(
    "9356ff313a10d5a8a955e67a8198a9b2f8385fce45da76d7dffb80ee846376ab",
  );
});

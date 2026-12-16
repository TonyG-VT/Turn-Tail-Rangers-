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

// These keys have new recordings. Keep checking their archived takes
// against the original fingerprints alongside all the unchanged recordings.
const archived = new Set([
  "nell.mp3",
  "brack.mp3",
  "wonBoss.mp3",
  "region1.mp3",
  "journal.mp3",
]);
const added = new Set(["nellCliff.mp3", "nellLongWay.mp3", "trainOut.mp3"]);

function originalFingerprint(files: string[]) {
  const hash = createHash("sha256");
  for (const file of files.sort()) {
    const dir = archived.has(file) ? "public/snd/b3/" : "public/snd/";
    const bytes = readFileSync(dir + file);
    const digest = createHash("sha256").update(bytes).digest("hex");
    hash.update(`${file} ${digest}\n`);
  }
  return hash.digest("hex");
}

it("preserves every original character recording", () => {
  const files = Object.values(dialogue)
    .flat()
    .map((key) => {
      expect(lines, key).toHaveProperty(key);
      return key + ".mp3";
    });
  expect(originalFingerprint(files)).toBe(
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
    (file) => file.endsWith(".mp3") && !cast.has(file) && !added.has(file),
  );
  expect(originalFingerprint(other)).toBe(
    "9356ff313a10d5a8a955e67a8198a9b2f8385fce45da76d7dffb80ee846376ab",
  );
});

// Each digest covers the checked caption, a newline and its MP3. A change
// to either half of a pair needs another word check.
it("keeps each new Millbrook recording with its verified caption", () => {
  const takes = {
    journal: "14ee34630829a3886264a934643e06d5cf79cada66e7ca8412ebd9db4ce620da",
    nell: "a2a15c409f7917d52bae68a6dc22f66b5bf04807119a31636ee36873d7b32cb1",
    brack: "7809f2afd46f57557612aeb9ec55ec6a508217b43ec22ddb8129b4d98e4b941b",
    wonBoss: "c887307a361282f70560e1dab31d31a6562fd69968e875b5e3cee684c1a1e7e7",
    nellCliff:
      "9a695cb9a69624ba1805c53a834abd070bdf86965c783ad86afc4d84be7fca20",
    nellLongWay:
      "4e9ba86bc6a115bf01c8328155b1e56b34db5c5c1e173f7a72aee8b84b10a6ee",
    region1: "3f7f747459839638f6876c5d62d104867505b46a7730174a617fdae95f1d8f36",
  };
  for (const key of Object.keys(takes) as (keyof typeof takes)[]) {
    const digest = createHash("sha256")
      .update(lines[key] + "\n")
      .update(readFileSync(`public/snd/${key}.mp3`))
      .digest("hex");
    expect(digest, key).toBe(takes[key]);
  }
});

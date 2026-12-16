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

// Keep checking the archived takes of replaced recordings
// against the original fingerprints alongside all the unchanged recordings.
const archived = new Map([
  ["nell.mp3", "b3/"],
  ["brack.mp3", "b3/"],
  ["wonBoss.mp3", "b3/"],
  ["region1.mp3", "b3/"],
  ["journal.mp3", "b3/"],
  ["chest.mp3", "b4/"],
]);
const added = new Set([
  "nellCliff.mp3",
  "nellLongWay.mp3",
  "latchHint.mp3",
  "latchTry.mp3",
  "aimBeetle.mp3",
  "charmCrack.mp3",
  "gateCheck.mp3",
  "mirrorLock.mp3",
  "gateRush.mp3",
  "trainOut.mp3",
  "jacket.mp3",
]);

function originalFingerprint(files: string[]) {
  const hash = createHash("sha256");
  for (const file of files.sort()) {
    const dir = "public/snd/" + (archived.get(file) ?? "");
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
it("preserves Nell's B4 greeting", () => {
  const digest = createHash("sha256")
    .update("Crumb fell onto that ledge! The basket can reach him.\n")
    .update(readFileSync("public/snd/b4/nell.mp3"))
    .digest("hex");
  expect(digest).toBe(
    "a2a15c409f7917d52bae68a6dc22f66b5bf04807119a31636ee36873d7b32cb1",
  );
});

it("keeps each new Millbrook recording with its verified caption", () => {
  const takes = {
    journal: "14ee34630829a3886264a934643e06d5cf79cada66e7ca8412ebd9db4ce620da",
    nell: "512918b7010c28a51913194abce376a679bc142ca5cb9c10e8b12f9d8c27552c",
    chest: "43a12daa59cb32a6dd4e25a1e2e76d75c67647063d684e5c1b6817723d58ee76",
    latchHint:
      "bd2add04453d193be92dc2c8b054e95836bca5a6f9364d54e71c4534872f5716",
    latchTry:
      "810116c44a5956a619282606440858a345184fae913de996bca39a37c152658c",
    aimBeetle:
      "fba6756703fee964a7ad3da5aca90ea5381ab71c675febfa7fc14ed724498af6",
    charmCrack:
      "5c65fb47ff3fe9d57911d8d9213ee62eb7463ef9c8216c2d7e4e67141f4258a6",
    gateCheck:
      "5bc73ea8854ca0217850b8d93a842553578e5dde8f168b08ece210f19403ea1e",
    mirrorLock:
      "25d7c26f73923c3b77f58ae17ff54fbc74ea2055386aaa6fcdd205e09bf705db",
    gateRush:
      "1d7010a03d586cdece4bf5731108ebe74c54874adee8aeada4791ec86d1a8ea2",
    jacket:
      "3836e2fb4b8656b40f6813b41bf1c666c7a524c2f5229ca0c6cb76e2960bb112",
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

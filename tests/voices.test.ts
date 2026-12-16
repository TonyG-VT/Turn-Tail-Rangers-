import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { expect, it } from "vitest";
import lines from "../src/lines.json";
import { packedAudio } from "../tools/packed-audio.mjs";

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
  ["heavyA.mp3", "b6/"],
  ["lever.mp3", "b6/"],
  ["liftPower.mp3", "b6/"],
  ["lift.mp3", "b6/"],
  ["nell.mp3", "b3/"],
  ["brack.mp3", "b3/"],
  ["wonBoss.mp3", "b3/"],
  ["region1.mp3", "b3/"],
  ["journal.mp3", "b3/"],
  ["chest.mp3", "b4/"],
  ["turtle.mp3", "b5/"],
  ["start.mp3", "b5/"],
  ["field.mp3", "b5/"],
  ["won.mp3", "b5/"],
]);
const added = new Set([
  "mirrorReady.mp3",
  "bellSparks.mp3",
  "liftSparks.mp3",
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
  "reedMill.mp3",
  "reedFork.mp3",
  "reedJump.mp3",
  "reedLunge.mp3",
  "reedRun.mp3",
  "reedHeal.mp3",
  "reedFirst.mp3",
  "reedLost.mp3",
  "reedShow1.mp3",
  "reedShow2.mp3",
  "reedShow3.mp3",
  "reedWon.mp3",
  "reedPins.mp3",
  "pinWear.mp3",
  "pinShell.mp3",
  "pinHook.mp3",
  "poolTilt.mp3",
  "poolTip.mp3",
  "poolFit.mp3",
  "poolMore.mp3",
  "poolSpurt.mp3",
  "poolFixed.mp3",
  "poolInvite.mp3",
  "poolDive.mp3",
  "reedWheel.mp3",
  "meetNell.mp3",
  "nellBasket.mp3",
  "nellGate.mp3",
  "nellGlove.mp3",
  "gloveSparks.mp3",
  "gateExtra.mp3",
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
    mirrorReady:
      "8307df34358256079cc0dc15c6e325e04c9a34fab5f2f3f280409d907eea3a3a",
    heavyA: "d83ef49e9675e85db17b1bb6a8691399e93cf52140c3c5d69cf743819cc7cda3",
    bellSparks:
      "eed27b4e4fab929d971b82b2d85392c74af7b39136fb6ab68e586f6ea5d33024",
    lever: "9eea9fb92e2e80f2cb83c7ff47b0d9bf9da360ecd5918123d7c36ac606164e8c",
    liftPower:
      "5edb4a7b191658cb9f3a36cd9d3b2a6ba003c39e581704e69499280a90f400d3",
    liftSparks:
      "f63b26fdc74533a1a4bd779b9d4cc6be1a1b1ff927ace49acbc63d429f68d021",
    lift: "0c84a20f3caad087481a17ae001730d23a7150d4844c64b391e149da5e634a12",
    journal: "14ee34630829a3886264a934643e06d5cf79cada66e7ca8412ebd9db4ce620da",
    turtle: "5677bcd341fb9efbc01a73899b1bb04719e274a794f3f1c8030ccf9f86665c9f",
    start: "dc58a68c7e6695468825b769d1a2dcd29b62ea2136d6aea6ed2a2f54e9aec476",
    meetNell:
      "6cc6b0fee0fecf6569bbeb5530e4d8da39055f9a3bb9a9c4e53553082834e082",
    nell: "ea740d74e1e3d9fd21fcfb04ba2ca0067aefc80c302cd7be8926c241ff4b3261",
    nellBasket:
      "7bf4cc4a367b67babb151a7c621bb6742de15f50c6e5afe4f88eb4d7d1790d17",
    nellGate:
      "65ad97a779558bd30ff9477a7573fa286d9e7a9b80dba24d40453d725b74fae4",
    nellGlove:
      "06d037e242cec3f1d746f53a9aacc6aa7e55930df009360466323049bc896639",
    gloveSparks:
      "d38a7b28d22057b2bde4647e2cdccd2ee15c8014150505c5d31d96f2a5659447",
    field: "94fc5d11406e729e42e0220a14f3af6d524a8ebce9a29825dbe8dd413f6f0e8d",
    chest: "a34b30ebc6eafef1ec9cab883081404fc8607d521752b70cd0a36d93f71fe981",
    ready: "5c953561c826c643b3c375329a86883af1c06a497198187fdd9776557df90169",
    charmCrack:
      "2cc0577369627e63b87f6924b7e876cd8ace9d53e56efa6359e83689c979656d",
    gateExtra:
      "4129733a88c0fffca7b938749bbd3ead94352d1373a0bd4442ab682e7ad6652c",
    won: "11b6ccd3293cca5eab86d30d2393a1b635a57741bcee062d5fa9662a45c589b1",
    jacket: "6849df505ca97b7308632db679a9eda0f34f549ef931b56d5e35b0cb8b365911",
    aimBeetle:
      "fba6756703fee964a7ad3da5aca90ea5381ab71c675febfa7fc14ed724498af6",
    gateCheck:
      "5bc73ea8854ca0217850b8d93a842553578e5dde8f168b08ece210f19403ea1e",
    mirrorLock:
      "25d7c26f73923c3b77f58ae17ff54fbc74ea2055386aaa6fcdd205e09bf705db",
    gateRush:
      "1d7010a03d586cdece4bf5731108ebe74c54874adee8aeada4791ec86d1a8ea2",
    reedMill:
      "fdb875e0ab90fc0fd8587fa77008d22a2e6cccf5380e9a0ba2c7d84a919c36b1",
    reedFork:
      "eca270a2119d901d4143cc4655bbbe015600d33495a2eabb8d7f0ef823782154",
    reedJump:
      "8bbbc07a96eabf5e04f46a657e8a44193a686e9af6c6b550c3e2efaaf11662e9",
    reedLunge:
      "a983e9f3ccdedfce15fef9875ec836d4372c442cef09dfa008803aa190a386ca",
    reedRun: "8a5208bde59e6b3594fc0729627ec3e842f3a4b6d921fab2ac20606ee1d76e10",
    reedHeal:
      "1a9efa346a359b3ececdf008e402dc7a86348ef9c17ceb65095312c2b365feff",
    reedFirst:
      "ec8d80dbcec3f4fba3146e21a17921094386b0f438d665ed6e8eba1d45d089d2",
    reedLost:
      "487208f04998c41ca70d421488f93b432b41fe008dbccc24b7a304eb9c512715",
    reedShow1:
      "241f962ad478addde90d8cf62ca3f1aebfc5b2591d240e86f82ce700da233326",
    reedShow2:
      "1665afb17d9bf87589a941df29bcfd59f68b60ea8d7793f8dc6f8272d5a186f5",
    reedShow3:
      "5f91ae750dc65bd77f82ff63ac34e3b3cd985c1ef749b5c12ef28f2715902b0c",
    reedWon: "2821d457e305e8785cf3b3cac28c086b346fd1cef2970d77bf1b03e9e02adbbc",
    reedPins:
      "8ac21df48b40c4c9ebf4b940987873190017c6de44e5cd435df1cad16498d2e7",
    pinWear: "2b11245cad425dc5dc23e941431ced070935c00b1652de186869608aed44c3ac",
    pinShell:
      "a7452fb52aeaa074ecdb28c28877b1e857de4244d472f06080d92b61f8b2d223",
    pinHook: "f40208fd81fe65d370c686970ffcff9fc6f50f464275904ee8410fc54ed1bbae",
    poolTilt:
      "b75096a63ce40fdb379a79cd8f5cca733438e3a5b4d82d3dff62f7683c6c0e63",
    poolTip: "5e43d6bcf37369a4d60286ebd080bac35a0001eacdc5239792771d485e18caf1",
    poolFit: "546f3f2dc5f791f897422928067b52190799fa6894967a9ff8bd4b0ad9606bf4",
    poolMore:
      "2caebbec1106af68ac0380270c2508f04967bc737c8dceb5722b620c61d27f1b",
    poolSpurt:
      "b001dff56583fc25b03d813fad4b02ad418a114e5075d7b37c1611d5869937c1",
    poolFixed:
      "9551e298230bd3adcda974290dd24f0efd5876eb9437c8c7c110f61bd34b8c13",
    poolInvite:
      "7b64ad649507e5cdaa91177156da792289e0e06b0e6b9bd9add1633763eadf28",
    poolDive:
      "5d0a99450d1e1dff6e08d72481e75b473bd9dd2deb7121051193f3521cf6cad9",
    reedWheel:
      "e25d5ce1c82206f38cc5fc14b2005c286afd350541a66de5b1c5d9f8e33259cf",
    brack: "189726bfec99dd4546c6e92f1045075b9788580ba0a5745d62a2799fea754e2d",
    wonBoss: "c887307a361282f70560e1dab31d31a6562fd69968e875b5e3cee684c1a1e7e7",
    nellCliff:
      "9a695cb9a69624ba1805c53a834abd070bdf86965c783ad86afc4d84be7fca20",
    nellLongWay:
      "4e9ba86bc6a115bf01c8328155b1e56b34db5c5c1e173f7a72aee8b84b10a6ee",
    region1: "3f7f747459839638f6876c5d62d104867505b46a7730174a617fdae95f1d8f36",
  };
  const embedded = packedAudio(takes);
  for (const key of Object.keys(takes) as (keyof typeof takes)[]) {
    const path = `snd/${key}.mp3`;
    const bytes = readFileSync("public/" + path);
    expect(
      embedded[path] === "data:audio/mpeg;base64," + bytes.toString("base64"),
      key,
    ).toBe(true);
    const digest = createHash("sha256")
      .update(lines[key] + "\n")
      .update(bytes)
      .digest("hex");
    expect(digest, key).toBe(takes[key]);
  }
});

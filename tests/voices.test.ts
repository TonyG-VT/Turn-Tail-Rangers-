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
  "nellHall.mp3",
  "gateOpen.mp3",
  "trainLeaves.mp3",
  "latchHint.mp3",
  "latchTry.mp3",
  "aimBeetle.mp3",
  "charmCrack.mp3",
  "gateCheck.mp3",
  "mirrorLock.mp3",
  "gateRush.mp3",
  "trainOut.mp3",
  "jacket.mp3",
  "reedFork.mp3",
  "reedLunge.mp3",
  "reedHeal.mp3",
  "reedPins.mp3",
  "poolTilt.mp3",
  "poolFit.mp3",
  "poolSpurt.mp3",
  "poolInvite.mp3",
  "poolDive.mp3",
  "pinShell.mp3",
  "pinHook.mp3",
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
    reedFork:
      "04db155b2bc79fd66692cd29902794d807d73ad27321804d024614ac70cf9a74",
    reedLunge:
      "aa4be1cd870e0ca1a7a502f5dece5a508120710654de7b650f53285970637e1a",
    reedHeal:
      "1a9efa346a359b3ececdf008e402dc7a86348ef9c17ceb65095312c2b365feff",
    reedPins:
      "f581360b8c46bf77ac74095b87ac051ee4c0e5bfa7be43e414855eaea24a08a2",
    poolTilt:
      "60305c56470aeda5ee457b164b9e1130c7cb97098a8b3a20854c53975949f40d",
    poolFit: "a0fd424f5ba6123a92b55ffa5b5d849dddc7d7732d26671ac29f52e4bc8411d6",
    poolSpurt:
      "a44b406685c7971650dcb251eebbfd614b3fb34fb784e20946937d145bad9b2f",
    poolInvite:
      "1ba28174d50108868b1e573a776d98bbadb00fe4252ce69fdcee1d62a32c3e05",
    poolDive:
      "347c51550875ca91fdee6a5350e62df80b9028cad5ddaacc2d057025c9d0201f",
    pinShell:
      "207df098f98bb982603d02ccb867c9adc63f60266fdf4a86f7a4dda895e8d3bf",
    pinHook: "5018072c3922d63c4076b98c7e7a9983c23f598007470c5448a50ea70b7c25c6",
    reedWheel:
      "3fa2a9c9a8c9790abacc10a08a86fc78fcdf2c91a256f1c1232d5fdd6e1b42f7",
    brack: "189726bfec99dd4546c6e92f1045075b9788580ba0a5745d62a2799fea754e2d",
    wonBoss: "d6d7f6470a9f537bfeca1c53bc5db639bd972c1c4b0bb38b58bae69e22792d8e",
    nellCliff:
      "0175eff0809130d6c084aded85597828ae908a72312b5a3b77ee746523d31edb",
    nellHall:
      "264fec1a1c4c28ecefc7e3e4e0dbdce95bddce2d8a7d8303a51315ba51bff89c",
    nellLongWay:
      "c7f50342f4a925faf6a37a4a428129decd6b58ada73add2321b945b2caadb1e0",
    gateOpen:
      "169673ee734301482a7e936256a45dfb3be989a03969b58b5643e90b25a4d26f",
    trainLeaves:
      "36c51336f7ac9691b4cc00f9106189f72a0d81a6bf9639af05c0c065dca6e1aa",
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

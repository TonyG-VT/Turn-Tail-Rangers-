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
  ["meet.mp3", "b7/"],
  ["bell.mp3", "b7/"],
  ["chooseBoss.mp3", "b7/"],
  ["lostBoss.mp3", "b7/"],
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
  "liftIn.mp3",
  "momBark.mp3",
  "crumbTeam.mp3",
  "homeGoal.mp3",
  "rampGoal.mp3",
  "bellPounce.mp3",
  "bellSpill.mp3",
  "bellSpring.mp3",
  "bellMirror.mp3",
  "nellHall.mp3",
  "liftWorking.mp3",
  "gloveWorking.mp3",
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
    liftIn: "5a6cce157e1f32a88f27b4b8c2d6725ff3057be5d4e4e5d25fd82714e0498608",
    meet: "01e9c970412589cbdbe93a9eb31900ece5f875b81d15e16fecf2be5db16bc7e3",
    momBark: "bc398d1aba763fbf31a36a3362705e7e1f171091439cc2d4a461966d8a3e256f",
    crumbTeam:
      "70966e9f94559cbf72b20a6fe428e6f595a7f61054a531071dc8ff8e2f7c6ebc",
    homeGoal:
      "7b6854d87ed2eb6518130a24bd7392e57e6e4ade1a4d31270e09dbedae0c26fb",
    rampGoal:
      "5d356e85f7b7cb823bd9e3138581d4967873210dd80c07c752d8f62acf2b24ef",
    bell: "3135647aa3c66f8a04af02822b507e18909fa077cacdb7729a26c4528dffd629",
    bellPounce:
      "1bec5a2f02be1ed0135b2c13298d9ca25c8909e020bc3f3071d9b00e3f57caa3",
    bellSpill:
      "3e418900b43bdae6d65713e301d59710d71f6506be434e20d0f3826921caf95b",
    chooseBoss:
      "0f74ca65753ac44a87e8cf0fa2ff6dd5dc072fc1b04abf40c7e034ad089b369b",
    bellSpring:
      "bad8cb509783b9193db6fd92e902fbdad260c93e025698d01dc7117dd983169c",
    bellMirror:
      "f5e9e808309f0584ce0970a96ee3656210180796136a468e7003fa39dd4b6c44",
    lostBoss:
      "51ae81c07d00c6824dc3a4df8492c0a7ee981d38175cfe3963aa09a75a8521c2",
    nellHall:
      "5546a1466f5a1209ab58856b900b0a3cc9a3d52cd77342e95f231e2835b4bd63",
    liftWorking:
      "82fff2b50b540f047992ca35d79bc7578e437d1c6bf6e4767956a4f8dd80a818",
    gloveWorking:
      "9ca34288b225141fea60a6c1ec444d6f07a1f0ee6475b18f0a258010ae2e206a",
    mirrorReady:
      "e88fd1da153ee6b6b41242b99d3775c6d42cb0039af24f30be4f5a3b791447e5",
    heavyA: "f29505a88c4fe4a572089f063de1ff3fe0317eacf4d0956b91772d83142da8d1",
    bellSparks:
      "2acc61bfebf3ef8504cbd4a4c9801d6452c3e05ceda4877fe419624b14259ea5",
    lever: "d818138b33a6b8d103a1c5b3a8fd2a055716d3ed8c50b000582327437d3879d6",
    liftPower:
      "a7aee520463d4350163c235bf8e72a554af65e8092bcf9389c2fff28ae0079d7",
    liftSparks:
      "9fc33b878530febaf71e6b7f480dcca0a76f419622fcc30222148cae2d0006d9",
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
    brack: "4b44b069497b64f7d84de73e5c4ddf8a996502fe5f8dbf955b3081d48ef64053",
    wonBoss: "a6d7de16e121fee6674282cbe51207962ee26e71b2999ab865f2600f48e6ca20",
    nellCliff:
      "d680410bd975ccad6bf1bdf1b1ff1cf59240c0c80d5400ddd4b765c9fec795d7",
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

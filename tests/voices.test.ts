import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { expect, it } from "vitest";
import lines from "../src/lines.json";
import way from "../src/longwayLines.json";
import { eastEffects } from "../src/music";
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
  ["path.mp3", "b9c/"],
  ["pin.mp3", "b9c/"],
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
  ...Object.keys(lines).filter((key) => key.startsWith("east")).map((key) => key + ".mp3"),
  ...Object.values(eastEffects).map((file) => file.slice("snd/".length)),
  "lostDrop.mp3",
  "shellOne.mp3",
  "shellSave.mp3",
  "gateEight.mp3",
  "gateSix.mp3",
  "liftIn.mp3",
  "lostBell.mp3",
  "momBark.mp3",
  "crumbTeam.mp3",
  "homeGoal.mp3",
  "rampGoal.mp3",
  "bellPounce.mp3",
  "bellSpill.mp3",
  "bellSpring.mp3",
  "bellMirror.mp3",
  "liftWorking.mp3",
  "gloveWorking.mp3",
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
  "reedMill.mp3",
  "reedFork.mp3",
  "reedJump.mp3",
  "reedLunge.mp3",
  "reedRun.mp3",
  "reedRoll.mp3",
  "reedAway.mp3",
  "reedCaught.mp3",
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
  "ex1070571090.mp3",
  "poolTilt.mp3",
  "poolTip.mp3",
  "poolFit.mp3",
  "poolMore.mp3",
  "poolShort.mp3",
  "poolOver.mp3",
  "poolSpurt.mp3",
  "poolMore2.mp3",
  "poolShort2.mp3",
  "poolOver2.mp3",
  "poolSpots.mp3",
  "poolPlace.mp3",
  "poolTogether.mp3",
  "poolHowMany.mp3",
  "poolKeep.mp3",
  "poolCount.mp3",
  "poolFixed.mp3",
  "poolInvite.mp3",
  "poolDive.mp3",
  "reedWheel.mp3",
  "meetNell.mp3",
  "nellBasket.mp3",
  "nellGate.mp3",
  "nellGlove.mp3",
  "gloveSparks.mp3",
  "answerHow.mp3",
  "gateExtra2.mp3",
  "helpSpots.mp3",
  "helpOne.mp3",
  "helpTogether.mp3",
  "helpHowMany.mp3",
  "pair8.mp3",
  "pair5.mp3",
  "pair9.mp3",
  "missFight.mp3",
  "turnOver.mp3",
  "chargeAgain.mp3",
  "chargeChance.mp3",
  "hintEmpty.mp3",
  "hintFill.mp3",
  "hintAdd.mp3",
  "pileTap.mp3",
  "tenWheel.mp3",
  "tenGlove.mp3",
  "helpFillWheel.mp3",
  "helpCountOn.mp3",
  "hintLeftWheel.mp3",
  "hintAddTenWheel.mp3",
  "hintOnce.mp3",
  "hintSlow.mp3",
  "hintPlanWheel.mp3",
  "helpGlove.mp3",
  "helpFillGlove.mp3",
  "helpCountOnGlove.mp3",
  "bell95.mp3",
  "bell83.mp3",
  "bell87.mp3",
  "hintLeftGlove.mp3",
  "hintAddTenGlove.mp3",
  "hintOnceAgain.mp3",
  "hintSlowAgain.mp3",
  "hintPlanGlove.mp3",
  "lostCharge2.mp3",
  "bellSpring95.mp3",
  "bellMirror95.mp3",
  "bellSpring83.mp3",
  "bellMirror83.mp3",
  "bellSpring87.mp3",
  "bellMirror87.mp3",
  "pileTapGlove.mp3",
  "hintFullWheel.mp3",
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

it("preserves the B1c narration and creature cards outside the replacement takes", () => {
  const cast = new Set(
    Object.values(dialogue)
      .flat()
      .map((key) => key + ".mp3"),
  );
  const other = readdirSync("public/snd").filter(
    (file) =>
      file.endsWith(".mp3") &&
      file !== "ranger.mp3" &&
      !cast.has(file) &&
      !added.has(file),
  );
  expect(originalFingerprint(other)).toBe(
    "e136685f2d47424b8b326253a7dea3eeb045c62f41941aca3e931163817dccad",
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
    path: "1a42611bc2d32a7a5ad34e095c1998f3687474ff06e42ab1dd3879541d5ee2c2",
    lostDrop: "a7eea7fe922aacde422769bcfb7a9844c501d72ee591003dd6121b4beb066314",
    shellOne: "e6ffdaf24e675e21e9494255a7f0d34f190dd7c5fc2356dcd32fb63345a70472",
    shellSave: "7ac66c724b9334c82eed6ad9a0400cd719157a48ff6ff57175a7fba538128de4",
    gateEight: "b0fd12bc9d7e0994bd6a8a26af377e9dd86c7dc4327fc825587beabf4591d960",
    gateSix: "30887663c804c0e2ab50c41d794f775184d94e99dffbde4e62322091ad52788f",
    ranger: "6dcab976cef814a9ab1dc006c46098729fbaf11b36e6c1d5219346b73dfb0829",
    liftIn: "5a6cce157e1f32a88f27b4b8c2d6725ff3057be5d4e4e5d25fd82714e0498608",
    meet: "01e9c970412589cbdbe93a9eb31900ece5f875b81d15e16fecf2be5db16bc7e3",
    momBark: "bc398d1aba763fbf31a36a3362705e7e1f171091439cc2d4a461966d8a3e256f",
    crumbTeam:
      "70966e9f94559cbf72b20a6fe428e6f595a7f61054a531071dc8ff8e2f7c6ebc",
    homeGoal:
      "7b6854d87ed2eb6518130a24bd7392e57e6e4ade1a4d31270e09dbedae0c26fb",
    rampGoal:
      "5d356e85f7b7cb823bd9e3138581d4967873210dd80c07c752d8f62acf2b24ef",
    bell: "9b65af5480cbd67d270f1daae96b803bdedce2032872a50e7025d86f6b3e8086",
    bellPounce: "03821ed3e4b60f05405ec7830713057c28f8b1ade4c3c259fd07c7e92fe4d92e",
    bellSpill:
      "3e418900b43bdae6d65713e301d59710d71f6506be434e20d0f3826921caf95b",
    chooseBoss:
      "0f74ca65753ac44a87e8cf0fa2ff6dd5dc072fc1b04abf40c7e034ad089b369b",
    bellSpring:
      "bad8cb509783b9193db6fd92e902fbdad260c93e025698d01dc7117dd983169c",
    bellMirror:
      "f5e9e808309f0584ce0970a96ee3656210180796136a468e7003fa39dd4b6c44",
    lostBell:
      "ae26bc7da8cc5da8ee05412a86e6855550fa8494a705fac52b55247d293fc27a",
    lostBoss:
      "51ae81c07d00c6824dc3a4df8492c0a7ee981d38175cfe3963aa09a75a8521c2",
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
    nell: "c1c014efb4e6ec7a9b9cd35a4aed73a4bb856f0f13066cb860008cda671aad21",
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
    answerHow: "96f2ed2daf003f8be327e758f8f01297abbe47e7da87c045ec8209bc98bd7014",
    gateExtra2: "942aaf3ead846021d1c72f9237f92aea412ce04737e90fe0acb3398b6aae07fd",
    helpSpots: "a4ee1d8b2e165f91afdc06540179eae86b07efdd1cd430ae4d2d3bb3e1d4946c",
    helpOne: "171eb18b12a73ce6a51ff1159f59821f1a19c81f39d06936af933a8876ca654a",
    helpTogether: "bdc66621c1758543460f931a096f19b23b4525686bf5c2ec91bdd46d82c86a1e",
    helpHowMany: "822e877c4cb1a212ad52be00015b5e147d50bebfc9cb4c34079df85f33bbdb2b",
    pair8: "2f75e99601fc105dec87af9224a46298be8be95ccd2427b396bb4159daba2648",
    pair5: "cd85b9d4ad69678c115a2a6f208b0346fd8480b8d5c70d62cd4c86954bf461c8",
    pair9: "5f1cda0b85b60905948513385c08abc75cf9d89bed78a0ebb97c5ed3e4c9ec88",
    missFight: "6524ecf01b0956bcb4f511aadff49dc57dfa908c8cdca2e15e9be5a1c5caaf60",
    turnOver: "3d9f95ff2dcfc9d1a0feab42c42bcbab1cc18cc348b07f8616af2261059be46a",
    chargeAgain: "8b54bbebb49d91aab4174778f2a8d2e3839d247d6172334da0f60848756d562c",
    chargeChance: "ea993525470cccfe5b2f3be317ea75dbde8631b4e9ed0f5abc49c3eea14703f9",
    hintEmpty: "12fd045313b0570a0aad3f8c078ee1d64b7757b0ef043076f6795df1061ee720",
    hintFill: "c4215e57eb13277ce2ac5143bbd91d3005a36919bb932d9ce834c7e8aab3de40",
    hintAdd: "69cff864857c166ff1be6fe69d94a0fe0c69a8d40d4709ed52c2e401e3e667a3",
    pileTap: "b884e31a31ae63d546b236da99f16f8cd6e1ccd0d897f93be971360fcc282bf3",
    tenWheel: "f9a1adf7e516898ce6668e351d5a646471fffddf81a24a8493be07c680cc4971",
    tenGlove: "ede65623301020f135914b36e9219ce09809d1a91780de4ba055a3a16d9e17a0",
    helpFillWheel: "9673f8ee172994d823bf02224471eba792014d49bfa45db4f517d2a2d1141cf2",
    helpCountOn: "d08bad7e1aa1da86e8b049b11647fa0a894b84814b6ab4b4fa4d21401df0ed62",
    hintLeftWheel: "19ef7a15d827c429ab49677052c5c16df75994b2febccdf1ecf3b43358b2b7a9",
    hintAddTenWheel: "deab2bfd9353759207e151b150797aed3684382f7ecb573392a443956752ea79",
    hintOnce: "26d8d07dd067ac8f5ea24e517568908c2dbb274851d822deaf0f896616256e6f",
    hintSlow: "4b08188b4a86b7bf800f0900562eb0c97b8e50c84b2beded42044e2379ad7fa2",
    hintPlanWheel: "b4f3139c35d5a354b3e5fb69edfa7f99ab28857e6d3ee35489ae2382590cbbf3",
    helpGlove: "2165f2dfe1e2bcdd3234af1fb4f1d64e2d1f711cb7cf18464a011aa4c122bf87",
    helpFillGlove: "2eafb8d6abc89dc47371b409b046316cf0d1a1b9c11faedeba70de430385af6f",
    helpCountOnGlove: "2a34da793a132b05927d91ac1c4516f6634afde6082505a6d96b79fe7f3388a6",
    bell95: "bd2a0c208f0ebf385a6050267564bfedc74078d73fae241261573a3a4bece407",
    bell83: "290c47a904285bf9fa9466f3d6da300bcad4806f87a31ed35969157b7e714cf9",
    bell87: "aa0bd6f34aaa84105da124fb081af843c0781f0958a93a463f6ecc79a1514bb1",
    hintLeftGlove: "3a961350cd09685f7cb1e56dfff948a3f39d5604d0e4492d9bbca8b97a506a98",
    hintAddTenGlove: "e294cda08be75326ff316de178d263d10eae426211a8ff59cf5734349f106d7f",
    hintOnceAgain: "eecbd3cc5b963bcc7c998e67b5bc72e37b269c729fadad12c2df97018c672f34",
    hintSlowAgain: "ce85b38544de86d3752dc7edbdba54e355fceb0a1a124a92347f699d8491568d",
    hintPlanGlove: "f8b02902fc77a33ec5bce6795d90e3b6157bad7f7b159e086163e4e5bb18f5f4",
    lostCharge2: "007e9eaef143529f134f8bfb178845713e01f9a42bfa7e1a533078fef62f240c",
    bellSpring95: "7e7f863727db8ab9bd0ae33c9bb0c806dbc51ea838ea714a87acd55ff3acc9e1",
    bellMirror95: "ec0619a6b9295d70fa340baddceaaef31cbfc40563f247791f057e76d5727a72",
    bellSpring83: "902c2962142f5ad3af44ccdcdb71a9f8cefa3c11c9c518a90e906511fad025a6",
    bellMirror83: "45683a74752b8a3eaef05904aafe8ac4ca2dad64caceeb6b080e3b6d2df02985",
    bellSpring87: "a1dbee2866e18741a7f7702a0e5af86c0072247652bffe1dc141c4a39f7dbc39",
    bellMirror87: "f4d67c141071f6b29a1afc861de017286b709655d440f2bb9022c0405ebcee4a",
    pileTapGlove: "222fb15c91005bb1fc818711e92faca4f9bd262749247b02fc462dc723ae5f50",
    hintFullWheel: "3885970bf168902d929bc1b3ecc1e568fbde423b57a3214882102386f59c4c73",
    gateExtra:
      "4129733a88c0fffca7b938749bbd3ead94352d1373a0bd4442ab682e7ad6652c",
    won: "11b6ccd3293cca5eab86d30d2393a1b635a57741bcee062d5fa9662a45c589b1",
    jacket: "6849df505ca97b7308632db679a9eda0f34f549ef931b56d5e35b0cb8b365911",
    aimBeetle:
      "fba6756703fee964a7ad3da5aca90ea5381ab71c675febfa7fc14ed724498af6",
    gateCheck: "2b455e31d4865ea0f10abe29010e7a1e5cedf8da61f4d6d951cc0a998e77cbfb",
    mirrorLock:
      "25d7c26f73923c3b77f58ae17ff54fbc74ea2055386aaa6fcdd205e09bf705db",
    gateRush:
      "1d7010a03d586cdece4bf5731108ebe74c54874adee8aeada4791ec86d1a8ea2",
    reedMill:
      "fdb875e0ab90fc0fd8587fa77008d22a2e6cccf5380e9a0ba2c7d84a919c36b1",
    reedFork:
      "eca270a2119d901d4143cc4655bbbe015600d33495a2eabb8d7f0ef823782154",
    reedJump:
      "9e8354fe9f4140e2024f3691fc3b37375e4ae411c02c088e4ee2188b50448cf6",
    reedLunge:
      "a983e9f3ccdedfce15fef9875ec836d4372c442cef09dfa008803aa190a386ca",
    pin: "d860828a91b644965795ccc7b7a77551595c93b7a634c73f7f87931a76a73946",
    reedAway: "2aa3e69f7655ebf1858d4b8f0753767f9d4fbc5c19dc74e69d7c339fcc63a941",
    reedCaught: "6a172c4f7f27d83a14a3558c65c3daccea807d7dde9fa032c885da60368452dc",
    reedRun: "d052fb4eec0073c3d1f7aaac46286b155441c8cd6720f068e281cb025045d885",
    reedRoll: "886733240b8b306a55661c95851d3454800756f2b57f43d60d20cb4ab0d91d46",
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
    reedPins: "f6272530d8adce38867136eed96c8545fa8aadd9fdaaa2047c8e25dc02cec651",
    pinWear: "e68ffdb9d69bd18b7ec4d045a6d4244145cd91f48511e4458c9b04b29e480d72",
    pinShell: "435366ec38ae76ede8d88b8a6e780ed1c35162d69d61c01d2acf6c31afa1c5c0",
    ex1070571090:
      "620ff292ed617ec8880ecce51221f7ae825bf341e65731e1fba9e11c0b7d528f",
    poolTilt:
      "b75096a63ce40fdb379a79cd8f5cca733438e3a5b4d82d3dff62f7683c6c0e63",
    poolTip: "5e43d6bcf37369a4d60286ebd080bac35a0001eacdc5239792771d485e18caf1",
    poolFit: "546f3f2dc5f791f897422928067b52190799fa6894967a9ff8bd4b0ad9606bf4",
    poolMore2:
      "27e5d5fe35605638908bd48c1e214a3a9ee784a62f20add7ab5c33899d1a4dbf",
    poolShort2:
      "83db610569f6eb22c54854d6298643713347f0fc2b48b4c1aea720820307e9f2",
    poolOver2:
      "8828fafd16187d0092c4b433ee453c904986e78c1f0d19e664a10e9d09cb913d",
    poolSpots:
      "d3520b709918eeb608950e118436ac76d5be017ef9c298da1012615392cc208e",
    poolPlace:
      "3a1f1266d459c6e770b30a19e71ae912d1cbf567a92c5dcef73a154a87b8f7c1",
    poolTogether:
      "9967434c50e3707f889caafaf81d294287dd354e42fae4fc21438cff2f505534",
    poolHowMany:
      "538669ae0aea45ebdfdc064107293a8bbfa8556ad488dd4850071907bf6a201d",
    poolKeep:
      "59d1f7d198b25988487690405d46cdcf267b94b6712874c1a0c45e6edeec9658",
    poolCount:
      "577ff917785211bb985860e1f797429a5c981d1e0682ef8db717da892eb2a6f8",
    poolFixed:
      "9551e298230bd3adcda974290dd24f0efd5876eb9437c8c7c110f61bd34b8c13",
    poolInvite:
      "7b64ad649507e5cdaa91177156da792289e0e06b0e6b9bd9add1633763eadf28",
    poolDive:
      "5d0a99450d1e1dff6e08d72481e75b473bd9dd2deb7121051193f3521cf6cad9",
    reedWheel:
      "e25d5ce1c82206f38cc5fc14b2005c286afd350541a66de5b1c5d9f8e33259cf",
    brack: "4b44b069497b64f7d84de73e5c4ddf8a996502fe5f8dbf955b3081d48ef64053",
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

it("keeps the growth and crossing prompts paired with their recorded takes", () => {
  const takes = {
    choicePebble:
      "d8dc0fe358047d92c4ee435284a8fd70eeef269507fd56f6421d6fbbda15be40",
    choiceSizzle:
      "b35e9fe711b043520ba7b89329e4912c85e6cd17c56261e5dfba36f691bbc87c",
    choiceWhisk:
      "345f9edd8c239cbd9abd4e07e6407a3f78e55aba5a66c92d09558526fe4945f4",
    onePebble:
      "f4a6eae831fddc65b96be99f86ccaa0aba3a8a35262b3c09594743ee43c58d5e",
    oneSizzle:
      "d5427bd742c1803225fdbd9b47c0f9147a5da1a0e5a641655e61bdffcbdf705f",
    oneWhisk:
      "edf6beb444481b84e8a0d011394a5f8edae466b376aa1bf63185a3da6726552b",
    job:
      "5d135571086b20d8934aeaf2f669c0a192a9c1d1389a0d9fbe5a0ae99630bba3",
    later:
      "93043e94eef37c94f4f66c5bccc5eff83ed1a442e9e428adafbf3606ebbc3676",
    ovens:
      "d171e1118d15c823d4cb95d3cf99832550294b0cfba6b7619ccc0e7f3a7ec256",
    lit:
      "2a189379db5e452bc83960ab5ba8f68f6d011c063464f8312e6188cc0a1502e4",
    beam:
      "704c914f4d57bd05ddb761fed4d22a03340a94e9266b68386d4f5d5b17081225",
    found:
      "fb660ac5a98994debeeed1277c4a18792c25fcf6a362c71365e4df435f4bb27f",
    fewPebble:
      "427ff5f33ce45769382c9bf310a41d91c32308415c01ac447e15b69185e92b83",
    fewSizzle:
      "f5f5c89c8b9754f14970ba55e9ca51fac7b73b1dd62967857d275e1a6d78f3ef",
    fewWhisk:
      "1f641b4c1b7d5664c1025c6e0ac183f226e8f05bdf43bebd383f718ad392d6e1",
    tap: "9ee08878c16d40d3296458a3568cfda83c039b98719d5be8dbc9c5753c6cb9e0",
  };
  for (const key of Object.keys(takes) as (keyof typeof takes)[]) {
    const digest = createHash("sha256")
      .update(way[key].text + "\n")
      .update(readFileSync("public/longway/" + key + ".mp3"))
      .digest("hex");
    expect(digest, key).toBe(takes[key]);
  }
});

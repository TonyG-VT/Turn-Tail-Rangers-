import { valley } from "../src/valley.ts";
import { calls, rescueHint } from "../src/fieldwork.ts";
import { names } from "../src/valley.ts";
import fs from "node:fs";
const lines = JSON.parse(fs.readFileSync("src/lines.json"));
const cues = new Set(Object.values(lines));
function add(id, l) {
  if (!cues.has(l)) {
    cues.add(l);
    lines[id] = l;
  }
}
for (const [i, z] of valley.entries()) {
  for (const [k, line] of [
    z.intro,
    z.hinge,
    z.mission,
    z.close,
    "Find three " + z.find + ".",
    "Meet " + z.enemy + ".",
  ].entries())
    add("range" + i + "line" + k, line);
}
function words(i) {
  if (i < 20)
    return "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split(
      " ",
    )[i];
  if (i >= 100) return "one hundred" + (i === 100 ? "" : " " + words(i - 100));
  return (
    "x x twenty thirty forty fifty sixty seventy eighty ninety".split(" ")[
      Math.floor(i / 10)
    ] + (i % 10 ? "-" + words(i % 10) : "")
  );
}
for (let k = 0; k <= 120; k++) add("listenTo" + k, words(k));
for (const [i, call] of calls.entries()) {
  add("petHelp" + i, call.trouble);
  add("petClue" + i, call.trouble + " " + rescueHint(call));
  add(
    "petReturn" + i,
    "Take your little friend to " + names[valley[call.at].who] + ".",
  );
  add(
    "petHome" + i,
    call.reunion + " Take two leaves to the outfitters to make a crown.",
  );
}
for (const [i, line] of [
  "Want to play a game before we take the next bag?",
  "Your friends sent you 15 extra coins.",
  "Pick a job. Follow the bags to make deliveries, or tap Try to practice here.",
  "Your friends saved a job for you. Give it a try.",
  "Pick a friend to walk with you. Finish ten jobs together to help your friend grow.",
  "Pick a place to visit.",
  "The valley is open! All your friends are back in Millbrook.",
  "You found 25 coins and a shield. The shield will protect you in this part of the valley.",
  "Meet everyone in the square.",
  ...valley.slice(1).map((z) => "Follow the trail to " + z.area + "."),
].entries())
  add("fieldCue" + i, line);
fs.writeFileSync("src/lines.json", JSON.stringify(lines, null, 2));

import { readFileSync, writeFileSync } from "node:fs";
import { stops, jobs } from "../src/expedition.ts";
import {
  question,
  coached,
  work,
  lessons,
  readiness,
  hints,
  explanation,
} from "../src/academy.ts";
import { routes } from "../src/rail.ts";
const lines = JSON.parse(readFileSync("src/lines.json"));
let narr = {};
function include(words) {
  if (Object.values(narr).includes(words)) return;
  let code = 0;
  for (const l of words) code = (Math.imul(code, 31) + l.charCodeAt(0)) >>> 0;
  narr["ex" + code] = words;
}
for (const s of stops) {
  include(s[3]);
  include(s[2]);
}
for (const s of jobs) {
  include(s[4]);
  include(s[7]);
}
for (const s of routes) include(s.tip);
for (const s of [...readiness, ...lessons.flat()]) {
  include(s.label);
  include(explanation(s));
}
for (const q of [
  ...lessons.flat(),
  ...readiness,
  // Generated cart questions can have a single loose crystal.
  question(2, "read", 11),
  question(4, "build", 46),
  question(4, "rods", 52, 0, "crystals", true),
  question(5, "digits", 76),
]) {
  include(q.label);
  include(explanation(q));
  if (q.b) include(explanation(q, true));
  const t = work(q, "tutor");
  include(coached(t));
  t.counts[0] = 10 - q.a;
  t.counts[1] = q.a + q.b - 10;
  include(coached(t));
}
for (const s of Object.values(hints)) include(s);
for (const s of [
  "Thanks! Let’s save some berries for the trip.",
  "Can you check how many crystals we packed?",
  "Everyone got their order! I’ve put your coins in your pack. Come back whenever you’d like another delivery.",
  "Clatter’s gone! His spare parts will give your cart two extra hearts in the next battle.",
  "The Foreman’s out of power! Pull the lever to stop the empty carts.",
  "Let’s get Crumb home first. Then I’ll meet you at the Lodge.",
  "We can’t get through here yet. Follow the gold star to find another way.",
  "You found a pouch with 15 Ranger Coins inside!",
  "You’ve already collected the coins in this chest.",
  "Copperclaw’s coming with you. He can pull the armor off a machine in one move.",
  "Whistle hid something up on the roof. Look for the ladder by the apple tree.",
  "Come to the Lodge when you’re ready for another battle.",
  "The gate’s open. Those little crabs can get home now.",
  "Take a look inside my workshop. I can help you get ready for the mines.",
  "I left a few parcels in the store. Can you take one to the workshop?",
  "The lift’s working again. Everybody made it home.",
  "Let’s see what’s around the next corner.",
  "Each full cart holds ten. You can open a cart to see what’s inside.",
  "Tap the empty spaces to fill the tray.",
  "Move the crystals into full carts of ten. Leave the rest on the platform.",
  "Take a look at the first group. How many more will make ten?",
  "Watch out! Tap Guard to turn the charge back on him.",
  "The track’s clear. Let’s go!",
  "Try following the muddy footprints.",
  "Let's see what happens when you put ten together.",
  "You can use the mirror to send a charge back at him. Tap Guard when he charges.",
  "When you're ready, take the path to Eastbank. Otto needs a hand with the carts.",
  "The gate caught us. Let’s try that turn again.",
  "We’re out of hearts. Let’s try a different move this time.",
  "Let's pack a few things for the trip to the mill.",
  "We can reach the mill now. Let’s take a snack for the trip.",
  "Let’s get some supplies before we take on Brack.",
  "The lever needs a little more power. Can you help me fill the tray?",
  "One more delivery, then we can head back.",
  "Grab the gear with your magnet. Now the switch can turn.",
  "I think we can get through that door now. Let’s go see what’s inside!",
])
  include(s);
writeFileSync("src/lines.json", JSON.stringify({ ...lines, ...narr }, null, 2));
console.log(Object.keys(narr).length);

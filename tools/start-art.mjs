// Use the original painted sheets at conversation scale. Keep the small
// walking sprites and the thorns used later in the game untouched.
import { mkdirSync } from "node:fs";
import sharp from "sharp";

mkdirSync("public/start", { recursive: true });
const cell = (sheet, left, top, width, height) =>
  sharp(`art/${sheet}.png`).extract({ left, top, width, height });
const save = (picture, id) =>
  picture.webp({ quality: 95, alphaQuality: 100 }).toFile(`public/${id}.webp`);

for (const [name, ...bounds] of [
  ["wave", "cast", 425, 716, 421, 538],
  ["nell", "cast", 0, 716, 425, 538],
  ["glove", "gear", 0, 314, 314, 313],
  ["shield", "gear", 314, 314, 313, 313],
  ["treasure", "gear", 627, 941, 314, 313],
])
  await save(cell(...bounds), "start/" + name);

// The back of the curtain is in the shade of the tree. Alternate the
// trailing ends, leaving a narrow gap over the lowest stepping stone.
const spray = await cell("ground", 593, 917, 661, 309).png().toBuffer();
const layers = [];
for (const [x, y, span, turn, hue, light, flip] of [
  [80, 82, 161, 85, 69, 0.48, true],
  [117, 100, 176, 94, 66, 0.53, false],
  [56, 89, 141, -97, 71, 0.66, false],
  [97, 77, 155, 170, 49, 0.72, false],
  [77, 107, 166, 102, 49, 0.86, false],
  [130, 110, 168, 84, 35, 0.89, true],
  [45, 120, 170, -81, 32, 0.85, false],
  [87, 42, 148, 7, 47, 0.94, true],
  [60, 112, 149, 81, 11, 1, true],
  [120, 118, 158, -79, 7, 0.99, false],
  [90, 56, 143, -170, 6, 1, false],
]) {
  const { data, info } = await sharp(spray)
    .resize(span * 3)
    .flop(flip)
    .modulate({ hue, brightness: light })
    .rotate(turn, { background: "#0000" })
    .png()
    .toBuffer({ resolveWithObject: true });
  layers.push({
    input: data,
    left: Math.round(x * 3 - info.width / 2),
    top: Math.round(y * 3 - info.height / 2),
  });
}
await save(
  sharp({
    create: { width: 534, height: 642, channels: 4, background: "#0000" },
  }).composite(layers),
  "vineCurtain",
);

// Match the stepping stones behind the bakery without scaling a copy of
// the entire village up to conversation size at runtime.
await save(cell("village", 0, 240, 300, 260), "start/path");

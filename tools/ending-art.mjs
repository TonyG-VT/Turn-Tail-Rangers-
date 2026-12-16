// Run from the game root. Preserve the train's source coordinates for the
// windows and wheel hubs. Only the independently hinged pieces need cutting.
import sharp from "sharp";
import { mkdirSync } from "node:fs";

mkdirSync("public/ending", { recursive: true });
const save = (name, picture) =>
  picture
    .webp({ quality: 93, alphaQuality: 100 })
    .toFile("public/ending/" + name + ".webp");

for (const name of ["cliff", "tracks", "train"])
  await save(name, sharp("art/ending/" + name + ".png"));

for (const [name, left, top, width, height] of [
  ["gate", 65, 26, 514, 548],
  ["post", 641, 16, 175, 564],
  ["fence", 852, 107, 643, 468],
  ["deck", 14, 624, 1508, 199],
  ["latch", 266, 847, 1005, 167],
]) {
  const sheet = sharp("art/ending/hinges.png");
  await save(name, sheet.extract({ left, top, width, height }));
}

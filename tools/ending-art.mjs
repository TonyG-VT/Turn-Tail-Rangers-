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

// Keep the three parts separate. The brass pin stays fixed as the beam turns.
for (const [name, left, top, width, height] of [
  ["boards", 24, 100, 1488, 110],
  ["landing", 96, 262, 838, 755],
  ["bearing", 993, 472, 459, 422],
]) {
  await save(
    name,
    sharp("art/ending/hall.png").extract({ left, top, width, height }),
  );
}

// Fit the original painted dog door to Crumb. Cut along the plank seams
// so the arch can grow independently of the leaf and its iron straps.
const gate = sharp("art/ending/hinges.png").extract({
  left: 65,
  top: 26,
  width: 514,
  height: 548,
});
const source = await gate.png().toBuffer();
const pieces = [];
for (const [x, y, w, h, left, top, width, height] of [
  [0, 0, 514, 438, 0, 0, 514, 336],
  [0, 438, 239, 110, 0, 336, 239, 212],
  [344, 438, 108, 110, 239, 336, 213, 212],
  [452, 438, 62, 110, 452, 336, 62, 212],
]) {
  const input = await sharp(source)
    .extract({ left: x, top: y, width: w, height: h })
    .resize(width, height, { fit: "fill" })
    .png()
    .toBuffer();
  pieces.push({ input, left, top });
}
await save(
  "passage",
  sharp({
    create: { width: 514, height: 548, channels: 4, background: "#0000" },
  }).composite(pieces),
);

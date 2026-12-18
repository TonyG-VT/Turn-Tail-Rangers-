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

// Keep the leaf in its native coordinates. Make room for Crumb by moving
// the two iron straps up, then sweep the painted trim around a wider arch.
// Nothing cuts across the grain on the left or shifts a plank sideways.
const width = 514,
  height = 548;
const leaf = await sharp("art/ending/hinges.png")
  .extract({ left: 65, top: 26, width, height })
  .ensureAlpha()
  .raw()
  .toBuffer();
const passage = Buffer.from(leaf);
const ramp = (n, span) => Math.min(1, Math.max(0, n / span));
function sample(x, y, u, v, amount = 1) {
  const target = (y * width + x) * 4;
  const i = (Math.floor(v) * width + Math.floor(u)) * 4;
  const a = u % 1,
    b = v % 1;
  for (let k = 0; k < 4; k++) {
    const row = (p) => leaf[p] * (1 - a) + leaf[p + 4] * a;
    const value = row(i + k) * (1 - b) + row(i + k + width * 4) * b;
    passage[target + k] = Math.round(
      passage[target + k] * (1 - amount) + value * amount,
    );
  }
}

// Feather only into clear timber beside the straps. At their old location
// use the matching boards between the hinges, with the same vertical joints.
for (let x = 226; x < 513; x++) {
  const w = ramp(x - 226, 14);
  // The iron plates on the jamb leave narrower gaps than the straps.
  const jamb = x >= 452;
  const top = jamb ? 111 : 126;
  const gap = jamb ? 230 : 218;
  for (let y = top; y < 476; y++) {
    if (y < 358) {
      const lower = ramp(y - gap, jamb ? 11 : 32);
      if (lower < 1) sample(x, y, x, y + 21, w * ramp(y - top, jamb ? 8 : 16));
      if (lower > 0) sample(x, y, x, y + 78, w * lower);
    } else {
      const grain = 258 + (y - 358) * 0.49;
      sample(x, y, x, grain, w * ramp(476 - y, 40));
      if (y < 365) sample(x, y, x, y + 78, w * ramp(365 - y, 7));
    }
  }
}

// Reuse the original bevel at its painted thickness. Its crown is centred
// on (399,496) with a radius of 50. The new crown is at (347,442), r=107.
for (let y = 330; y < height; y++) {
  for (let x = 234; x <= 460; x++) {
    const dx = x - 347,
      dy = Math.min(0, y - 442);
    const r = Math.hypot(dx, dy);
    if (r > 112) continue;
    if (r < 80) {
      passage[(y * width + x) * 4 + 3] = 0;
      continue;
    }
    const ratio = (r - 57) / r;
    const v = y <= 442 ? 496 + dy * ratio : 496 + (y - 442) * 0.48;
    sample(x, y, 399 + dx * ratio, v, ramp(112 - r, 5));
  }
}
await save("passage", sharp(passage, { raw: { width, height, channels: 4 } }));

// Repack the painted sheets as individual cels. Keep the original alpha
// edge, discarding detached sketch marks so the foot anchors stay accurate.
import sharp from "sharp";
import { mkdirSync } from "node:fs";

const output = "public/opening/";
mkdirSync(output, { recursive: true });
const sheets = [
  ["brack", 704, 585, "gallop", "rear", "strike", "drive"],
  ["crumb", 623, 625, "bark", "skid", "fall", "paw"],
  ["acting", 694, 572, "bow", "bounce", "reach", "hesitate"],
  ["recover", 709, 470, "land", "alert", "gather", "look"],
  ["lift", 768, 442, "chin", "elbows", "tuckIn", "pushUp"],
  ["woof", 621, 600, "smile", "inhale", "woof", "settle"],
  ["stride", 702, 510, "contact", "tuck", "spring", "brake"],
  ["mother", 617, 617, "watch", "rise", "call", "lean"],
  ["canter", 754, 486, "plant", "pass", "coil", "extend"],
  ["slip", 743, 434, "slide", "scrabble", "drop", "catch"],
  ["riseLow", 769, 438, "awake", "chinUp", "kneel", "sit"],
  ["elbowRise", 760, 452, "peek", "prop", "press", "fold"],
  ["brace", 765, 460, "liftChin", "raise", "straighten", "brace"],
  ["implore", 625, 603, "appeal", "listen", "offer", "cheek"],
  ["alarm", 624, 612, "alarm", "step", "follow", "stoop"],
];

function silhouette(pixels, width) {
  const n = pixels.length / 4;
  const labels = new Uint32Array(n);
  const queue = new Uint32Array(n);
  let biggest = 0,
    keep = 0;
  for (let i = 0; i < n; i++) {
    if (labels[i] || pixels[i * 4 + 3] < 18) continue;
    labels[i] = i + 1;
    queue[0] = i;
    let end = 1;
    for (let j = 0; j < end; j++) {
      const p = queue[j];
      for (const q of [p - 1, p + 1, p - width, p + width]) {
        if (
          Math.abs((p % width) - (q % width)) <= 1 &&
          labels[q] === 0 &&
          pixels[q * 4 + 3] >= 18
        ) {
          labels[q] = i + 1;
          queue[end++] = q;
        }
      }
    }
    if (end > biggest) {
      biggest = end;
      keep = i + 1;
    }
  }
  if (biggest < 50000) throw Error("Missing painted cel");
  for (let i = 0; i < n; i++) if (labels[i] !== keep) pixels[i * 4 + 3] = 0;
}

for (const [sheet, x, y, ...names] of sheets) {
  if (process.argv.length > 2 && !process.argv.slice(2).includes(sheet))
    continue;
  const file = "art/opening/" + sheet + ".png";
  const { width: w, height: h } = await sharp(file).metadata();
  for (const [i, name] of names.entries()) {
    const left = i % 2 ? x : 0,
      top = i > 1 ? y : 0;
    const width = left ? w - x : x,
      height = top ? h - y : y;
    const data = await sharp(file)
      .extract({ left, top, width, height })
      .raw()
      .toBuffer();
    silhouette(data, width);
    const result = await sharp(data, { raw: { width, height, channels: 4 } })
      .trim({ threshold: 1, background: "#00000000" })
      .webp({ quality: 96, alphaQuality: 100, effort: 5 })
      .toFile(output + name + ".webp");
    console.log(name, result.width, result.height);
  }
}
if (process.argv.length === 2)
  await sharp("art/opening/ledge.png")
    .webp({ quality: 96, effort: 5 })
    .toFile(output + "ledge.webp");

if (process.argv.length === 2 || process.argv.includes("highCall")) {
  const { data, info } = await sharp("art/opening/highCall.png")
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  silhouette(data, info.width);
  await sharp(data, { raw: info })
    .trim({ threshold: 1, background: "#00000000" })
    .resize({ width: 640 })
    .webp({ quality: 96, alphaQuality: 100, effort: 5 })
    .toFile(output + "highCall.webp");
}

// B2c keeps the pieces in two transparent atlases. The coordinates in
// openingDogs are in source pixels, including the spacing between parts.
for (const name of ["familyRig", "pupRig"]) {
  if (process.argv.length > 2 && !process.argv.includes(name)) continue;
  await sharp("art/opening/" + name + ".png")
    .webp({ quality: 96, alphaQuality: 100, effort: 5 })
    .toFile(output + name + ".webp");
}

if (process.argv.length === 2 || process.argv.includes("valley")) {
  // Register the extension to the two bridge abutments. Keep the original
  // full resolution plaza and river; only feather the outside margins.
  const inset = 580;
  const { data, info } = await sharp("public/bridge.webp")
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  for (let y = 0; y < info.height; y++)
    for (let x = 0; x < info.width; x++) {
      const d = Math.min(y, info.height - y - 1, info.width - x - 1);
      data[(y * info.width + x) * 4 + 3] = Math.round(
        255 * Math.min(1, d / 32),
      );
    }
  await sharp("art/opening/valley.png")
    .resize(2048)
    .composite([{ input: data, raw: info, left: 0, top: inset }])
    .webp({ quality: 94, effort: 5 })
    .toFile(output + "valley.webp");
}

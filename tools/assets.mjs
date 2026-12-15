import sharp from "sharp";
import fs from "node:fs";
for (const name of ["mill", "village", "bridge", "lodge", "creek"])
  await sharp("art/" + name + ".png")
    .webp({ quality: 76 })
    .toFile("public/" + name + ".webp");
const names = {
  discovery: "bun runbun backbun pip pipready pipwin bison bisoncharge bisonup",
  alt0: Array.from({ length: 16 }, (_, i) => "a" + i).join(" "),
  alt1: Array.from({ length: 16 }, (_, i) => "b" + i).join(" "),
  team: "turtle runturtle backturtle bat runbat backbat ram ramcharge ramup",
  rescue: "runpup backpup parent bell basketlift wheel lever beam badge",
  ground: "base ramp arch thorns",
  cast: "fox runfox backfox bug charge wings nell wave pup",
  gear: "bag compass book map glove shield berry fire spring mirror jacket crystal basket chest treasure medal",
  ranger: Array.from({ length: 16 }, (_, i) => "h" + i).join(" "),
};
for (const [sheet, list] of Object.entries(names)) {
  let path = "art/" + sheet + ".png";
  const { width: w, height: h } = await sharp(path).metadata();
  const cells = list.split(" "),
    n = Math.sqrt(cells.length);
  for (let i = 0; i < cells.length; i++) {
    const row = Math.floor(i / n),
      col = i % n;
    let left = Math.round((col * w) / n),
      top = Math.round((row * h) / n),
      right = Math.round(((col + 1) * w) / n),
      bottom = Math.round(((row + 1) * h) / n);
    if (sheet.startsWith("alt")) {
      const y = [
        0,
        Math.round(h * 0.25),
        Math.round(h * 0.5),
        Math.round(h * 0.75),
        h,
      ];
      top = y[row];
      bottom = y[row + 1];
    }
    if (sheet === "team") {
      const y = [0, Math.round(h * 0.299), Math.round(h * 0.567), h];
      top = y[row];
      bottom = y[row + 1];
      if (row === 2) {
        const x = [0, Math.round(0.32 * w), Math.round(0.679 * w), w];
        left = x[col];
        right = x[col + 1];
      }
    }
    if (sheet === "discovery") {
      const y = [0, 380, 818, h];
      top = y[row];
      bottom = y[row + 1];
    }
    if (sheet === "rescue") {
      const x = [0, Math.round(w * 0.325), Math.round(w * 0.659), w];
      left = x[col];
      right = x[col + 1];
    }
    if (sheet === "ground" && row) {
      if (col) left = 593;
      else right = 588;
    }
    if (sheet === "cast") {
      const y = [0, 363, 716, h],
        x = [
          [0, 390, 876, w],
          [0, 391, 848, w],
          [0, 425, 846, w],
        ][row];
      top = y[row];
      bottom = y[row + 1];
      left = x[col];
      right = x[col + 1];
      if (i === 5) {
        bottom = 745;
        left = 842;
      }
      if (i === 8) top = 765;
    }
    const crop = sharp(path).extract({
      left,
      top,
      width: right - left,
      height: bottom - top,
    });
    const { data, info } = await crop
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    // Pack the main connected silhouette. Ignore minute bits of adjacent frames along uneven sheet gutters.
    const { width: W, height: H } = info;
    if (sheet === "discovery") {
      const edge = [0];
      for (let q = 0; q < edge.length; q++) {
        const j = edge[q],
          i = j * 4;
        if (!data[i + 3] || Math.min(data[i], data[i + 1], data[i + 2]) < 227)
          continue;
        data[i + 3] = 0;
        edge.push(j - W, j + W, j + 1, j - 1);
      }
    }
    let counts = new Int32Array(W * H),
      best = 0,
      longest = 0,
      l = W,
      r = 0,
      t = H,
      b = 0;
    for (let j = 0; j < W * H; j++) {
      if (counts[j] || data[4 * j + 3] < 100) continue;
      let queue = [j],
        label = j + 1;
      counts[j] = label;
      for (let a = 0; a < queue.length; a++) {
        const p = queue[a];
        for (const k of [p - W, p + W, p - 1, p + 1])
          if (
            k >= 0 &&
            k < counts.length &&
            !counts[k] &&
            data[k * 4 + 3] > 96
          ) {
            queue.push(k);
            counts[k] = label;
          }
      }
      if (queue.length > longest) {
        longest = queue.length;
        best = label;
      }
    }
    for (let j = 0; j < W * H; j++)
      if (counts[j] === best) {
        const x = j % W,
          y = Math.floor(j / W);
        l = Math.min(l, x);
        r = Math.max(r, x);
        t = Math.min(t, y);
        b = Math.max(b, y);
      }
    const X = Math.max(0, l - 1),
      Y = Math.max(0, t - 1);
    const crop2 = {
      left: X,
      top: Y,
      width: Math.min(r + 2, W) - X,
      height: Math.min(H, b + 2) - Y,
    };
    const scale =
      sheet === "gear"
        ? 178
        : sheet === "ranger" || sheet.startsWith("alt")
          ? 190
          : 278;
    await sharp(data, { raw: { width: W, height: H, channels: 4 } })
      .extract(crop2)
      .resize(scale, scale, { fit: "inside" })
      .webp({ quality: 76, alphaQuality: 98 })
      .toFile("public/" + cells[i] + ".webp");
    console.log(cells[i], l, t, r, b);
  }
}
await sharp("art/cover.png").webp({ quality: 83 }).toFile("public/cover.webp");
await sharp("art/atlas.png")
  .resize(1190)
  .webp({ quality: 76 })
  .toFile("public/atlas.webp");

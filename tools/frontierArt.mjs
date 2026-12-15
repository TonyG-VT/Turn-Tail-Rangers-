import sharp from "sharp";
for (let i = 0; i < 8; i++) {
  const p = sharp("art/frontier" + i + ".png");
  const { width, height } = await p.metadata();
  const cols = i < 5 ? 2 : i === 7 ? 5 : 4,
    rows = i < 5 ? 2 : i === 7 ? 4 : 3;
  for (let n = 0; n < rows * cols; n++) {
    const pad = i < 5 ? 6 : 0;
    const x = Math.round(((n % cols) * width) / cols),
      y = Math.round((Math.floor(n / cols) * height) / rows);
    const part = p
      .clone()
      .extract({
        left: x + pad,
        top: y + pad,
        width: Math.floor(width / cols) - 2 * pad,
        height: Math.floor(height / rows) - 2 * pad,
      });
    const out =
      "public/" +
      (i < 5
        ? "land" + (4 * i + n)
        : i === 7
          ? "token" + n
          : "f" + (n + (i - 5) * 12)) +
      ".webp";
    if (i >= 5) {
      // Locate the connected foreground nearest each cell center. Keep isolated floating details in the core.
      const { data, info } = await part
        .ensureAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true });
      const w = info.width,
        h = info.height,
        seen = new Uint8Array(w * h);
      const idx = Array.from({ length: seen.length }, (_, i) => i);
      for (const m of idx) {
        if (data[m * 4 + 3] < 16 || seen[m]) continue;
        let a = [m],
          touch = false;
        seen[m] = 1;
        for (let p = 0; p < a.length; p++) {
          const k = a[p],
            x = k % w,
            y = Math.floor(k / w);
          if (x < 2 || x > w - 3 || y < 2 || y > h - 3) touch = true;
          for (let j of [k - w, k + w, x ? k - 1 : -1, x < w - 1 ? k + 1 : -1])
            if (!seen[j] && data[j * 4 + 3] > 15) {
              seen[j] = 1;
              a.push(j);
            }
        }
        if ((touch && a.length < w * h * 0.08) || a.length < 20)
          for (const k of a) data[k * 4 + 3] = 0;
      }
      await sharp(data, { raw: { width: w, height: h, channels: 4 } })
        .trim({ threshold: 15 })
        .webp({ quality: 93 })
        .toFile(out);
    } else await part.webp({ quality: 91 }).toFile(out);
  }
}

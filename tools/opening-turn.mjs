// Bake the turn once. Track the contours in the three painted head angles
// from familyRig. Each row is the same point on the side, 3/4 and front cels.
// Coordinates in the painting, including the margins around each drawing.
import sharp from "sharp";
const marks = [
  // crown, blaze, brow tips
  [197, 844, 601, 837, 1034, 837],
  [231, 886, 638, 880, 1043, 869],
  [265, 940, 654, 935, 1042, 944],
  [220, 946, 583, 949, 990, 940],
  [307, 923, 693, 911, 1099, 943],
  // left and right eye rims, irises and catchlights
  [221, 1011, 562, 1017, 956, 1001],
  [247, 973, 589, 982, 981, 966],
  [280, 997, 623, 1004, 1013, 995],
  [252, 1036, 596, 1044, 985, 1028],
  [259, 997, 594, 1012, 988, 996],
  [262, 985, 597, 998, 995, 986],
  [311, 968, 676, 973, 1077, 997],
  [320, 947, 693, 949, 1095, 967],
  [343, 979, 727, 982, 1132, 1005],
  [331, 991, 704, 1002, 1102, 1027],
  [329, 966, 694, 975, 1096, 996],
  [326, 959, 692, 965, 1091, 986],
  // nose, muzzle and chin
  [348, 1013, 686, 1027, 1052, 1036],
  [357, 1030, 696, 1046, 1052, 1055],
  [359, 1047, 699, 1060, 1053, 1072],
  [326, 1069, 669, 1082, 1025, 1086],
  [370, 1051, 723, 1066, 1082, 1086],
  [315, 1108, 687, 1118, 1052, 1133],
  [258, 1131, 620, 1136, 996, 1134],
  [391, 1034, 763, 1051, 1149, 1062],
  // ear hinges, silhouette, tips and ruff
  [157, 927, 506, 917, 919, 922],
  [148, 973, 520, 983, 934, 978],
  [197, 1053, 553, 1042, 941, 1049],
  [150, 1166, 495, 1151, 891, 1135],
  [11, 1051, 417, 1035, 832, 1031],
  [54, 944, 452, 946, 875, 946],
  [329, 911, 729, 894, 1144, 907],
  [369, 958, 758, 965, 1147, 989],
  [398, 991, 809, 992, 1240, 1002],
  [376, 1070, 760, 1089, 1177, 1130],
  [390, 1049, 798, 1068, 1233, 1088],
  [128, 862, 541, 857, 967, 854],
  [75, 911, 486, 891, 905, 904],
  [266, 859, 680, 854, 1116, 856],
  [320, 882, 728, 876, 1174, 891],
  [76, 1131, 445, 1110, 845, 1092],
  [189, 1123, 539, 1126, 940, 1108],
  [99, 1153, 466, 1137, 863, 1113],
  [303, 1113, 665, 1131, 1086, 1144],
  [327, 1017, 662, 1032, 1027, 1037],
  [370, 1014, 709, 1025, 1076, 1038],
];
const { data, info } = await sharp("art/opening/familyRig.png")
  .ensureAlpha()
  .raw()
  .toBuffer({ resolveWithObject: true });
const w = 448,
  h = 368,
  columns = 5;
const sheet = Buffer.alloc(w * h * columns * 5 * 4);
const anchor = [
  [210, 1105],
  [604, 1110],
  [1040, 1120],
];
// Local displacement of each pigment sample follows its closest features.
// Work at native resolution, in premultiplied alpha for the tips of the fur.
for (let k = 0; k <= 24; k++) {
  const a = k < 12 ? 0 : 1,
    b = a + 1,
    t = k / 12 - a;
  const pins = marks.map((r) => {
    const dx = r[b * 2] - r[a * 2],
      dy = r[b * 2 + 1] - r[a * 2 + 1];
    return [r[a * 2] + dx * t, r[a * 2 + 1] + dy * t, dx, dy];
  });
  const cx = anchor[a][0] * (1 - t) + anchor[b][0] * t,
    cy = anchor[a][1] * (1 - t) + anchor[b][1] * t;
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const x = i + cx - 224,
        y = j + cy - 287;
      let dx = 0,
        dy = 0,
        sum = 0,
        mx = 0,
        my = 0,
        xx = 0,
        yy = 0,
        xy = 0,
        ux = 0,
        uy = 0,
        vx = 0,
        vy = 0;
      for (const [px, py, u, v] of pins) {
        // Fit a local tangent plane so the eye rims and blaze travel
        // as units even between pins.
        const X = px - x,
          Y = py - y,
          f = 1 / (80 + X * X + Y * Y) ** 2;
        mx += X * f;
        my += Y * f;
        xx += X * X * f;
        xy += X * Y * f;
        yy += Y * Y * f;
        ux += u * X * f;
        uy += u * Y * f;
        vx += v * X * f;
        vy += v * Y * f;
        sum += f;
        dx += u * f;
        dy += v * f;
      }
      const det = xx * yy - xy * xy,
        left = (yy * mx - xy * my) / det,
        right = (xx * my - xy * mx) / det;
      const norm = sum - left * mx - right * my;
      dx = (dx - ux * left - uy * right) / norm;
      dy = (dy - vx * left - vy * right) / norm;
      const out =
        ((Math.floor(k / columns) * h + j) * columns * w +
          (k % columns) * w +
          i) *
        4;
      let r = 0,
        g = 0,
        bl = 0,
        alpha = 0;
      for (let q = a; q <= b; q++) {
        const u = x + dx * (q - a - t),
          v = y + dy * (q - a - t);
        if (
          u < [0, 407, 822][q] ||
          u >= [405, 820, 1253][q] ||
          v < 815 ||
          v > 1188
        )
          continue;
        const x0 = Math.floor(u),
          y0 = Math.floor(v),
          v0 = v - y0,
          u0 = u - x0;
        for (let p = 0; p < 4; p++) {
          const off = ((y0 + (p >> 1)) * info.width + x0 + (p & 1)) * 4;
          // Keep a single ink edge around the eyes, nose, and silhouette.
          const pigment =
            x > cx - 90 && y > cy - 200 && y < cy - 15
              ? +(t >= 0.5)
              : t < 0.5
                ? 0.5 * t
                : 0.5 + 0.5 * t;
          const f =
            (p & 1 ? u0 : 1 - u0) *
            (p >> 1 ? v0 : 1 - v0) *
            (q === a ? 1 - pigment : pigment) *
            data[off + 3];
          alpha += f;
          r += f * data[off];
          g += f * data[off + 1];
          bl += f * data[off + 2];
        }
      }
      if (alpha > 0) {
        sheet[out] = Math.round(r / alpha);
        sheet[out + 1] = Math.round(g / alpha);
        sheet[out + 2] = Math.round(bl / alpha);
        sheet[out + 3] = Math.max(
          0,
          Math.min(255, Math.round((alpha - 127) * 3 + 127)),
        );
      }
    }
}
await sharp(sheet, { raw: { width: w * 5, height: h * 5, channels: 4 } })
  .webp({ quality: 96, alphaQuality: 100, effort: 5 })
  .toFile("public/opening/turn.webp");

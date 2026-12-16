// Bake the turn once. Track the contours in the three painted head angles
// from familyRig. Each row is the same point on the side, 3/4 and front cels.
// Coordinates in the painting, including the margins around each drawing.
import sharp from "sharp";
const marks = [
  // crown, blaze, brow tips
  [197, 844, 601, 837, 1034, 837],
  [231, 886, 638, 880, 1043, 869],
  [265, 940, 654, 935, 1042, 944],
  [221, 948, 584, 949, 990, 938],
  [305, 918, 677, 925, 1098, 938],
  [201, 969, 554, 973, 960, 952],
  [233, 926, 587, 929, 999, 922],
  [244, 940, 600, 941, 1009, 930],
  [291, 905, 655, 909, 1078, 921],
  [297, 926, 662, 933, 1080, 938],
  [323, 928, 699, 931, 1122, 951],
  // Near eye rim, iris and catchlight
  [219, 1010, 558, 1020, 952, 1004],
  [229, 985, 569, 989, 963, 976],
  [252, 970, 586, 979, 988, 966],
  [274, 980, 614, 990, 1010, 979],
  [281, 1007, 626, 1013, 1015, 998],
  [270, 1027, 616, 1034, 1006, 1019],
  [249, 1037, 592, 1044, 983, 1028],
  [223, 1026, 565, 1038, 957, 1020],
  [262, 997, 594, 1012, 988, 996],
  [261, 985, 596, 997, 995, 985],
  [238, 992, 571, 1004, 968, 991],
  [262, 1019, 593, 1034, 988, 1020],
  // Far eye, which uncovers its outer corner during the turn
  [312, 964, 676, 971, 1076, 997],
  [319, 945, 694, 949, 1094, 967],
  [334, 953, 714, 957, 1120, 977],
  [343, 978, 726, 985, 1134, 1008],
  [341, 989, 722, 998, 1128, 1021],
  [331, 991, 706, 1002, 1108, 1027],
  [320, 986, 686, 998, 1085, 1018],
  [329, 966, 694, 975, 1096, 996],
  [328, 959, 689, 968, 1093, 984],
  [317, 962, 677, 973, 1076, 993],
  [335, 986, 696, 999, 1098, 1019],
  [337, 960, 711, 968, 1117, 987],
  [341, 979, 713, 991, 1115, 1010],
  // Nose outline, highlights, nostrils, mouth and chin
  [328, 1014, 662, 1029, 1027, 1036],
  [336, 1003, 671, 1016, 1035, 1025],
  [355, 997, 693, 1010, 1051, 1019],
  [367, 1000, 706, 1015, 1071, 1025],
  [370, 1012, 709, 1025, 1077, 1035],
  [357, 1030, 696, 1045, 1052, 1055],
  [335, 1024, 669, 1039, 1032, 1046],
  [347, 1006, 682, 1020, 1048, 1027],
  [346, 1020, 680, 1035, 1041, 1041],
  [366, 1012, 704, 1026, 1065, 1041],
  [359, 1047, 699, 1060, 1053, 1072],
  [326, 1069, 669, 1082, 1025, 1086],
  [370, 1051, 723, 1066, 1082, 1086],
  [315, 1108, 687, 1118, 1052, 1133],
  [258, 1131, 620, 1136, 996, 1134],
  // The cheek runs in front of the far ear. Track the two edges
  // separately all the way from the narrow profile to the round muzzle.
  [346, 990, 727, 1005, 1127, 1024],
  [357, 993, 734, 1007, 1132, 1030],
  [364, 994, 740, 1009, 1136, 1033],
  [372, 999, 751, 1015, 1141, 1040],
  [370, 998, 721, 1015, 1095, 1024],
  [373, 1004, 725, 1021, 1099, 1030],
  [375, 1012, 730, 1027, 1102, 1036],
  [374, 1021, 729, 1035, 1100, 1047],
  [370, 1029, 720, 1043, 1092, 1056],
  [383, 1034, 762, 1051, 1149, 1062],
  [359, 1083, 736, 1096, 1138, 1105],
  // ear hinges, silhouette, tips and ruff
  [157, 927, 506, 917, 919, 922],
  [148, 973, 520, 983, 934, 978],
  [197, 1053, 553, 1042, 941, 1049],
  [150, 1166, 495, 1151, 891, 1135],
  [11, 1051, 417, 1035, 832, 1031],
  [54, 944, 452, 946, 875, 946],
  [288, 890, 661, 880, 1084, 901],
  [328, 914, 717, 925, 1130, 921],
  [342, 953, 735, 969, 1147, 989],
  [398, 991, 809, 992, 1240, 1002],
  [376, 1070, 746, 1101, 1177, 1130],
  [395, 1051, 798, 1068, 1233, 1088],
  [399, 1020, 812, 1032, 1245, 1040],
  [371, 942, 782, 930, 1214, 938],
  [128, 862, 541, 857, 967, 854],
  [75, 911, 486, 891, 905, 904],
  [266, 859, 680, 854, 1116, 856],
  [320, 882, 728, 876, 1174, 891],
  [76, 1131, 445, 1110, 845, 1092],
  [189, 1123, 539, 1126, 940, 1108],
  [99, 1153, 466, 1137, 863, 1113],
  [303, 1113, 665, 1131, 1086, 1144],
  [155, 858, 565, 850, 994, 846],
  [114, 904, 519, 899, 944, 900],
  [104, 901, 485, 904, 910, 902],
  [101, 916, 487, 913, 916, 915],
  [132, 1158, 483, 1149, 883, 1132],
  [166, 1154, 517, 1139, 914, 1121],
  [351, 921, 742, 904, 1184, 909],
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
  // Both registered paintings contribute to the intermediate drawings.
  // A hard switch at the halfway angle used to change the eye, nose and
  // whole far ear together in a single frame.
  const blend = t * t * (3 - 2 * t);
  // Uncover clean cream fur beyond the profile nose as the muzzle
  // turns away from its cheek. Keep both eye rims on the longer blend.
  const nose = a === 0 ? 1 - (1 - t) ** 4 : blend;
  const tipX = 366 + (704 - 366) * t;
  const tipY = 1012 + (1026 - 1012) * t;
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
      const radius = ((x - tipX) / 37) ** 2 + ((y - tipY) / 23) ** 2;
      const pigment =
        blend + (nose - blend) * Math.max(0, Math.min(1, 2 - radius));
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
          f = 1 / (24 + X * X + Y * Y) ** 2;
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
          Math.min(255, Math.round((alpha - 117) * 13 + 127)),
        );
      }
    }
}
await sharp(sheet, { raw: { width: w * 5, height: h * 5, channels: 4 } })
  .webp({ quality: 96, alphaQuality: 100, effort: 5 })
  .toFile("public/opening/turn.webp");

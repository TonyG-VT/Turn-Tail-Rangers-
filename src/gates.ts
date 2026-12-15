// Valley lockworks. Only the active chapter owns textures. All heights are
// measured from the foot of the lever in world units, even in reversed scenes.
type Brush = CanvasRenderingContext2D;
type Paint = string | CanvasGradient;
const tau = Math.PI * 2;
const oak = "#422117",
  brass = "#774016";
const gold = ["#fff3a2", "#f6b140", "#b86716", "#f9c94b", "#83421d"];
const iron = ["#d0e6d0", "#829794", "#3d5355", "#233439"];
const bench = ["#eeaf5e", "#bb6730", "#8a401d", "#5e291b"];
const accents = [
  ["#db3c31", "#7c1525", "#fff89b"], // post
  ["#2fbbb2", "#134a53", "#ffaab5"], // lilies
  ["#ffb626", "#a5410c", "#fff6c4"],
  ["#d95925", "#842b0c", "#ffd75e"],
  ["#ce4522", "#551914", "#a8dc4b"],
  ["#a781e3", "#432763", "#ffce72"],
  ["#25c0ce", "#174d58", "#5ff6f2"],
  ["#ffad48", "#812a06", "#fff59c"],
  ["#977aca", "#452060", "#e1c6ff"],
  ["#1eaca9", "#174650", "#90fff0"],
  ["#d52344", "#601331", "#ffb69e"],
  ["#488777", "#154038", "#ffe08b"],
  ["#2287a9", "#143460", "#a0e0ff"],
  ["#df3980", "#831530", "#ffc67f"],
  ["#53ae47", "#194f38", "#d6aeff"],
  ["#bf6de4", "#653160", "#ff8abb"],
  ["#12c8c3", "#145867", "#90ffef"],
  ["#cb2641", "#771439", "#ffac94"],
];
const types = [
  "garden",
  "pool",
  "hive",
  "field",
  "fruit",
  "cogs",
  "pool",
  "pier",
  "keep",
  "cogs",
  "cogs",
  "logs",
  "clock",
  "tent",
  "garden",
  "vine",
  "keep",
  "tent",
];
function art(c: Brush) {
  c.lineJoin = "round";
  c.lineCap = "round";
  const sweep = (
    x: number,
    y: number,
    u: number,
    v: number,
    colors: string[],
  ) => {
    const g = c.createLinearGradient(x, y, u, v);
    colors.forEach((col, j) => g.addColorStop(j / (colors.length - 1), col));
    return g;
  };
  const body = (paint: Paint, stroke: Paint = oak, width = 2) => {
    c.fillStyle = paint;
    c.fill();
    if (width) {
      c.lineWidth = width;
      c.strokeStyle = stroke;
      c.stroke();
    }
  };
  const plate = (
    x: number,
    y: number,
    w: number,
    h: number,
    colors: string[],
    round = 4,
    edge = oak,
    sw = 2,
  ) => {
    c.beginPath();
    c.roundRect(x, y, w, h, round);
    body(sweep(x, y, x + w * 0.09, y + h, colors), edge, sw);
  };
  const ring = (
    x: number,
    y: number,
    r: number,
    h: number,
    paint: Paint,
    edge: Paint = oak,
    width = 1.5,
  ) => {
    c.beginPath();
    c.ellipse(x, y, r, h, 0, 0, tau);
    body(paint, edge, width);
  };
  const bolt = (x: number, y: number, r = 3.4) => {
    ring(x, y + 1, r + 1, r + 1, "#542615", oak, 0.8);
    ring(x, y, r, r, sweep(x, y - r, x + 1, y + r, gold), brass, 1);
    ring(x - 0.6 * r, y - 0.4 * r, 0.3 * r, r * 0.25, "#fffbc2", "", 0);
  };
  const path = (fill: Paint, edge: Paint, w: number, ...pts: number[]) => {
    c.beginPath();
    c.moveTo(pts[0], pts[1]);
    for (let j = 2; j < pts.length; j += 2) c.lineTo(pts[j], pts[j + 1]);
    c.closePath();
    body(fill, edge, w);
  };
  const stroke = (s: Paint, w: number, ...pts: number[]) => {
    c.beginPath();
    c.moveTo(pts[0], pts[1]);
    for (let j = 2; j < pts.length; j += 2) c.lineTo(pts[j], pts[j + 1]);
    c.lineWidth = w;
    c.strokeStyle = s;
    c.stroke();
  };
  const sheen = (
    x: number,
    y: number,
    rx: number,
    ry: number,
    color = "#2a1325",
  ) => {
    c.save();
    c.translate(x, y);
    c.scale(rx, ry);
    const fade = c.createRadialGradient(0, 0, 0.05, 0, 0, 1);
    fade.addColorStop(0, color + "b0");
    fade.addColorStop(0.7, color + "47");
    fade.addColorStop(1, color + "00");
    ring(0, 0, 1, 1, fade, "", 0);
    c.restore();
  };
  return { plate, ring, bolt, stroke, path, sweep, body, sheen };
}
function paint(i: number) {
  const family = types[i],
    [bright, dark, tint] = accents[i];
  const bloom = ["garden", "vine", "keep"].includes(family);
  const gear = ["clock", "cogs", "keep"].includes(family);
  const base = gear ? ["#c6aa82", "#9d7958", "#655046", "#3c302c"] : bench;
  const water = ["pool", "pier"].includes(family);
  const zoom = 1.6;
  // Slight oversampling keeps engraved lines clean when the camera approaches.
  function cache(draw: (c: Brush) => void, w = 186, h = 660) {
    const bmp = document.createElement("canvas");
    bmp.width = Math.ceil(w * zoom);
    bmp.height = Math.ceil(h * zoom);
    const c = bmp.getContext("2d")!;
    c.scale(zoom, zoom);
    c.translate(w / 2, h / 2);
    draw(c);
    return (g: Brush) => g.drawImage(bmp, -w / 2, -h / 2, w, h);
  }
  let value = (i + 1) * 193;
  const rand = () => (value = Math.imul(value, 16807) >>> 0) / 4294967296;
  const channel = cache((c) => {
    const { plate, stroke, path, ring, sweep, sheen, bolt } = art(c);
    for (let y = -227; y < 260; y += 49) sheen(6, y + 12, 77, 58);
    plate(-35, -249, 70, 523, ["#173635", "#192022", "#2b271a"], 16);
    if (water) {
      plate(
        -28,
        -236,
        56,
        480,
        ["#14484d", "#20bac1", "#115e7d", "#51e1c2"],
        10,
        "#34272b",
        3,
      );
      for (let k = 0; k < 34; k++) {
        const x = rand() * 34 - 20,
          y = rand() * 456 - 224;
        stroke("#9ff4e6a2", 1 + rand(), x, y, x + 5, y + 2, x + 12, y);
      }
    } else {
      for (let k = -11; k <= 11; k++) {
        const y = k * 22;
        plate(-29, y - 8, 58, 21, base, 3);
        stroke("#fec87c89", 1.7, -21, y - 4, -4, y - 5, 17, y - 3);
        stroke("#4b160e77", 1.3, -12, y + 2, 14, y + 4);
      }
    }
    for (const side of [-1, 1]) {
      const x = side * 33;
      plate(x - 6, -245, 12, 515, base, 6);
      stroke(sweep(x - 7, 0, x + 6, 0, gear ? iron : gold), 8, x, -235, x, 264);
      for (let y = -238; y < 258; y += 52) {
        plate(x - 8, y, 16, 13, gold, 3);
        bolt(x, y + 6, 2.7);
      }
    }
    // Low ramp folded into the ground, with no fixtures on the walking surface.
    plate(-51, -100, 102, 200, base, 7);
    for (let k = 0; k < 6; k++) {
      const x = k * 18 - 54;
      c.beginPath();
      c.roundRect(x, -93, 19, 187, 4);
      body(
        c,
        sweep(
          x,
          -96,
          x + 20,
          89,
          k % 2
            ? ["#b96a34", "#f6c07b", "#e9a65d", "#a26137"]
            : ["#bc753f", "#e5ae66", "#dc9347", "#915330"],
        ),
      );
      for (let n = 0; n < 4; n++) {
        const u = rand() * 11 + x + 4,
          y = rand() * 135 - 79;
        stroke(
          n % 2 ? "#5d231b45" : "#fff5ce86",
          1 + rand(),
          u,
          y,
          u + rand() * 2 - 1,
          y + 19,
          u,
          y + 25,
        );
      }
      bolt(x + 9, -82, 2.5);
      bolt(x + 9, 82, 2.5);
    }
    for (const s of [-1, 1]) {
      plate(-56, 91 * s - 4, 112, 9, gold, 3);
      bolt(-46, 91 * s, 3);
      bolt(46, 91 * s, 3);
      stroke("#80351666", 1.5, -55, 70 * s, 54, 70 * s);
    }
    for (let x = -16; x <= 16; x += 16)
      path(
        "#9954288c",
        "#fff1ae97",
        1.3,
        x - 7,
        -13,
        x,
        0,
        x - 7,
        13,
        x,
        13,
        x + 8,
        0,
        x,
        -13,
      );
  });
  function body(c: Brush, fill: Paint) {
    art(c).body(fill, oak, 1.5);
  }
  const shutter = cache(
    (c) => {
      const { plate, stroke, path, sheen, sweep, bolt, ring } = art(c);
      sheen(0, 0, 86, 148);
      plate(-38, -108, 76, 216, ["#33151a", "#182225"], 8);
      const count = 6;
      for (let j = 0; j < count; j++) {
        const x = j * 37 - 92;
        c.save();
        c.translate(0, x);
        const colors = gear ? iron : j % 2 ? [bright, dark] : bench;
        plate(-43, -20, 86, 40, colors, 5);
        stroke("#f6d3999c", 2, -40, -14, 33, -14);
        stroke("#37171176", 2, -32, 4, 15, 3, 20, 5, 34, 4);
        if (family === "hive")
          for (let n = -1; n < 2; n++) {
            const k = n * 21;
            path(
              "#ffbe38",
              "#763510",
              2,
              k - 10,
              0,
              k - 5,
              -9,
              k + 5,
              -9,
              k + 10,
              0,
              k + 5,
              9,
              k - 5,
              9,
            );
          }
        for (let side of [-1, 1]) {
          plate(side * 37 - 8, -18, 15, 35, gold, 4);
          bolt(side * 37, -9, 2.7);
          bolt(side * 37, 9, 2.7);
        }
        c.restore();
      }
      plate(-9, -99, 18, 198, [bright, dark], 4);
      for (let side of [-1, 1])
        stroke("#ffcc57", 2, side * 7, -96, side * 7, 96);
      plate(-52, -26, 104, 50, iron, 6);
      for (let s of [-1, 1]) {
        plate(s * 44 - 7, -19, 14, 38, gold, 4);
        bolt(s * 44, -12);
        bolt(s * 44, 12);
      }
      ring(0, 0, 38, 38, sweep(-30, -35, 24, 32, gold), oak, 3);
      ring(0, 0, 30, 30, sweep(0, -33, 0, 34, [dark, bright, dark]), brass, 3);
      for (let j = 0; j < 8; j++) {
        const a = (tau * j) / 8;
        bolt(34 * Math.sin(a), 34 * Math.cos(a), 2.1);
      }
      ring(-3, -7, 15, 14, "#ffd88885", "", 0);
      const metal = sweep(-3, -23, 6, 21, gold);
      path(metal, oak, 2, 0, -22, 19, -5, 15, 13, 0, 23, -15, 13, -19, -5);
      path("#351d15", oak, 1, -4, 2, -6, 12, 6, 12, 4, 2);
      ring(0, -3, 6.8, 7, "#351d15", "#4f2b15", 1);
    },
    166,
    274,
  );
  const walls = cache((c) => {
    const { plate, stroke, path, sweep, ring, body, sheen, bolt } = art(c);
    const foliage = (x: number, y: number, count: number) => {
      const straw = family === "field",
        bush = family === "fruit";
      for (let k = 0; k < count; k++) {
        c.save();
        c.translate(x + rand() * 17 - 9, y + rand() * 18 - 8);
        c.rotate((rand() - 0.5) * 3);
        const d = 24 + rand() * 22;
        c.beginPath();
        c.moveTo(0, 0);
        c.quadraticCurveTo(-13, -d * 0.42, 0, -d);
        c.quadraticCurveTo(18, -d * 0.46, 0, 0);
        body(
          sweep(
            0,
            0,
            -3,
            -d,
            straw
              ? ["#97521d", "#ed9825", "#ffdf6a"]
              : ["#183629", "#417923", "#95b532", "#f1ef7d"],
          ),
          straw ? "#754717" : "#2d481e",
          1.2,
        );
        stroke("#eefaa067", 1.6, 0, -3, 0, -d * 0.8);
        if (k % 4 === 3 && !straw) {
          if (bush)
            ring(
              0,
              0,
              10,
              9,
              sweep(-3, -7, 3, 10, ["#ffce61", "#e22b16", "#891f1a"]),
            );
          else {
            for (let n = 0; n < 5; n++) {
              c.rotate(tau / 5);
              ring(
                0,
                -6,
                4.7,
                6.5,
                sweep(0, -12, 2, -1, ["#fff4ad", tint, bright]),
                dark,
                1,
              );
            }
            bolt(0, 0, 3.8);
          }
        }
        c.restore();
      }
    };
    for (const side of [-1, 1]) {
      sheen(4, side * 180, 81, 119);
      // Broken masonry, fence rails, reeds or old copper pipes.
      for (const s of [-1, 1]) {
        const x = s * 30,
          y = side * 182;
        c.save();
        c.translate(x, y);
        if (gear) {
          plate(-13, -68, 26, 136, iron, 8);
          stroke(sweep(-11, 0, 12, 0, bench), 18, 0, -71, 0, 69);
          stroke("#ffdc7388", 2, -6, -64, -6, 65);
          for (let z = -45; z < 70; z += 36) {
            plate(-16, z, 32, 14, gold, 4);
            bolt(0, z + 7, 3);
          }
        } else {
          for (let z = -50; z < 52; z += 30) {
            plate(-10, z - 11, 24, 37, base, 5);
            stroke("#fff9c690", 1, -5, z - 6, -3, z + 8);
            bolt(1, z, 3);
          }
          if (water)
            for (let j = 0; j < 14; j++) {
              const top = -68 + j * 10;
              stroke("#774628", 7, -5, top, 8, top + 6);
              stroke("#e9c987", 3, -5, top, 8, top + 6);
            }
        }
        c.restore();
        if (
          bloom ||
          family === "fruit" ||
          family === "field" ||
          family === "pool" ||
          family === "hive" ||
          i === 17
        ) {
          for (let j = 0; j < 3; j++)
            foliage(x * 0.9, side * (157 + j * 40), 7);
        }
      }
      if (water)
        for (const j of [-1, 1]) {
          c.save();
          c.translate(j * 43, side * 189);
          for (let k = 0; k < 3; k++) {
            ring(
              j * (5 + k),
              k * 16 - 12,
              12 + k * 3,
              6 + k * 2,
              sweep(0, k * 16 - 20, 0, k * 16, [
                "#74e2d7",
                "#246968",
                "#163d52",
              ]),
              "#315956",
            );
            stroke("#abffed", 1.6, -1, k * 16 - 14, j * 9, k * 16 - 14);
          }
          c.restore();
        }
      if (family === "cogs" || family === "clock" || family === "logs") {
        for (const s of [-1, 1]) {
          const x = s * 45,
            y = side * 185;
          if (family === "logs") {
            for (let k = 0; k < 3; k++) {
              ring(
                x + s * 5,
                y + k * 22 - 20,
                13,
                14,
                sweep(-5, y + k * 22 - 35, 0, y + k * 22 - 6, bench),
              );
              ring(x + s * 5, y + k * 22 - 25, 11, 8, "#e5b866");
              ring(x + s * 6, y + k * 22 - 24, 6, 4, "#e4af5a", "#895331");
            }
          } else {
            plate(x - 9, y - 47, 19, 95, iron, 7);
            plate(x - 13, y - 35, 27, 68, gold, 5);
            plate(
              x - 10,
              y - 28,
              21,
              54,
              [dark, bright, tint, bright, dark],
              3,
            );
            stroke("#fffbd8b3", 3, x - 6, y - 20, x - 6, y + 14);
            bolt(x, y - 33, 3);
            bolt(x, y + 30, 3);
          }
        }
      }
      for (const near of [false, true]) {
        const y = side * (near ? (side < 0 ? 131 : 163) : 247);
        c.save();
        c.translate(0, y);
        const scale = near ? 1 : side > 0 ? 0.91 : 0.76;
        c.scale(scale, scale);
        sheen(4, 10, 76, 55);
        plate(-49, -15, 98, 44, ["#774122", "#8a4923", "#321a15"], 10);
        plate(-44, -30, 88, 46, base, 8);
        plate(-36, -38, 72, 43, [bright, dark], 6);
        if (gear || family === "logs") {
          for (let j = -1; j < 2; j++) plate(j * 20 - 6, -22, 13, 24, iron, 4);
        }
        for (let s of [-1, 1]) {
          plate(s * 39 - 6, -25, 12, 39, gold, 5);
          bolt(s * 39, -13);
          plate(s * 33 - 10, 9, 21, 14, iron, 3);
          bolt(s * 33, 15, 3);
        }
        if (family === "tent" || family === "keep") {
          for (let k = -2; k < 3; k++) {
            path(
              k % 2 ? "#ffebba" : bright,
              dark,
              2,
              0,
              -70,
              k * 20 - 11,
              -15,
              k * 20 + 11,
              -15,
            );
            ring(k * 20, -16, 10, 6, k % 2 ? "#f4d08a" : dark, oak, 1);
          }
          bolt(0, -69, 6);
        } else {
          ring(0, -31, 50, 22, sweep(0, -46, 0, -9, gold), oak, 3);
          ring(
            0,
            -35,
            47,
            21,
            sweep(0, -52, 0, -14, gear ? iron : bench),
            oak,
            2,
          );
          ring(
            0,
            -35,
            40,
            17,
            sweep(-34, -42, 12, -12, [dark, bright, dark]),
            "#ffc968",
            2,
          );
          if (!near && family !== "clock") {
            plate(-20, -69, 40, 37, [dark, bright], 7);
            plate(-16, -65, 32, 28, ["#fff5b1", tint, bright], 5);
            stroke("#815020", 3, 0, -63, 0, -38);
            path(
              sweep(0, -84, 0, -66, gold),
              oak,
              2,
              -25,
              -65,
              0,
              -84,
              25,
              -65,
            );
            bolt(0, -82, 4);
          } else if (near && !gear) {
            path(
              sweep(0, -55, 0, -14, [tint, bright, dark]),
              oak,
              2,
              0,
              -53,
              24,
              -35,
              0,
              -17,
              -24,
              -35,
            );
            path("#fffbcd9e", bright, 1, 0, -50, 0, -34, -20, -35);
          }
        }
        if (family === "vine" || family === "garden" || family === "fruit") {
          for (const s of [-1, 1]) foliage(s * 39, 12, 6);
        }
        if (family === "tent" || family === "pier" || i === 0) {
          const dir = near ? -1 : 1;
          stroke("#493023", 5, dir * 42, -9, dir * 42, -75);
          path(
            sweep(dir * 42, 0, dir * 80, 4, [dark, bright, tint]),
            oak,
            1.5,
            dir * 43,
            -72,
            dir * 78,
            -62,
            dir * 62,
            -49,
            dir * 71,
            -34,
            dir * 43,
            -40,
          );
          stroke("#fff2a1", 1.75, dir * 44, -68, dir * 71, -61);
          bolt(dir * 42, -76, 4);
        }
        c.restore();
      }
    }
  });
  return { channel, shutter, walls };
}

let active: { index: number; texture: ReturnType<typeof paint> } | undefined;
export function gate(
  c: Brush,
  i: number,
  open: boolean,
  frame: number,
  transition: number,
): void {
  if (!active || active.index !== i) active = { index: i, texture: paint(i) };
  const layer = active.texture;
  const family = types[i];
  const [bright, dark, tint] = accents[i];
  const p = open ? Math.min(1, Math.max(0, frame === 0 ? 1 : transition)) : 0;
  const u = p * p * (3 - 2 * p);
  c.save();
  c.translate(842, 689);
  const { stroke, ring, sweep, bolt, sheen, path } = art(c);
  layer.channel(c);
  if (u < 1) {
    for (const s of [-1, 1]) {
      c.save();
      c.beginPath();
      c.rect(-80, s < 0 ? -120 : 0, 160, 120);
      c.clip();
      c.translate(0, s * (u * 143));
      c.scale(1, 1 - 0.23 * u);
      c.beginPath();
      c.rect(-80, s < 0 ? -134 : 0, 160, 134);
      c.clip();
      layer.shutter(c);
      c.restore();
    }
  }
  layer.walls(c);
  for (const side of [-1, 1]) {
    const y = side < 0 ? -131 : 163;
    if (["cogs", "clock", "keep"].includes(family)) {
      c.save();
      c.translate(0, y - 35);
      c.scale(1, 0.66);
      const rot = side * (frame * 0.4 + u * 3.4);
      c.rotate(rot);
      for (let k = 0; k < 12; k++) {
        path(
          sweep(-6, -32, 5, -21, gold),
          oak,
          1.7,
          -5,
          -21,
          -6,
          -30,
          6,
          -30,
          5,
          -21,
        );
        c.rotate(tau / 12);
      }
      ring(0, 0, 24, 24, sweep(-18, -17, 19, 20, gold), brass, 2);
      ring(0, 0, 18, 18, family === "clock" ? "#fff1b3" : dark);
      if (family === "clock") {
        c.rotate(-rot);
        stroke(oak, 3, 0, -14, 0, 0, 10, 5);
      } else
        for (let k = 0; k < 6; k++) {
          stroke("#e2942e", 4, 0, 0, 16, 0);
          c.rotate(tau / 6);
        }
      bolt(0, 0, 5);
      c.restore();
    }
    // Lanterns change from amber to green when the lock releases.
    const lamp = u > 0.5 ? "#80ff8c" : "#ffac33";
    const y1 = y - 4;
    ring(0, y1, 16, 14, sweep(-8, y1 - 10, 4, y1 + 14, gold), oak, 2);
    ring(
      0,
      y1,
      11,
      10,
      sweep(0, y1 - 10, 3, y1 + 8, [
        "#fff9c6",
        lamp,
        u > 0.5 ? "#08674c" : "#9a3321",
      ]),
      dark,
      2.2,
    );
    sheen(0, y1, 19 + Math.cos(frame * 3) * 5, 20, lamp);
    if (u > 0.5) stroke("#165334", 3, -6, y1 - 2, -1, y1 + 4, 6, y1 - 5);
    else stroke("#7b2d1a", 3, -6, y1, 6, y1);
  }
  if (p === 0) {
    const haze = 0.5 + 0.5 * Math.sin(frame * 2);
    c.globalAlpha = 0.35 + 0.35 * haze;
    sheen(0, 0, 33, 35, tint);
    c.globalAlpha = 1;
  }
  if (p > 0 && p < 1) {
    const amt = Math.sin(p * Math.PI);
    c.globalAlpha = amt;
    for (let k = 0; k < 21; k++) {
      const a = k * 2.39994,
        dist = 20 + u * (43 + k * 3);
      const x = Math.sin(a) * dist,
        y = Math.cos(a) * dist * 1.56 - u * 13;
      c.save();
      c.translate(x, y);
      c.rotate(a + u * 2.9);
      const size = 4 + 4 * Math.sin(a) ** 2;
      if (["vine", "garden", "field", "fruit", "hive"].includes(family)) {
        ring(
          0,
          0,
          4,
          size,
          sweep(0, -size, 0, size, ["#fff4c3", tint, bright]),
          dark,
          1,
        );
      } else if (["pier", "pool"].includes(family)) {
        ring(0, 0, size, size, "#a5fbff66", "#dffefd", 1);
        ring(-2, -3, 2, 2, "#f4ffff", dark, 0);
      } else
        path(
          "#fffbca",
          bright,
          1,
          0,
          -size,
          2,
          -2,
          size,
          0,
          2,
          2,
          0,
          size,
          -2,
          2,
          -size,
          0,
          -2,
          -2,
        );
      c.restore();
    }
  }
  c.restore();
}

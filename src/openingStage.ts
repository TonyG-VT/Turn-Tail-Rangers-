import {
  boardPoint,
  ease,
  latch,
  stageView,
  impact,
  hinge,
  miss,
  landing,
  progress,
  radians,
  skidEnd,
  release,
  railEnds,
  span,
  type OpeningFrame,
} from "./opening";
import { brackCels, drawBrack } from "./openingBrack";
import { drawPup, drawMom } from "./openingDogs";

export const cels = [
  ...brackCels,
  "ledge",
  "pupRig",
  "turn",
  "familyRig",
  "valley",
] as const;
type ImageSource = (name: string) => HTMLImageElement | HTMLCanvasElement;
const tau = Math.PI * 2;
const waterfall = { x: 975, y: 530, width: 310, height: 270 };

// Follow the banks of valley.webp, leaving room for each ribbon to
// sample 2.5 px across and 3.7 px downstream. The narrow necks follow
// the falls over the lips of the rocks. Leave islands still as well.
const channel = new Path2D(
  `M1082 161 Q1132 164 1185 179 L1174 195 Q1177 203 1223 208
   Q1229 214 1241 218 L1235 238 Q1200 244 1180 273 L1174 295
   Q1196 306 1233 307 L1232 314 Q1204 320 1186 373
   Q1188 382 1221 392 L1205 427 Q1182 429 1171 468
   Q1180 481 1245 485 Q1243 498 1268 506 L1268 563
   Q1174 575 1177 589 Q1178 599 1201 596 Q1206 598 1193 604
   Q1184 609 1177 620 C1165 623 1158 641 1154 658
   C1151 680 1210 682 1244 692 Q1250 693 1244 697
   Q1220 703 1211 757 Q1214 766 1238 770 Q1239 781 1269 790
   Q1263 814 1295 824 L1270 878 Q1221 879 1207 919
   Q1214 931 1252 938 L1288 966 Q1285 982 1300 998 L1295 1055
   Q1190 1045 1175 1115 Q1175 1122 1192 1127 L1175 1181
   Q1186 1190 1240 1196 L1283 1254 Q1282 1300 1223 1320
   Q1188 1334 1163 1380 Q1172 1403 1240 1404 L1231 1447
   L1223 1486 Q1103 1438 1006 1517 L991 1558 Q1058 1591 1158 1595
   L1140 1625 L948 1625 L799 1530 L771 1481
   Q820 1460 918 1495 Q923 1404 800 1365 L795 1303
   Q855 1287 973 1262 L1061 1245 Q1060 1143 911 1094
   Q979 1056 974 1009 Q1047 1003 1086 979 Q1079 911 975 900
   Q983 890 971 831 Q1002 826 1010 813 Q1079 815 1064 785
   Q1050 765 1012 769 L1008 711 Q1030 700 1007 684 L1006 669
   Q1050 681 1085 661 Q1084 633 1058 626 Q1050 596 1000 590
   L1000 492 Q1050 479 1101 468 Q1094 442 1041 425
   Q1044 408 1065 389 Q1123 381 1058 361 Q1058 348 1038 331
   Q1064 327 1068 308 Q1103 306 1129 298 Q1125 270 1144 243
   Q1127 216 1070 226 L1060 211
   Q1082 212 1106 199 L1082 170 Z
   M1091 416 Q1124 391 1172 413 Q1141 439 1091 425 Z
   M1046 846 Q1058 810 1107 832 Q1100 862 1046 850 Z`,
);
const falls = [
  [1140, 195, 59],
  [1147, 295, 82],
  [1134, 461, 78],
  [1137, 662, 68],
  [1122, 983, 82],
  [1120, 1190, 98],
];
export class OpeningStage {
  private c: CanvasRenderingContext2D;
  private banks?: HTMLCanvasElement;
  constructor(
    canvas: HTMLCanvasElement,
    private source: ImageSource,
  ) {
    this.c = canvas.getContext("2d", { alpha: false })!;
  }
  private shadow(
    x: number,
    y: number,
    w: number,
    h: number,
    alpha = 0.66,
    angle = 0,
  ) {
    const c = this.c;
    c.save();
    c.translate(x, y);
    c.rotate(radians(angle));
    c.scale(w, h);
    const color = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    color.addColorStop(0, "#32172b");
    color.addColorStop(0.55, "#371c2399");
    color.addColorStop(1, "#35162100");
    c.globalAlpha = alpha;
    c.fillStyle = color;
    c.fillRect(-1, -1, 2, 2);
    c.restore();
  }
  // Feather moving foam into the still painting along both sides of the
  // ledge waterfall. Paint this small, translucent border just once.
  private waterfallBanks(bg: HTMLImageElement | HTMLCanvasElement) {
    if (this.banks) return this.banks;
    const banks = document.createElement("canvas");
    banks.width = waterfall.width;
    banks.height = waterfall.height;
    const mask = banks.getContext("2d")!;
    mask.translate(-waterfall.x, -waterfall.y);
    mask.lineJoin = "round";
    for (let width = 20; width >= 2; width -= 2) {
      mask.lineWidth = width;
      mask.globalAlpha = 2 / width;
      mask.stroke(channel);
    }
    mask.globalAlpha = 1;
    mask.globalCompositeOperation = "source-in";
    mask.drawImage(bg, 0, -580);
    this.banks = banks;
    return banks;
  }
  private river(t: number, y0: number, y1: number) {
    const c = this.c,
      bg = this.source("opening/valley");
    c.save();
    c.clip(channel, "evenodd");
    // Sample narrow ribbons of the actual painted current, with a
    // downstream phase gradient. No motion is applied to the rocks.
    c.globalAlpha = 0.68;
    const lo = Math.max(150, Math.floor(y0 / 6) * 6);
    for (let y = lo; y < Math.min(y1, 1630); y += 6) {
      const a = 0.072 * y - 6.5 * t;
      const dy = 2.4 * Math.sin(a) + 1.3 * Math.sin(0.05 * y - 4.1 * t);
      c.drawImage(
        bg,
        730 + 2.5 * Math.cos(a * 0.71),
        580 + y + dy,
        580,
        7,
        730,
        y,
        580,
        7,
      );
    }
    for (const [x, y, r] of falls) {
      if (y + 53 < y0 || y - 52 > y1) continue;
      for (let i = 0; i < 33; i++) {
        const f = (t * 1.87 + i * 0.617) % 1;
        const dx = r * Math.sin(13.32 * i) * 0.82;
        const sx = x + dx * (1 - 0.26 * f),
          sy = y - 30 + f * f * 41;
        c.globalAlpha = 0.55 * Math.sin(Math.PI * f);
        c.lineWidth = 0.7 + (i % 4) * 0.46;
        c.lineCap = "round";
        c.strokeStyle = i % 3 ? "#d8ffff" : "#73efed";
        c.beginPath();
        c.moveTo(sx, sy);
        c.quadraticCurveTo(
          sx - dx * 0.06,
          sy + 3,
          sx - dx * 0.07,
          sy + 3 + (i % 6),
        );
        c.stroke();
        const v = (t * 1.12 + i * 0.713) % 1;
        c.globalAlpha = 0.8 * Math.sin(v * Math.PI);
        c.beginPath();
        c.ellipse(
          x + dx * (0.54 + v * 0.7),
          y + v * 31,
          1 + v * 4,
          1.3,
          -0.14,
          0,
          tau,
        );
        c.fillStyle = "#eefffc";
        c.fill();
      }
    }
    for (let i = 0; i < 165; i++) {
      const f = (t * 0.84 + i * 0.316) % 1;
      const x = 976 + ((i * 89) % 314),
        y = 194 + ((i * 47) % 1116) + f * 42;
      const w = Math.sin(f * Math.PI) * (3 + (i % 5));
      c.globalAlpha = 0.7 * Math.sin(f * Math.PI);
      c.fillStyle = "#ecffff";
      c.beginPath();
      c.ellipse(x + 2 * Math.sin(6 * f), y, w, 0.87, -0.16, 0, tau);
      c.fill();
      if (i % 7 === 0) {
        c.beginPath();
        c.ellipse(x, y, 0.7, w * 0.92, 0.1, 0, tau);
        c.fill();
      }
    }
    c.globalAlpha = 1;
    c.drawImage(this.waterfallBanks(bg), waterfall.x, waterfall.y);
    c.restore();
    this.shadow(1098, 738, 96, 36, 0.56, -6);
    // Keep the pier and its footing registered to the hinge. Shorten
    // only the overhang, keeping its flowers, sunlit rim and broken edge.
    const ledge = this.source("opening/ledge");
    c.drawImage(ledge, 0, 0, 452, 887, 934, 590, 80, 156);
    c.drawImage(ledge, 451, 0, 1323, 887, 1013.82, 590, 168.18, 156);
    c.save();
    c.clip(
      new Path2D(
        "M876 608 H928 Q929 632 943 641 Q957 652 966 668 Q979 669 984 684 Q972 687 985 696 Q994 707 981 720 Q988 728 1002 749 L1003 754 H876 Z",
      ),
    );
    c.drawImage(bg, 870, 1180, 140, 160, 870, 600, 140, 160);
    c.restore();
  }
  private pin(x: number, y: number, r: number) {
    const c = this.c;
    const brass = c.createLinearGradient(x - r, y - r, x + r, y + r);
    brass.addColorStop(0, "#fff7ba");
    brass.addColorStop(0.32, "#ffcc5d");
    brass.addColorStop(0.7, "#9f4416");
    brass.addColorStop(1, "#ffae49");
    c.fillStyle = brass;
    c.strokeStyle = "#4d2415";
    c.lineWidth = 1.2;
    c.beginPath();
    c.arc(x, y, r, 0, tau);
    c.fill();
    c.stroke();
    c.fillStyle = "#fff2aa";
    c.beginPath();
    c.arc(x - r * 0.3, y - r * 0.4, r * 0.28, 0, tau);
    c.fill();
  }
  private timber(x: number, y: number, w: number, h: number, grain: number) {
    const c = this.c;
    c.drawImage(
      this.source("mill"),
      287,
      410 + (grain % 6) * 24,
      77,
      24,
      x,
      y,
      w,
      h,
    );
    const sun = c.createLinearGradient(x, y, x, y + h);
    sun.addColorStop(0, "#ffda88b8");
    sun.addColorStop(0.38, "#ee993050");
    sun.addColorStop(1, "#70321087");
    c.fillStyle = sun;
    c.fillRect(x, y, w, h);
    c.strokeStyle = "#532719";
    c.lineWidth = 1.4;
    c.strokeRect(x, y, w, h);
    c.fillStyle = "#ffde94";
    c.fillRect(x + 1, y + 1, w - 2, 1.7);
  }
  private rail(degrees: number, near: boolean) {
    const c = this.c;
    const height = near ? 18 : 32;
    const posts = near
      ? [0, ...railEnds, span]
      : [0, span / 4, span / 2, (3 * span) / 4, span];
    const origin = boardPoint(degrees, 0, near ? 0 : 94);
    c.save();
    c.translate(origin.x, origin.y);
    c.rotate(-radians(degrees));
    for (const [i, x] of posts.entries()) {
      c.save();
      c.translate(x, 0);
      c.rotate(-Math.PI / 2);
      this.timber(-4, -5, height + 8, 10, i);
      c.restore();
    }
    if (near) {
      this.timber(-5, -height, railEnds[0] + 10, 8, 2);
      this.timber(railEnds[1] - 5, -height, span - railEnds[1] + 10, 8, 2);
    } else this.timber(-5, -height, span + 10, 8, 2);
    for (const x of posts) {
      this.pin(x, -height + 2, 4.2);
    }
    c.restore();
  }
  private ratchet(lift: number, t = 0) {
    // Sixteen teeth turn with the bearing. The spring catch pivots on
    // the pier below it, clearing each tooth and seating in the last gap.
    const c = this.c;
    c.save();
    c.translate(hinge.x, hinge.y + 4);
    c.save();
    c.rotate(radians(48 - lift));
    const brass = c.createRadialGradient(0, 0, 15, 0, 0, 26);
    brass.addColorStop(0, "#682914");
    brass.addColorStop(0.45, "#d78232");
    brass.addColorStop(0.8, "#ffe194");
    brass.addColorStop(1, "#a4451a");
    c.beginPath();
    for (let i = 0; i < 16; i++) {
      c.lineTo(20, -3.8);
      c.lineTo(25, 1);
      c.lineTo(24.4, 3.4);
      c.lineTo(19.7, 3.4);
      c.rotate(tau / 16);
    }
    c.closePath();
    c.fillStyle = brass;
    c.fill();
    c.strokeStyle = "#4b2419";
    c.lineWidth = 1.25;
    c.stroke();
    c.restore();
    this.pin(0, 0, 16);
    c.save();
    c.beginPath();
    c.arc(0, 0, 14, 0, tau);
    c.clip();
    // The drive spindle spins as the latch drops. The outer teeth stay
    // indexed to the actual angle of the span and its spring catch.
    c.rotate(-radians(105 * ease(t, latch - 0.02, latch + 0.36) + lift));
    c.drawImage(this.source("wheel"), 94, 97, 84, 84, -14, -14, 28, 28);
    this.pin(9, 0, 3.3);
    c.restore();
    c.translate(-2, 40);
    c.rotate(0.25 * Math.sin((Math.PI * lift) / 22.5) ** 2);
    const stop = new Path2D("M-6 0 Q-4 -13 7 -19 L14 -19 L13 -11 L7 -11 L5 2Z");
    const edge = c.createLinearGradient(-2, -14, 6, -8);
    edge.addColorStop(0, "#ffe692");
    edge.addColorStop(0.48, "#d4832b");
    edge.addColorStop(1, "#843719");
    c.fillStyle = edge;
    c.fill(stop);
    c.strokeStyle = "#4b2419";
    c.lineWidth = 1.5;
    c.stroke(stop);
    this.pin(0, 0, 6);
    c.restore();
  }
  private bridge(lift: number) {
    const c = this.c,
      a = -radians(lift),
      d = span / 14;
    c.save();
    c.translate(hinge.x, hinge.y);
    c.transform(Math.cos(a), Math.sin(a), -19 / 94, 1, 0, 0);
    c.fillStyle = "#552218";
    c.fillRect(-2, -94, span + 4, 96);
    for (let i = 0; i < 14; i++) {
      c.save();
      c.translate(d * i, 0);
      c.rotate(-Math.PI / 2);
      this.timber(0, 0, 94, d, i);
      // Split highlights and darker knots follow each board across the walk.
      c.lineWidth = 0.8;
      c.strokeStyle = "#9f5019a8";
      for (let j = 0; j < 4; j++) {
        const end = ((j + i) % 3) * 7;
        c.beginPath();
        c.moveTo(11 + end, j * 4 + 5);
        c.bezierCurveTo(37, j * 4 + 3, 59, j * 4 + 7, 86 - end, j * 4 + 4);
        c.stroke();
      }
      for (const u of [9, 85]) this.pin(u, d / 2, 2.2);
      c.restore();
    }
    const sun = c.createLinearGradient(0, -94, 0, 0);
    sun.addColorStop(0, "#552318ab");
    sun.addColorStop(0.19, "#ffca6964");
    sun.addColorStop(0.69, "#ffdf9296");
    sun.addColorStop(1, "#d7793138");
    c.fillStyle = sun;
    c.fillRect(0, -94, span, 94);
    c.restore();
    this.rail(lift, false);
    c.save();
    c.translate(hinge.x, hinge.y);
    c.rotate(a);
    for (let i = 0; i < 4; i++) this.timber((i * span) / 4, 0, span / 4, 21, i);
    for (const u of [2, span * 0.25, span * 0.5, span * 0.75, span - 2]) {
      c.fillStyle = "#b56a28";
      c.strokeStyle = "#55281a";
      c.lineWidth = 1.4;
      c.beginPath();
      c.roundRect(u - 6, -2, 12, 26, 2);
      c.fill();
      c.stroke();
      this.pin(u, 4, 2.8);
      this.pin(u, 17, 2.8);
    }
    const beam = this.source("beam");
    c.drawImage(beam, 88, 1, 61, (61 * beam.height) / beam.width);
    c.restore();
  }
  private dust(t: number) {
    const c = this.c,
      f = progress(t, impact, impact + 0.51);
    if (f === 1 || t < impact) return;
    c.save();
    c.globalAlpha = 0.59 * (1 - f) ** 2;
    for (let i = 0; i < 18; i++) {
      const x =
        landing.x + (i % 2 ? 1 : -1) * (62 + i * 0.7 + (9 + i) * Math.sqrt(f));
      const y = landing.y - 4 - f * (14 + (i % 4) * 5);
      c.fillStyle = i % 3 ? "#ffe6af" : "#dfa85d";
      c.beginPath();
      c.arc(x, y, (2 + (i % 4)) * (1 + f * 1.3), 0, tau);
      c.fill();
    }
    c.restore();
  }
  paint(frame: OpeningFrame) {
    const c = this.c,
      canvas = c.canvas;
    const { shot, t, lift, lever, crumb } = frame;
    const ratio = canvas.clientWidth / canvas.clientHeight || 1.6;
    const height = Math.max(
        1,
        Math.min(
          Math.round(canvas.clientHeight * devicePixelRatio),
          1536,
          Math.round(2560 / ratio),
        ),
      ),
      width = Math.round(height * ratio);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    const view = stageView(frame, width / height),
      scale = width / view.width;
    c.setTransform(scale, 0, 0, scale, -view.x * scale, -view.y * scale);
    const valley = this.source("opening/valley");
    // Tile only beyond the painted overscan on unusually large panoramas.
    const w = valley.width,
      h = valley.height;
    for (
      let j = Math.floor((view.y + 580) / h);
      j < Math.ceil((view.y + 580 + view.height) / h);
      j++
    )
      for (
        let i = Math.floor(view.x / w);
        i < Math.ceil((view.x + view.width) / w);
        i++
      ) {
        c.save();
        c.translate(i * w + (i % 2 ? w : 0), j * h - 580 + (j % 2 ? h : 0));
        c.scale(i % 2 ? -1 : 1, j % 2 ? -1 : 1);
        c.drawImage(valley, 0, 0);
        c.restore();
      }
    if (shot !== 0) {
      this.river(t, view.y, view.y + view.height);
      this.bridge(lift);
      if (view.x + view.width > 1280) {
        this.shadow(1392, 557, 83, 17);
        drawMom(c, this.source, t);
      }
      if (view.x < 1010 && view.y < 525) drawBrack(c, this.source, t, lever);
    }
    if (t < skidEnd) {
      const skid = progress(t, miss, skidEnd);
      this.shadow(crumb.x, crumb.y - 2, 65, 10, 0.75 * (1 - skid), -lift);
    } else
      this.shadow(
        landing.x,
        landing.y - 3,
        71,
        12,
        0.82 * progress(t, release, impact) ** 2,
      );
    drawPup(c, this.source, frame);
    if (shot !== 0) {
      this.rail(lift, true);
      this.ratchet(lift, t);
    }
    this.dust(t);
  }
}

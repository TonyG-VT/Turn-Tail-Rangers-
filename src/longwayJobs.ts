import { ease, progress } from "./opening";
import { cue, farTail } from "./longwayCreek";
import type { Beat } from "./longway";

type Art = (name: string) => HTMLImageElement;
type Ink = CanvasRenderingContext2D;

export function jobFriend(w: number, h: number) {
  return { x: w * 0.3, y: h * 0.51, size: Math.min(w * 0.268, h * 0.32) };
}

function ovens(c: Ink, art: Art, at: number, time: number) {
  const { width: w, height: h } = c.canvas;
  const { x, y, size } = jobFriend(w, h);
  // Join two halves of Nell's bakery at the edge of the brickwork.
  // The fire and the dark hearth share the opening in the painting.
  const scale = Math.max(w / 1060, h / 512);
  const top = Math.max(h - 512 * scale, Math.min(0, h * 0.265 - 138 * scale));
  for (const side of [-1, 1]) {
    c.save();
    c.translate(w / 2, top);
    c.scale(-side * scale, scale);
    c.drawImage(art("bakery"), 0, 0, 530, 512, -530, 0, 530.3, 512);
    c.translate(-84, 137);
    c.beginPath();
    c.moveTo(-46, 26);
    c.lineTo(-46, 6);
    c.bezierCurveTo(-46, -38, 45, -38, 45, 6);
    c.lineTo(45, 26);
    c.closePath();
    c.clip();
    const heat = ease(at, side < 0 ? 0.68 : 1.16, side < 0 ? 0.9 : 1.38);
    const hearth = c.createLinearGradient(0, -27, 0, 26);
    hearth.addColorStop(0, "#170f15");
    hearth.addColorStop(1, "#622916");
    c.fillStyle = hearth;
    c.globalAlpha = 1 - heat;
    c.fill();
    c.globalAlpha = heat;
    c.globalCompositeOperation = "screen";
    const flame = 56 + 4 * Math.sin(9 * time + side);
    c.drawImage(art("fire"), -36, 24 - flame, 72, flame);
    c.restore();
  }
  // A spark from each tail travels to its own oven.
  for (const side of [-1, 1]) {
    const p = progress(at, side < 0 ? 0.04 : 0.46, side < 0 ? 0.77 : 1.25);
    if (!p || p === 1) continue;
    const startX = x - size * (side < 0 ? 0.77 : 0.31);
    const startY = y + size * (side < 0 ? 0.14 : -0.48);
    const arc = Math.sin(Math.PI * p);
    const r = size * (0.07 + arc * 0.08);
    const px = startX + (w / 2 + side * 84 * scale - startX) * p;
    const py = startY + (top + 138 * scale - startY) * p - arc * h * 0.18;
    c.drawImage(art("fire"), px - r, py - r, 2 * r, 2 * r);
  }
}

function beams(c: Ink, art: Art, at: number) {
  const { width: w, height: h } = c.canvas;
  const friend = jobFriend(w, h);
  const scale = Math.max(w / 1536, h / 1024);
  c.drawImage(
    art("ending/tracks"),
    w - 1536 * scale,
    h - 1024 * scale,
    1536 * scale,
    1024 * scale,
  );
  const width = Math.min(w * 0.38, h * 0.41),
    height = (width * 116) / 278;
  const x = w * 0.709,
    y = h * 0.532;
  const open = ease(at, 0.93, 1.45);
  c.save();
  c.translate(x, y);
  c.fillStyle = "#54261063";
  c.beginPath();
  c.ellipse(0, 1.41 * height, 0.56 * width, height * 0.18, 0, 0, Math.PI * 2);
  c.fill();
  for (const row of [-1, 0, 1]) {
    const middle = row === 0;
    c.save();
    c.translate(0, row * height * 0.94);
    if (middle && at > 0.65) {
      c.shadowColor = "#fff9a2";
      c.shadowBlur = width * 0.08;
    }
    c.drawImage(art("beam"), -width / 2, -height / 2, width, height);
    // A sliding jewel covers the hollow. Leave the two solid beams intact.
    if (middle && open) {
      c.shadowBlur = 0;
      // Coordinates in the original 278 × 116 beam. Keep the gold surround
      // in place as the turquoise panel slides clear of its recess.
      c.scale(width / 278, height / 116);
      c.translate(0, -8);
      const inset = new Path2D();
      inset.moveTo(0, -21);
      inset.lineTo(20, 0);
      inset.lineTo(0, 21);
      inset.lineTo(-20, 0);
      inset.closePath();
      const hollow = c.createLinearGradient(0, -16, 0, 20);
      hollow.addColorStop(0, "#1e1014");
      hollow.addColorStop(0.72, "#4a200e");
      hollow.addColorStop(1, "#bb6518");
      c.fillStyle = hollow;
      c.fill(inset);
      c.translate(open * 53, 0);
      c.lineWidth = 5;
      c.strokeStyle = "#652e11";
      c.stroke(inset);
      c.lineWidth = 3;
      c.strokeStyle = "#ffd275";
      c.stroke(inset);
      c.clip(inset);
      c.drawImage(art("beam"), -139, -50);
    }
    c.restore();
  }
  c.restore();
  // The returning echoes point back to the source of the hollow sound.
  for (let i = 0; i < 3; ++i) {
    const p = progress(at - i * 0.115, 0, 1.27);
    if (!p || p === 1) continue;
    const u = 1 - Math.abs(2 * p - 1);
    const from = friend.x + friend.size * 0.25;
    const px = from + (x - from) * u;
    const py = friend.y + (y - friend.y) * u;
    c.save();
    c.translate(px, py);
    c.scale(p > 0.5 ? -1 : 1, 1);
    c.beginPath();
    c.arc(-width * 0.23, 0, width * 0.23, -0.79, 0.79);
    c.lineWidth = width * 0.028;
    c.strokeStyle = "#422365";
    c.stroke();
    c.lineWidth *= 0.58;
    c.strokeStyle = p > 0.5 ? "#ffe589" : "#f7e0ff";
    c.stroke();
    c.restore();
  }
}

function coins(c: Ink, elapsed: number, fox: boolean) {
  const { width: w, height: h } = c.canvas;
  const r = Math.min(w, h) * 0.036;
  for (let i = 0; i < 5; i++) {
    const p = ease(elapsed, i * 0.065, 0.52 + i * 0.065);
    if (!p) continue;
    const x = w * (fox ? 0.5 : 0.709);
    const y = h * (fox ? 0.27 : 0.51);
    c.save();
    c.translate(
      x + (w / 2 + (i - 2) * r * 2.45 - x) * p,
      y + (h * 0.105 - y) * p - Math.sin(Math.PI * p) * r * 1.65,
    );
    c.scale(r * p, r * p);
    const gold = c.createLinearGradient(-0.3, -1, 0.3, 1);
    gold.addColorStop(0, "#fffcd2");
    gold.addColorStop(0.5, "#ffce39");
    gold.addColorStop(1, "#ee8017");
    c.fillStyle = gold;
    c.strokeStyle = "#72350f";
    c.lineWidth = 0.09;
    c.beginPath();
    c.arc(0, 0, 1, 0, 2 * Math.PI);
    c.fill();
    c.stroke();
    c.strokeStyle = "#d47716";
    c.beginPath();
    c.arc(0, 0, 0.77, 0, 2 * Math.PI);
    c.stroke();
    c.fillStyle = "#fffbca";
    c.rotate(Math.PI / 4);
    c.fillRect(-0.4, -0.4, 0.8, 0.8);
    c.restore();
  }
}

export function paintJob(
  c: Ink,
  art: Art,
  beat: Beat,
  elapsed: number,
  time: number,
  motion: boolean,
) {
  const { width: w, height: h } = c.canvas;
  const { x, y, size } = jobFriend(w, h);
  const fox = beat === "ovens" || beat === "lighting" || beat === "lit";
  const waiting = beat === "ovens" || beat === "beam";
  const won = beat === "lit" || beat === "found";
  const at = waiting ? 0 : won || !motion ? 1.6 : elapsed;
  if (fox) ovens(c, art, at, time);
  else beams(c, art, at);
  const friend = art(fox ? "longway/fox" : "longway/bat");
  const width = (size * friend.width) / friend.height;
  c.save();
  c.translate(x, y);
  c.beginPath();
  c.ellipse(
    0,
    size * (fox ? 0.5 : 0.77),
    width * 0.44,
    size * 0.071,
    0,
    0,
    2 * Math.PI,
  );
  c.fillStyle = "#47241459";
  c.fill();
  if (waiting) cue(c, 0, 0, size * 0.74, time);
  c.translate(0, size * (0.5 + (fox ? 0 : Math.sin(time * 4) * 0.035)));
  if (fox) farTail(c, friend, width, size, time);
  c.drawImage(friend, -width / 2, -size, width, size);
  c.restore();
  if (won) coins(c, motion ? elapsed : 1, fox);
}

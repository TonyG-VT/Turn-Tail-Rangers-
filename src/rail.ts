// Distances are track units. Fixed ticks make a switch independent of frame rate.
export const routes = [
  {
    name: "Training Loop",
    sections: "LRL",
    to: "mine",
    speed: 160,
    art: "ride",
    tip: "Tap the left or right arrow to steer. Follow the crystals!",
  },
  {
    name: "Crystal Run",
    sections: "RLLR",
    to: "repair",
    speed: 205,
    art: "ride",
    tip: "Take the left track at the golden lantern to find a secret.",
  },
  {
    name: "Broken Junction",
    sections: "LRRLL",
    to: "yard",
    speed: 223,
    art: "ride",
    tip: "Follow the crystals. If a gate blocks your track, tap the glove to lift it.",
  },
  {
    name: "Inspector’s Chase",
    sections: "RLRRL",
    to: "yard",
    speed: 248,
    art: "ride",
    tip: "Clatter’s catching up! Grab the crystals and lift the gates before he gets here.",
  },
  {
    name: "Underground Express",
    sections: "LRLRRL",
    to: "river",
    speed: 260,
    art: "ride",
    tip: "Take the right track at the golden lantern. Your magnet can open the way into the vault.",
  },
  {
    name: "Final Delivery",
    sections: "RLLRLR",
    to: "forge",
    speed: 280,
    art: "ride",
    tip: "Follow the lights to the sorting machine. Use your magnet to pull the switches.",
  },
];
export type Rail = {
  id: number;
  gold?: boolean;
  section: number;
  pos: number;
  dir: number;
  offset: number;
  locked: boolean;
  turn: number;
  gems: number;
  bank: number;
  gate: boolean;
  vault: boolean;
  bonus: boolean;
  mistakes: number;
  boost: boolean;
  clock: number;
  slow: boolean;
  replay: boolean;
  last: string;
  delay: number;
  time: number;
  race: boolean;
  cleared: boolean;
  assist: boolean;
};
export function newRide(
  id: number,
  replay = false,
  assist = true,
  race = false,
): Rail {
  return {
    id,
    section: 0,
    pos: 0,
    dir: 0,
    offset: 0,
    locked: false,
    turn: 0,
    gems: 0,
    bank: 0,
    gate: false,
    vault: false,
    bonus: false,
    mistakes: 0,
    boost: false,
    clock: 0,
    slow: false,
    replay,
    last: "",
    delay: 0,
    time: 0,
    race,
    cleared: false,
    assist,
  };
}
export const pathLength = 1400;
export function goodSide(r: Rail) {
  return routes[r.id].sections[r.section] === "L" ? -1 : 1;
}
export function secretSide(r: Rail) {
  return r.id === 1 && r.section === 1
    ? -1
    : r.id === 4 && r.section === 2
      ? 1
      : 0;
}
export function resetFork(r: Rail) {
  Object.assign(r, {
    pos: 0,
    dir: 0,
    turn: 0,
    offset: 0,
    gate: false,
    locked: false,
    gems: r.bank,
    bonus: false,
  });
}
export function setDirection(r: Rail, dir: number) {
  if (!r.locked) r.dir = dir;
  else if (r.pos > 1060) r.turn = dir;
}
export function railStep(
  r: Rail,
  dt: number,
  brake: boolean,
  accelerate: boolean,
  magnet: boolean,
) {
  if (r.cleared) return;
  const profile = routes[r.id];
  r.time += dt;
  if (r.delay > 0) {
    r.delay -= dt;
    return;
  }
  const distance =
    dt *
    profile.speed *
    (brake ? 0.42 : accelerate ? 1.33 : 1) *
    (r.slow ? 0.65 : 1);
  const before = r.pos;
  r.pos += distance;
  r.clock += distance;
  if (!r.locked && r.pos >= 750) {
    r.locked = true;
    r.dir = r.dir || (r.assist ? goodSide(r) : 1);
    r.last = "";
  }
  const target =
    (r.locked ? r.dir : 0) *
    Math.sin(Math.PI * Math.max(0, Math.min(1, (r.pos - 750) / 650)));
  r.offset = target;
  for (let i = 0; i < 4; i++) {
    const at = 867 + i * 93;
    if (
      before < at &&
      r.pos >= at &&
      (r.dir === goodSide(r) || (magnet && i === 3))
    )
      r.gems++;
  }
  if (before < 1100 && r.pos >= 1100 && r.dir === secretSide(r)) {
    r.bonus = true;
    r.gems += 5;
    r.last = "Secret track! +5";
  }
  if (
    r.pos >= 1220 &&
    before < 1220 &&
    r.dir !== goodSide(r) &&
    !r.gate &&
    r.id >= 2 &&
    !r.bonus
  ) {
    r.mistakes++;
    r.last = "The gate caught us. Let’s try that turn again.";
    resetFork(r);
    r.delay = 1.4;
    return;
  }
  if (r.pos >= pathLength) {
    if (r.bonus) r.vault = true;
    r.bank = r.gems;
    r.section++;
    const buffered = r.turn;
    resetFork(r);
    r.dir = buffered;
    if (r.section === profile.sections.length) r.cleared = true;
  }
}
export function trackPosition(s: number) {
  return Math.sin(Math.PI * Math.max(0, Math.min(1, (s - 750) / 650)));
}
export function drawRide(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  r: Rail,
  art: (s: string) => HTMLImageElement,
  hero: string,
  pet: string,
  motion: boolean,
) {
  const c = ctx,
    scale = Math.min(w / 1024, h / 640),
    cy = h * 0.36,
    span = Math.min(w, h * 1.65);
  const draw = (key: string, x: number, y: number, z: number) => {
    const im = art(key);
    if (!im.naturalWidth) return;
    const width = (z * im.naturalWidth) / im.naturalHeight;
    c.drawImage(im, x - width / 2, y - z, width, z);
  };
  c.fillStyle = "#173456";
  c.fillRect(0, 0, w, h);
  const bg = art("ride");
  const center = w * 0.5 - r.offset * span * 0.07;
  if (bg.naturalWidth) {
    let size = Math.max(w * 1.16, (h * bg.naturalWidth) / bg.naturalHeight),
      height = (size * bg.naturalHeight) / bg.naturalWidth;
    c.drawImage(bg, center - size / 2, cy - height * 0.46, size, height);
  }
  const wash = c.createLinearGradient(0, 0, 0, h);
  wash.addColorStop(
    0,
    [
      "#106eaf15",
      "#5829b145",
      "#9c4b0044",
      "#7517405c",
      "#055e7f6d",
      "#aa450c57",
    ][r.id],
  );
  wash.addColorStop(1, "#14284200");
  c.fillStyle = wash;
  c.fillRect(0, 0, w, h);
  const glow = c.createLinearGradient(0, cy, 0, h);
  glow.addColorStop(0, "#16295000");
  glow.addColorStop(1, "#100d22cc");
  c.fillStyle = glow;
  c.fillRect(0, cy, w, h - cy);
  const point = (d: number, side: number, off = 0) => {
    const z = 260 / (d + 260),
      s = (r.pos + d + 1400) % 1400;
    return [
      w / 2 +
        span *
          ((trackPosition(s) * side - r.offset) * z * 0.32 +
            Math.sin(d * 0.003 + r.section) * 0.06 * (1 - z) +
            off * z),
      cy + (h - cy) * (0.95 * z - 0.125),
      z,
    ];
  };
  const line = (a: number[], b: number[], color: string, size: number) => {
    c.beginPath();
    c.moveTo(a[0], a[1]);
    c.lineTo(b[0], b[1]);
    c.strokeStyle = color;
    c.lineWidth = size;
    c.stroke();
  };
  c.lineCap = "round";
  for (let d = 1660; d >= -70; d -= 16) {
    const z = point(d, 0)[2];
    for (const side of [-1, 1]) {
      if (side === 1 && trackPosition((r.pos + d + 1400) % 1400) === 0)
        continue;

      if (
        Math.floor((d + r.clock) / 42) !== Math.floor((d + 16 + r.clock) / 42)
      ) {
        const a = point(d, side, -0.18),
          b = point(d, side, 0.18);
        line(a, b, "#301b29", Math.max(2, z * span * 0.034));
        line(a, b, "#995837", Math.max(1, z * span * 0.021));
        line(a, b, "#f7b160", Math.max(1, z * span * 0.004));
      }
      for (const off of [-0.111, 0.111]) {
        const a = point(d + 17, side, off),
          b = point(d - 1, side, off);
        line(a, b, "#14203a", Math.max(2, z * span * 0.029));
        line(a, b, "#829cc0", Math.max(1.4, z * span * 0.017));
        line(a, b, "#fff1ba", Math.max(0.9, z * span * 0.005));
      }
    }
  }
  for (let j = 11; j >= 0; j--) {
    const d = j * 146 + 145 - (r.clock % 146);
    for (const side of [-1, 1]) {
      const [x, y, z] = point(d, side, 0.48 * side);
      if (j % 2)
        draw(
          ["crystal", "crystal", "wheel", "lever", "crystal", "wheel"][r.id],
          x,
          y,
          span * 0.23 * z,
        );
      else {
        line([x, y], [x, y - z * h * 0.37], "#482a29", z * span * 0.042);
        c.shadowColor = "#ffb219";
        c.shadowBlur = 28 * z;
        c.fillStyle = "#ffe784";
        c.beginPath();
        c.arc(x, y - z * h * 0.37, 17 * z * scale, 0, Math.PI * 2);
        c.fill();
        c.shadowBlur = 0;
      }
    }
  }
  const good = goodSide(r);
  for (let i = 3; i >= 0; i--) {
    const d = 867 + i * 93 - r.pos;
    if (d > 0) {
      const [x, y, z] = point(d, good);
      draw("crystal", x, y - 9 * z, span * 0.14 * z);
    }
  }
  const side = secretSide(r);
  if (side && 1100 > r.pos) {
    const [x, y, z] = point(1100 - r.pos, side);
    draw("treasure", x, y, span * 0.23 * z);
  }
  if (!r.gate && r.id >= 2 && !side && 1220 > r.pos) {
    const [x, y, z] = point(1220 - r.pos, -good);
    draw("thorns", x, y, span * 0.17 * z);
  }
  const bob = motion ? Math.sin(r.clock * 0.06) * 2 : 0;
  const size = Math.min(w * 0.28, h * 0.32),
    cx = w * 0.5 + (r.dir || 0) * span * 0.03;
  draw(hero, cx - size * 0.19, h * 0.89 - size * 0.36 + bob, size * 0.9);
  draw(pet, cx + size * 0.37, h * 0.89 - size * 0.34 + bob, size * 0.55);
  c.save();
  if (r.gold) {
    c.shadowColor = "#ffce42";
    c.shadowBlur = 26;
  }
  draw("cart", cx, h * 0.91 + bob, size * 0.79);
  c.restore();
  if (r.id === 3 || r.race)
    draw(
      r.race ? "pip" : "clatter",
      w * 0.105,
      h * 0.68,
      size * (0.52 + 0.13 * Math.sin(r.clock * 0.002)),
    );
}

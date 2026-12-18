// Vite-only preview. The join supplies the clock, stage, sound, saves and rewards.
import "@fontsource/fredoka/latin-600.css";
import { createElement, KeyRound, LockKeyhole, RotateCcw } from "lucide";
import { drawRide, pathLength, routes } from "../src/rail";
import {
  advanceRide,
  rideInput,
  startRide,
  steeringCues,
  type Ride,
} from "../src/east/ride";
import { mountRideControls } from "../src/east/rideInput";

const params = new URLSearchParams(location.search);
const route = Number(params.get("route") ?? 4);
const motion = !matchMedia("(prefers-reduced-motion: reduce)").matches;
const canvas = document.querySelector("canvas")!;
const ctx = canvas.getContext("2d")!;
const controls = document.getElementById("controls")!;
const landing = document.getElementById("landing")!;
const art: Record<string, HTMLImageElement> = {};
const image = (key: string) => art[key];
const names = [
  "ride",
  "wheel",
  "lever",
  "crystal",
  "a8",
  "a9",
  "a10",
  "a11",
  "backfox",
  "cart",
  "glove",
  "clatter",
  "river",
  "vault",
  ...routes.map((r) => r.to),
];
await Promise.all(
  [...new Set(names)].map(async (key) => {
    const img = new Image();
    img.src = `/${key}.webp`;
    art[key] = img;
    await img.decode();
  }),
);

let ride: Ride;
let ui: ReturnType<typeof mountRideControls>;
let pending = 0;
let walk = 0;
let walking = false;
let cue: string[] = [];
function listen(ids = cue.length ? cue : steeringCues(ride.help)) {
  cue = ids;
  console.info("cue", ids.join(", "));
}

function begin(replay: boolean) {
  landing.hidden = true;
  walk = pending = 0;
  walking = false;
  ride = startRide({
    route,
    replay,
    magnet: route >= 2,
    help: true,
    slow: false,
  });
  // Optional saved approach for inspecting later forks without a live save.
  const section = Math.min(
    Number(params.get("fork")) || 0,
    routes[route].sections.length - 1,
  );
  if (!replay && section > 0)
    ride = advanceRide(
      ride,
      Math.ceil((section * pathLength * 60) / routes[route].speed) + 1,
    );
  cue = [
    ["row36.1", "row36.2", "row36.3"],
    [],
    ["row40.1"],
    ["row41.1"],
    ["row61.2"],
    [],
  ][route];
  ui = mountRideControls(
    controls,
    image,
    (input) => {
      ride = rideInput(ride, input);
      if (ride.detail.cues.length) listen(ride.detail.cues);
      ui.paint(ride);
    },
    listen,
  );
  ui.paint(ride);
}

function arrive() {
  ui.destroy();
  const express = route === 4;
  const key = express && ride.secret;
  if (key) listen(["row61.3"]);
  landing.innerHTML = `<output>${express ? createElement(key ? KeyRound : LockKeyhole).outerHTML : ""}
    <img src="${image("crystal").src}" alt="">${ride.bank}</output>
    <button data-x="replay">${createElement(RotateCcw).outerHTML}Ride again</button>
    ${key ? '<button data-x="vault">Open vault</button>' : ""}`;
  landing.hidden = false;
  landing
    .querySelector('[data-x="replay"]')!
    .addEventListener("click", () => begin(true));
  landing.querySelector('[data-x="vault"]')?.addEventListener("click", () => {
    walking = true;
    landing.hidden = true;
  });
}

// Stand-in for A/F's walk. The vault painting and rider animate on the same ticks.
function drawLanding(w: number, h: number) {
  const bg = image(walking ? "vault" : routes[route].to);
  const scale = Math.max(w / bg.width, h / bg.height);
  ctx.drawImage(
    bg,
    (w - bg.width * scale) / 2,
    (h - bg.height * scale) / 2,
    bg.width * scale,
    bg.height * scale,
  );
  const frame = walking && walk < 1 && motion ? Math.floor(walk * 24) % 4 : 0;
  const hero = image("a" + (8 + frame));
  const height = h * (0.24 - walk * 0.082);
  const width = (height * hero.width) / hero.height;
  ctx.drawImage(
    hero,
    w / 2 - width / 2,
    h * (0.76 - walk * 0.39) - height,
    width,
    height,
  );
}

let previous = performance.now();
function frame(now: number) {
  const w = innerWidth,
    h = innerHeight;
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  if (!document.hidden && !ride.detail.paused) {
    pending += Math.max(0, Math.min(now - previous, 65)) * 0.06;
    const ticks = Math.floor(pending);
    pending -= ticks;
    if (ride.arrival) {
      if (walking) walk = Math.min(1, walk + ticks / 150);
    } else if (ticks) {
      ride = advanceRide(ride, ticks);
      if (ride.detail.cues.length) listen(ride.detail.cues);
      if (ride.arrival) arrive();
      else ui.paint(ride);
    }
  }
  previous = now;
  if (ride.arrival) drawLanding(w, h);
  else drawRide(ctx, w, h, ride.detail.rail, image, "a8", "backfox", motion);
  requestAnimationFrame(frame);
}

begin(false);
Object.assign(window, { eastRide: () => structuredClone({ ride, cue, walk }) });
requestAnimationFrame(frame);

import type { Cue, EastCommand, EastLanes, EastState, Stamp } from "./contract";
import { stamp } from "./route";
import { firstLoads, loadItem } from "./loads";
import { animal, creekDefs } from "../reedsArt";
import { drawMap, mapMarks, mapPoint } from "../longwayMap";
import { portrait } from "../portraits";
import "./stage.css";

// Silent actions have no line. A can request them by name in cue.scene.
// A spoken cue wins over the stop because the route may already have advanced.
export const scenes = [
  // shot, stop, background, speech IDs
  ["arrival", 0, "east", "row33.1"],
  ["brake", 1, "east", "row33.2"],
  ["stopped", 1, "east"],
  ["traffic", 2, "east", "row34.1", "row34.2"],
  ["tess", 2, "east", "row34.3", "row34.4"],
  ["ticket", 3, "station", "row35.1", "row35.2"],
  ["capacity", 3, "station", "row35.3"],
  ["powered", 3, "station"],
  ["siding", 3, "mine", "row62.1", "row62.2", "row62.3", "row62.5", "row62.6"],
  ["retreat", 3, "mine", "row62.4"],
  ["missing", 3, "hall", "row63.1"],
  ["found", 3, "station", "row63.2"],
  ["misrouted", 3, "hall", "row64.1", "row64.2"],
  ["deliveries", 3, "station", "row64.3"],
  ["growth", 3, "hall", "row68.1", "row68.2", "row68.3"],
  ["training", 4, "ride", "row36.1", "row36.2", "row36.3"],
  ["cavern", 5, "mine", "row37.1"],
  ["theft", 6, "mine", "row37.3", "row37.4"],
  ["crystal-run", 6, "ride", "row61.1"],
  ["family", 7, "repair", "row38.1"],
  ["stuck", 8, "repair", "row38.2"],
  ["open", 9, "repair"],
  ["returned", 9, "repair", "row38.4"],
  ["joined", 9, "repair", "row38.5"],
  ["magnet", 10, "repair", "row39.0", "row39.1"],
  ["switch", 11, "repair", "row39.2"],
  ["aligned", 11, "repair"],
  ["junction", 12, "ride", "row40.1", "row60.1", "row60.2"],
  ["yard", 13, "yard", "row40.2", "row40.3"],
  ["chase", 14, "ride", "row41.1"],
  ["clatter", 15, "yard", "row42.1", "row69.2", "row69.3"],
  ["bounce", 15, "yard", "row69.1"],
  ["stripped", 15, "yard"],
  ["launch", 15, "yard"],
  ["rush", 15, "yard", "row70.1"],
  ["lining", 15, "yard", "row42.3", "row42.4", "row42.5", "row66.1"],
  ["express", 16, "yard", "row43.1", "row61.2"],
  ["fork", 17, "ride"],
  ["vault-door", 17, "river", "row61.3", "row61.4"],
  ["vault", 17, "vault", "row61.5"],
  ["treasure", 17, "vault", "row61.6"],
  ["return", 17, "river"],
  ["landing", 18, "river", "row45.1", "row45.2"],
  ["handle", 19, "river", "row45.4"],
  ["lift", 19, "river"],
  ["rescued", 19, "river"],
  ["order", 20, "river", "row46.1", "row46.2"],
  ["shipment", 20, "river"],
  ["delivery", 21, "ride"],
  ["foreman", 22, "forge", "row47.1", "row47.4", "row69.4", "row69.5"],
  ["strike", 22, "forge", "row47.2"],
  ["mend", 22, "forge", "row47.3"],
  ["exposed", 22, "forge", "row69.6"],
  ["incoming", 22, "forge", "row48.1", "row70.2"],
  ["reverse", 22, "forge", "row70.3"],
  ["guard", 22, "forge"],
  ["controls", 23, "forge", "row48.2", "row49.1"],
  ["shutoff", 23, "forge"],
  ["clear", 23, "forest", "row49.2"],
  ["home", 24, "east", "row49.3"],
  ["pass", 24, "forest", "row49.4"],
  ["map", 24, "forest", "row49.5"],
  ["whistle", 25, "forest", "row49.6"],
  ["follow", 26, "forest"],
] as const;

type Shot = (typeof scenes)[number][0];
const shots = new Map(scenes.map(s => [s[0], s] as const));
const lines = new Map<string, Shot>();
for (const [name, , , ...ids] of scenes) for (const id of ids) lines.set(id, name);
const rides: Shot[] = ["training", "crystal-run", "junction", "chase", "fork", "delivery"];
const stops: Shot[] = [
  "arrival", "brake", "traffic", "ticket", "training", "cavern", "theft",
  "family", "stuck", "open", "magnet", "switch", "junction", "yard", "chase",
  "clatter", "express", "fork", "landing", "handle", "order", "delivery",
  "foreman", "controls", "pass", "whistle", "follow",
];

export function shotFor(state: EastState, cue: Cue): Shot {
  const line = lines.get(cue.id) ?? lines.get(cue.id.replace(/b$/, ""));
  if (line) return line;
  const explicit = shots.get(cue.scene as Shot);
  if (explicit) return explicit[0];
  if (state.phase === "ride" && state.ride) return rides[state.ride.route] ?? "training";
  if (state.fight?.encounter === "wild")
    return ["escaped", "won", "repaired"].includes(state.fight.outcome) ? "retreat" : "siding";
  if (state.fight?.encounter === "foreman") {
    if (state.fight.signal === "guard") return "reverse";
    if (state.fight.signal === "reverse") return "incoming";
    if (state.fight.exposed.includes("core") || state.fight.exposed.includes("main")) return "exposed";
  }
  if (state.map === "vault") return state.gear.trim ? "treasure" : "vault";
  return stops[state.stop] ?? "follow";
}

export function finished(token: Stamp, cueId: string): EastCommand {
  return { ...token, type: "finished", cueId };
}

type Point = { x: number; y: number };
type View = { width: number; height: number };
type Sprite = Point & {
  key: string; actor: string; width: number; height: number;
  angle: number; flip: boolean; shadow: boolean; glow: boolean;
};
type Frame = {
  shot: Shot; place: string; sprites: Sprite[]; contacts: Cue["contacts"];
  scale: number; top: number; pan: number; time: number;
};
const clamp = (n: number) => Math.max(0, Math.min(1, n));
const smooth = (n: number) => clamp(n) ** 2 * (3 - 2 * clamp(n));
const starters = ["fox", "bat", "turtle"];
const friends = [...starters, "bun", "swimmer", "claw", "pup"];
const props = "dad miner-teal miner-gold crab-blue crab-red crawler ride-ranger ride-pup ride-claw ride-fox ride-turtle ride-bat body fist wrench core plate magnet brake shutoff key pass order lining trim switch lantern tub gate lift belt rail fork otto-worried tess-worried".split(" ");
const prop = (key: string) => props.includes(key) ? "east/" + key : key;

// One drawing grid for both shapes. Coordinates are sole positions on this
// grid. Returned contacts are fractions of the entire viewport, including sky.
export function stageFrame(
  state: EastState, cue: Cue, view: View, elapsed: number, reduced = false, skin = 0,
): Frame {
  const shot = shotFor(state, cue);
  const place = shots.get(shot)![2];
  const scale = Math.min(view.width / 1000, view.height / 625);
  const topRatio = place === "ride" && view.height > view.width ? .56 : .43;
  const top = (view.height / scale - 625) * topRatio;
  const left = (view.width / scale - 1000) / 2;
  const sprites: Sprite[] = [];
  const contacts: Cue["contacts"] = {};
  const t = reduced ? 2600 : Math.max(0, elapsed);
  const ease = (from: number, duration: number) => smooth((t - from) / duration);
  const travel = ease(120, 1300);
  const pulse = reduced ? 0 : Math.sin(t / 290);
  // Legs move only while he's going somewhere, never on the spot.
  const walking = Number(travel > 0 && travel < 1);
  const is = (...names: Shot[]) => names.includes(shot);
  const load = state.phase === "load";
  const frame = { shot, place, sprites, contacts, scale, top, time: t, pan: 0 };
  // C owns the whole foreground, including all quantities, during a question.
  if (load) return frame;
  function point(id: string, x: number, y: number) {
    const p = cue.contacts[id];
    if (p && p.x >= 0 && p.x <= 1 && p.y >= 0 && p.y <= 1) {
      x = p.x * view.width / scale - left;
      y = p.y * view.height / scale - top;
    }
    contacts[id] = { x: (x + left) * scale / view.width, y: (y + top) * scale / view.height };
    return { x, y };
  }
  function add(key: string, x: number, y: number, width: number, height = width,
    actor = key, angle = 0, flip = false, shadow = false, glow = false) {
    sprites.push({key: prop(key), actor, x, y, width, height, angle, flip, shadow, glow});
  }
  const actor = (id: string, x: number, y: number, h: number, flip = false, key = id) => {
    const p = point(id, x, y);
    const fly = ["bird", "bat"].includes(id);
    add(key, p.x, p.y + (fly ? pulse * 4 : 0), h * 1.22, h, id, 0, flip, !fly);
  };
  // Once Copperclaw joins he's in every scene, the same as on the walks in between.
  const joined = state.roster.includes("claw") ? ["claw"] : [];
  const chosen = [...new Set([state.active, ...joined, state.waiting, ...cue.actors, "pup"])]
    .filter(k => friends.includes(k));
  const companions = [...chosen.filter(k => k !== "pup").slice(0, 2), "pup"];
  const grown = (id: string) => starters.includes(id) && state.grown.includes(id);
  const animalKey = (id: string) => grown(id) ? "longway/" + id : id;
  const hero = "hab"[skin] || "h";
  function party(x = 330, floor = 418, moving = 0, omit: string[] = [], spots?: [number, number][]) {
    const step = moving && !reduced ? Math.floor(t / 135) % 4 : 0;
    actor("ranger", x, floor, 174, false, hero + (4 + step));
    const group = companions.filter(k => !omit.includes(k));
    const offsets = x > 580 ? [155, 73, 210] : [161, 73, 252];
    // The river bank is close behind the front row at Eastbank, so nobody stands past its fence.
    const steps = place === "east" ? [12, 34, 26] : [20, 60, 40];
    // The bat flies low where people are standing behind, so he never covers anybody.
    const air = is("landing", "handle", "lift", "rescued", "home") ? 24 : 93;
    group.forEach((id, i) => {
      const h = id === "pup" ? 90 : grown(id) ? 135 : id === "claw" ? 88 : 103;
      const [dx, dy] = spots?.[i] ?? [-offsets[i], steps[i]];
      actor(id, x + dx, floor + dy - (id === "bat" ? air : 0), h, false, animalKey(id));
    });
  }
  function track(x: number, y: number, w: number, angle = 0, id = "rail") {
    // Project the overhead ties onto the floor. y is the near running
    // surface, 64% of the way down the source painting, at wheel contact.
    const height = (w / Math.ceil(w / 520)) * (172 / 662) * .38;
    add("rail", x, y + height * .36, w, height, id, angle);
  }
  function cart(x: number, y: number, w: number, distance = 0, kind: "empty" | "ride" | "full" | "spare" | "fitted" = "empty", slope = 0) {
    const r = w * .105;
    const rim = y - w * .535;
    const loaded = kind === "ride" || kind === "fitted";
    if (kind === "ride" && (state.gear.lining || state.gear.padding))
      add("lining", x, rim + .3 * w, w * .72, .3 * w);
    if (kind === "ride") {
      const riders = ["ranger", ...companions];
      riders.forEach((id, i) => {
        const key = id === "ranger" && skin ? hero + 4 :
          id === "ranger" || id === "claw" || id === "pup" || grown(id) ? "ride-" + id : animalKey(id);
        const px = x + w * (.28 - .57 * i / (riders.length - 1));
        const small = id === "claw" && riders.length > 3;
        const size = i === 0 ? .38 : small ? .19 : .285;
        add(key, px, rim + w * .055, size * w, size * w, id);
      });
    }
    if (kind === "full")
      for (let i = 0; i < 10; i++) add("crystal", x + (i % 5 - 2) * w * .15,
        rim + (.025 - Math.floor(i / 5) * .145) * w, .15 * w, .15 * w);
    add("tub", x, y - w * .15, w, .39 * w, "cart", slope, false, true);
    if (loaded && state.gear.trim) add("trim", x, y - .22 * w, w * .66, w * .22);
    for (const side of [-1, 1]) if (side < 0 || kind !== "spare")
      add("wheel", x + side * w * .295, y + side * w * .295 * slope, r * 2, r * 2, "wheel", distance / r);
  }
  function lever(id: string, x: number, y: number, pull: number, key = "brake") {
    const base = point(id, x, y);
    const a = .32 - pull * .86;
    // Rotate around the fixed brass foot; the ranger stands beside the lever (no loose floating glove).
    // The red ball ends at the ranger's chest, in his hand, and never over his face.
    const size = key === "brake" ? 88 : 116, length = key === "brake" ? 73 : 81;
    const hx = base.x + Math.sin(a) * length, hy = base.y - Math.cos(a) * length;
    add(key, base.x, base.y, size, size, id, a, false, false, true);
    point(id + "-knob", hx, hy);
  }
  // Exact near-rail pixel coordinates measured on east.webp (1536x1024), projected through
  // paint()'s cover-crop so both wheels touch the painted rails in both 1280x800 and 768x1024.
  const eastBgZoom = Math.max(view.width / 1536, view.height / 1024);
  const eastBgOx = (view.width - 1536 * eastBgZoom) * .5;
  const eastBgOy = (view.height - 1024 * eastBgZoom) * .43;
  const eastBgCurve: [number, number][] = [
    [1380, 335], [1300, 385], [1200, 422], [1100, 434], [1000, 445],
    [900, 460], [800, 478], [700, 502], [600, 538], [530, 582],
    [505, 635], [530, 695], [580, 775], [620, 850],
  ];
  function eastRailAt(u: number) {
    const pos = clamp(u) * (eastBgCurve.length - 1);
    const i = Math.min(eastBgCurve.length - 2, Math.floor(pos));
    const f = pos - i;
    const [ax, ay] = eastBgCurve[i], [bx, by] = eastBgCurve[i + 1];
    const proj = (px: number, py: number): [number, number] => [
      (eastBgOx + px * eastBgZoom) / scale - left,
      (eastBgOy + py * eastBgZoom) / scale - top,
    ];
    const [x, y] = proj(ax + (bx - ax) * f, ay + (by - ay) * f);
    const [x0, y0] = proj(ax, ay), [x1, y1] = proj(bx, by);
    const w = (74 + 92 * clamp(u)) * (eastBgZoom / scale) * (1536 / 1000);
    const dx = x1 - x0, dy = y1 - y0;
    const slope = Math.abs(dx) > 4 ? Math.max(-0.28, Math.min(0.28, dy / dx)) : 0;
    return { x, y, w, slope };
  }

  if (is("arrival", "brake", "stopped")) {
    // LEAD-NOTES #11, #22, #23, #25: cart wheels sit on east.webp's painted railway;
    // worried Otto points left on arrival/brake; ranger stands right beside brake lever facing it.
    const end = shot === "stopped", pull = end ? ease(0, 650) : 0;
    const u = end ? 0.56 + 0.14 * ease(0, 760) : shot === "brake" ? 0.56 : 0.18 + 0.38 * ease(260, 1540);
    const cpos = eastRailAt(u);
    cart(cpos.x, cpos.y, cpos.w, u * 620, "empty", cpos.slope);
    actor("otto", 860, 436, 173, end, end ? "otto" : "otto-worried");
    party(612, 436);
    lever("brake", 676, 442, pull);
    if (shot === "arrival") add("ending/train", 215 - 320 * ease(320, 960), 478, 560, 248);
  } else if (is("traffic", "tess")) {
    // Empty carts follow east.webp's same painted railway; party stands cleanly off the rails.
    // Worried Otto and worried Tess for traffic & dad-stuck lines (LEAD-NOTES #30, #31).
    for (let i = 0; i < 3; i++) {
      const u = 0.06 + ((i / 3 + t * 0.00022) % 1) * 0.66;
      const cpos = eastRailAt(u);
      cart(cpos.x, cpos.y, cpos.w, u * 620, "empty", cpos.slope);
    }
    actor("otto", 768, 436, 173, false, "otto-worried");
    actor("tess", 884, 442, 184, true, "tess-worried");
    party(628 + (shot === "tess" ? 26 * travel : 0), 436, shot === "tess" ? 1 : 0);
  } else if (is("ticket", "capacity", "powered", "cavern", "express", "missing", "found", "misrouted", "deliveries", "growth")) {
    const host = is("cavern", "missing", "found") ? "tess" : is("misrouted", "deliveries") ? "mara" : "otto";
    if (shot !== "growth") actor(host, 830, 344, 177, true);
    if (!is("growth", "missing", "misrouted")) {
      cart(617, 448, 254, 0, is("capacity", "powered", "cavern", "express", "found") ? "full" : "fitted");
    }
    if (shot === "cavern") {
      // Show 3 loose crystals beside the full cart of 10 (A04 = 13).
      for (let i = 0; i < 3; i++) add("crystal", 764 + i * 38, 448, 40, 40);
    }
    if (shot === "capacity") {
      // A low platform beside the cart: three planks up the front and a wider one on top.
      for (let i = 0; i < 3; i++) add("ending/boards", 846, 452 - i * 11.5, 158, 13);
      add("ending/boards", 846, 417.5, 184, 15);
      // Two spares, never one: the question that follows asks for eleven.
      if (cue.id === "row35.3b")
        for (const x of [818, 872]) add("crystal", x, 409, 42, 42, "crystal", 0, false, false, true);
    }
    if (shot === "powered") add("core", 617, 406, 78, 78, "power", 0, false, false, true);
    if (shot === "found") add("berry", 772, 304, 52 + 2 * pulse);
    if (shot === "growth") {
      const id = ["turtle", "fox", "bat"][Number(cue.id.split(".")[1]) - 1] ?? state.active;
      if (starters.includes(id)) actor(id, 682, 417, 172 + 52 * travel, true, animalKey(id));
      party(333, 418, 0, [id]);
    } else party();
  } else if (is("siding", "retreat")) {
    const away = shot === "retreat" ? travel : 0;
    const repaired = shot === "retreat" && state.fight?.outcome === "repaired";
    const tug = repaired ? 0 : (1 - away) * (.65 + pulse * .35);
    track(534 + 21 * tug, 413 - tug * 20, 285, -.18 * tug);
    if (repaired) cart(486 + 72 * travel, 413, 180, 72 * travel, "full");
    // Its paws touch the loose rail end in siding. In retreat it scurries right out of the picture.
    actor("crawler", 686 + away * 470, 414, 172, !away);
    party();
  } else if (place === "ride") {
    frame.pan = travel;
    const d = reduced ? 0 : t * .36;
    const x = 388 + 176 * travel;
    const split = is("training", "crystal-run", "fork");
    const end = split ? 688 : 1050;
    track((end - 80) / 2, 434, end + 80, 0, "moving-track");
    if (split) {
      add("fork", 870, 457, 364, 68);
      if (shot !== "training") add("lantern", 750, 322, 71, 105, "lantern", 0, false, false, true);
      if (shot === "fork") add("key", 910, 306 + pulse * 4, 72, 97, "key", .54, false, false, true);
      for (let i = 0; i < 3; i++) add("crystal", 798 + i * 69, 405 - 8 * i, 53);
      if (shot === "crystal-run") actor("claw", 846, 424, 92);
    }
    if (shot === "junction") {
      add("gate", 811, 454 - 135 * travel, 292, 170);
      add("glove", 610, 290, 87);
      add("magnet", 647, 264, 64, 64, "magnet", 1.04, false, false, true);
    }
    if (shot === "chase") actor("clatter", x - 271, 435, 169);
    cart(x, 434, 363, d + x, "ride");
  } else if (is("theft", "family", "stuck", "open", "returned", "joined")) {
    const theft = shot === "theft", open = is("returned", "joined") ? 1 : shot === "open" ? ease(130, 700) : 0;
    const run = is("returned", "joined") ? 1 : shot === "open" ? ease(850, 800) : 0;
    const roll = shot === "returned" ? travel : shot === "joined" ? 1 : 0;
    const x = theft ? 682 + travel * 186 : 617 - roll * 32;
    if (theft) {
      actor("tess", 392, 310, 150, false, "tess-worried");
      // Tilt the wheel-less right corner down onto the floor (LEAD-NOTES #24).
      cart(526, 456, 230, 0, "spare", 0.14);
    } else {
      actor("crab-blue", 746 - run * 58, 412 + run * 26, 78, true);
      actor("crab-red", 848 - run * 53, 410 + run * 28, 83, true);
      // It lifts right out of the picture, so it never hangs over the workshop.
      add("gate", 790, 432 - open * (442 + top), 342, 196);
      if (!is("returned", "joined")) lever("gate", 432, 442, open);
    }
    party(is("stuck", "open") ? 368 : 337, 434, 0, ["claw"]);
    actor("claw", x, 434, 118, !theft);
    if (is("theft", "returned", "joined")) {
      const wheelX = theft ? 604 + travel * 186 : 529 - roll * 110;
      const wheelSize = theft ? 48 : 85;
      add("wheel", wheelX, 454, wheelSize, wheelSize, "spare-wheel", (wheelX - 594) / (theft ? 24 : 42.5), false, true);
    }
  } else if (is("magnet", "switch", "aligned")) {
    const pull = shot === "aligned" ? travel : 0;
    actor("mara", 772, 312, 155, true);
    track(565, 424, 185);
    track(750 + 55 * (1 - pull), 424, 185, 0, "swing");
    const target = point("switch", 672 - 36 * pull, 404);
    add("switch", target.x, target.y, 126, 120, "switch", -.3 * pull);
    party(331);
    if (shot === "magnet") add("wheel", 792, 462, 92);
    // On the ranger's gold glove, from the moment Mara says she put it there.
    if (cue.id !== "row39.0") add("magnet", 322, 389, 40, 40, "magnet", .3, false, false, true);
  } else if (is("yard", "clatter", "bounce", "stripped", "launch", "rush", "lining")) {
    const strip = shot === "stripped" ? travel : 0;
    const hit = shot === "rush" ? 208 * Math.sin(Math.PI * travel) : 0;
    const send = shot === "launch" ? ease(190, 700) : 0;
    const foe = shot === "yard" ? 463 + 340 * travel : 784 - hit + send * 68;
    if (shot !== "lining") {
      actor("clatter", foe, 444, 244, shot !== "yard");
      if ((!is("rush", "yard", "launch") && (state.fight?.parts.plate ?? 2) > 0) || shot === "stripped") {
        const target = point("plate", foe - 43 - 245 * strip, 386 + 52 * strip);
        add("plate", target.x, target.y, 112, 101, "plate", -1.2 * strip, false, false, !strip);
      }
    }
    if (shot === "yard") cart(685 + travel * 424, 444, 192, travel * 424);
    else if (shot === "lining") {
      // Seat the quilted lining tucked cleanly inside the cart rim.
      const w = 268, y = 444, rim = y - w * .535;
      add("lining", 732, rim + .31 * w, w * .7, .28 * w, "prize", 0, false, false, true);
      cart(732, y, w, 0, "empty");
    } else {
      const bounce = shot === "bounce" ? Math.sin(Math.PI * travel) : 0;
      if (shot === "launch") cart(493 + 219 * send, 444, 166, 219 * send, "full");
      else if (shot !== "rush") cart(493 + bounce * 125, 444, 166, bounce * 125, "empty", -0.13 * bounce);
      if (shot === "rush") add("shield", 465, 437, 119, 119, "block", 0, false, false, true);
      // Keep Copperclaw grounded on the wooden floor beside the child.
      actor("claw", 426 + 206 * strip + 60 * Math.sin(Math.PI * strip), 434 - 28 * Math.sin(Math.PI * strip), 108);
    }
    party(316, 436, 0, is("yard", "lining") ? [] : ["claw"]);
  } else if (is("vault-door", "vault", "treasure", "return")) {
    const px = 372 + (shot === "return" ? 210 * (1 - travel) : 142 * travel);
    if (is("vault", "treasure")) {
      const open = shot === "treasure" || t > 380;
      actor("chest", 754, 420, open ? 193 : 158, false, open ? "treasure" : "chest");
      // It comes up out of the open chest.
      if (shot === "vault" && !state.gear.trim && open)
        add("trim", 754, 330 - 22 * ease(380, 700), 170, 65, "trim", 0, false, false, true);
    } else {
      if (shot === "return") cart(791, 434, 211, 0, "empty");
    }
    party(px, 428, walking);
    // In his gold glove, held by the ring.
    if (shot === "vault-door" && cue.id !== "row61.4")
      add("key", px + 38, 347, 52, 59, "key", -1.97, false, false, true);
  } else if (is("landing", "handle", "lift", "rescued", "order", "shipment")) {
    const pull = shot === "lift" ? ease(0, 480) : shot === "rescued" ? 1 : 0;
    const rise = shot === "lift" ? ease(410, 1050) : shot === "rescued" ? 1 : 0;
    const step = shot === "rescued" ? travel : 0;
    const y = 468 - 156 * rise;
    if (is("order", "shipment")) {
      cart(702, 449, 263, 0, shot === "shipment" ? "full" : "empty");
      if (shot === "order") add("order", 567, 317, 170, 174, "order", -.09, false, false, true);
    } else {
      if (step) cart(960 - 375 * step, 439, 195, -375 * step);
      add("lift", 761, y, 411, 237, "lift", 0, false, true);
      // They walk off onto the stones, Dad next to Tess, and turn to face her.
      for (const [id, from, to] of [["miner-teal", 657, 78], ["miner-gold", 867, 170], ["dad", 762, 264]] as const)
        actor(id, from + (to - from) * step, y - 47 + 70 * step, id === "dad" ? 147 : 127, step < 1);
      // Ranger stands right beside the lift handle facing it (LEAD-NOTES #22).
      lever("handle", 542, 452, pull);
    }
    // She's beside the ranger, never behind his hat.
    actor("tess", is("order", "shipment") ? 846 : shot === "landing" ? 214 : 362,
      shot === "landing" ? 324 : 312, 155, is("order", "shipment"));
    party(is("handle", "lift", "rescued") ? 474 : 334, 436);
  } else if (shot === "clear") {
    // Open sunlit way to the woods, with no carts in it.
    party(364, 434);
  } else if (place === "forge") {
    const controls = is("controls", "shutoff");
    const belt = is("incoming", "reverse", "guard");
    const reverse = is("reverse", "guard");
    const down = shot === "shutoff" ? ease(0, 520) : 0;
    const block = shot === "guard" ? ease(480, 780) : 0;
    const incoming = shot === "guard" ? ease(0, 480) : 0;
    const beltX = 668, beltY = 470;
    add("belt", beltX, beltY, 522, 119);
    const beltD = (reverse ? 1 : -1) * .139 * Math.min(t, shot === "shutoff" ? 520 : t);
    for (const x of [455, 881]) add("wheel", x, 461, 82, 82, "roller", -beltD / 41);
    if (controls) {
      const d = shot === "shutoff" ? 978 * ease(100, 1390) : t * .22 % 400;
      cart(729 + d, 362, 173, d);
      lever("shutoff", 392, 418, down, "shutoff");
    } else {
      const parts = state.fight?.parts;
      const failed = is("exposed", "incoming", "reverse", "guard");
      const leftUp = (parts?.left ?? (failed ? 0 : 5)) > 0;
      const rightUp = (parts?.right ?? 5) > 0;
      const core = !leftUp || !rightUp || state.fight?.exposed.includes("core") || state.fight?.exposed.includes("main");
      const swing = Math.sin(Math.PI * travel);
      const x = 751 + 43 * Math.sin(Math.PI * block);
      const hit = shot === "strike" ? swing : 0;
      const mend = shot === "mend" ? swing : 0;
      const body = point("foreman", x, 364);
      add("body", body.x, body.y, 251, 270, "foreman", 0, false, true);
      if (leftUp) {
        const arm = point("left", x - 120 - hit * 104, 352 - hit * 16);
        add("fist", arm.x, arm.y, 132, 196, "left", -.87 * hit, false, false, shot === "strike");
      }
      if (rightUp) {
        const arm = point("right", x + 112 - mend * 37, 343 + 15 * mend);
        add("wrench", arm.x, arm.y, 160, 176, "right", -.35 * mend, false, false, shot === "mend");
      }
      const target = point("core", x + 15, 272);
      const covered = !core || (parts?.plate ?? 0) > 0;
      add(covered ? "plate" : "core", target.x, target.y, 104, 94, "core", 0, false, false, !covered);
      if (belt) {
        lever("reverse", 440, 416, reverse ? 1 : 0);
        const distance = shot === "incoming"
          ? -172 * travel
          : shot === "reverse"
            ? -172 + 148 * travel
            : -172 - incoming * 80 + block * 228;
        cart(760 + distance, 360, 151, distance, "empty");
        if (shot === "guard") add("shield", 409, 374, 115, 125, "guard", 0, false, false, incoming > 0);
      }
    }
    party(belt ? 372 : 326, 417);
  } else if (shot === "home") {
    // Everyone's on the stones, clear of the rails, with Tess beside her dad.
    actor("miner-teal", 456, 340, 130);
    actor("miner-gold", 541, 345, 133);
    actor("dad", 733, 364, 194, true);
    actor("tess", 846, 382, 157, true);
    party(614, 432, 0, [], [[-152, 10], [-70, 34], [94, 30]]);
  } else if (shot === "pass") {
    actor("tess", 736, 415, 185, true);
    // She holds it up by its corner.
    add("pass", 641, 340 - 16 * travel, 122, 83, "pass", -.12, false, false, true);
    party(366);
  } else if (shot === "map") {
    add("map", 500, 492, 558, 419);
  } else {
    const go = shot === "follow" ? travel : 0;
    actor("tess", 579 - 198 * go, 321, 153, true);
    actor("bird", 776 + 108 * go, 226 - 80 * go, 120, !go);
    party(356 + 345 * go, 427, go && walking);
  }
  return frame;
}

const art = new Map<string, HTMLImageElement>();
let loading: Promise<void> | undefined;
export function prepareStage(): Promise<void> {
  if (loading) return loading;
  const keys = new Set([
    ...scenes.map(s => s[2]), ...props.map(prop), ...friends,
    ...starters.map(k => "longway/" + k),
    ...Array.from("hab").flatMap(k => [4, 5, 6, 7, 8].map(n => k + n)),
    "ending/train", "ending/boards", "ending/cliff", "opening/watch", "village",
    "tess", "otto", "mara", "wheel", "crystal", "clatter", "foreman", "cart", "shield",
    "berry", "bird", "chest", "treasure", "glove", "token16",
    "backfox", "backturtle", "backbat", "backpup", "backbun",
  ]);
  loading = Promise.all([...keys].map(async key => {
    const pic = new Image();
    if (key === "swimmer") {
      const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="244" height="215">' +
        creekDefs() + animal("swimmer") + "</svg>";
      pic.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
    } else pic.src = portrait(key);
    await pic.decode();
    art.set(key, pic);
  })).then(() => {}).catch(error => {
    loading = undefined;
    throw error;
  });
  return loading;
}

// A owns drawEastMap at the join. Preview the same first bend on B10's page.
function previewMap(c: CanvasRenderingContext2D, elapsed: number, motion: boolean,
  picture: (key: string) => HTMLImageElement) {
  const mark = 1 + (motion ? smooth(elapsed / 1600) : 1);
  const last = mapMarks.length - 1;
  drawMap(c, mark / last, mark * 440, "road", picture);
  c.fillStyle = "#ffe691";
  for (let step = 0; step < 5 && 1.17 + step / 5 < mark; step++) {
    const p = mapPoint((1 + step / 5) / last);
    const x = p.x + (step % 2 ? 5 : -5);
    for (const [dx,dy,r] of [[0,2,4],[-4,-3,1.6],[0,-5,1.6],[4,-3,1.6]]) {
      c.beginPath();
      c.arc(x + dx, p.y + dy, r, 0, 2 * Math.PI);
      c.fill();
    }
  }
}

function paint(c: CanvasRenderingContext2D, frame: Frame, view: View, sharp: number, motion: boolean,
  map = previewMap) {
  const { width, height } = view;
  const { scale, top, pan, time } = frame;
  const back = art.get(frame.place)!;
  const zoom = Math.max(width / back.width, height / back.height) * (1 + .065 * pan);
  const w = back.width * zoom, h = back.height * zoom;
  c.drawImage(back, (width - w) * .5, (height - h) * .43, w, h);
  c.save();
  const shade = c.createLinearGradient(0, 0, 0, height);
  shade.addColorStop(0, "#1810371c");
  shade.addColorStop(.59, "#140b321c");
  shade.addColorStop(1, "#160d35a3");
  c.fillStyle = shade;
  c.fillRect(0, 0, width, height);
  c.translate((width - scale * 1000) / 2, scale * top);
  c.scale(scale, scale);
  for (const s of frame.sprites) {
    c.save();
    c.translate(s.x, s.y);
    if (s.key === "map") {
      c.translate(-s.width / 2, -s.height);
      c.scale(s.width / 800, s.height / 600);
      map(c, time, motion, k => art.get(k)!);
      c.restore();
      continue;
    }
    const picture = art.get(s.key)!;
    if (s.key === "east/rail") {
      const span = s.width / Math.ceil(s.width / 520);
      const pivot = s.actor === "swing" ? -span / 2 : 0;
      c.translate(pivot, -s.height * .36);
      c.rotate(s.angle);
      c.translate(-s.width / 2 - pivot, -s.height * .64);
      c.beginPath();
      c.rect(0, 0, s.width, s.height);
      c.clip();
      // Adjacent sections butt end to end, with the ties moving under the
      // cart at the same rate as the wheel circumference.
      const offset = s.actor === "moving-track" ? (time * .36) % span : 0;
      for (let x = -offset; x < s.width; x += span)
        c.drawImage(picture, x, 0, span, s.height);
      c.restore();
      continue;
    }
    const ratio = Math.min(s.width / picture.width, s.height / picture.height);
    if (s.key === "east/order") {
      c.rotate(s.angle);
      c.shadowColor = "#fff69b";
      c.shadowBlur = 15 * scale * sharp;
      const pw = picture.width * ratio, ph = picture.height * ratio;
      c.drawImage(picture, -pw / 2, -ph, pw, ph);
      c.shadowBlur = 0;
      const gem = art.get("crystal")!, gw = pw * .27;
      c.drawImage(gem, -pw * .33, -ph * .72, gw, gw * gem.height / gem.width);
      c.fillStyle = "#43291a";
      c.font = `${ph * .34}px Ranger`;
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText(String(loadItem(firstLoads[20]).total), pw * .13, -ph * .57);
      c.restore();
      continue;
    }
    const sw = s.key === "east/fork" ? s.width : picture.width * ratio;
    const sh = picture.height * ratio;
    if (s.shadow) {
      c.fillStyle = "#2a122b60";
      c.beginPath();
      c.ellipse(0, 0, sw * .47, Math.min(12, sh * .078), 0, 0, Math.PI * 2);
      c.fill();
    }
    // Wheels turn about their axle, the rail and the arms about one end.
    const pivot = s.actor === "wheel" || s.actor === "roller" || s.actor === "spare-wheel";
    const oy = pivot ? -sh / 2 : ["left", "right"].includes(s.actor) ? -sh * .76 : 0;
    c.translate(0, oy);
    c.rotate(s.angle);
    c.translate(0, -oy);
    if (s.flip) c.scale(-1, 1);
    if (s.glow) {
      c.shadowColor = "#fff69b";
      c.shadowBlur = (15 + 4 * Math.sin(time / 196)) * scale * sharp;
    }
    c.drawImage(picture, -sw / 2, -sh, sw, sh);
    c.restore();
  }
  c.restore();
}

export type StageOptions = {
  root?: HTMLElement;
  skin?: number;
  reduced?: boolean;
  drawEastMap?: typeof previewMap;
  sayCue?: EastLanes["sayCue"];
  onReady?: (token: Stamp, frame: Frame) => void;
};
const players = new WeakMap<HTMLElement, {
  pause: (value: boolean) => void; replay: () => void; close: () => void;
}>();
const host = () => document.querySelector<HTMLElement>("[data-east-stage]") ?? document.body;

// The voice/caption owner, not a timer, decides when a line is over. The
// captured stamp stays unchanged on replay, rotation and pause.
export function present(source: EastState, input: Cue, options: StageOptions = {}): void {
  const state = structuredClone(source), cue = structuredClone(input);
  const root = options.root ?? host();
  const token = stamp(state);
  const reduced = options.reduced ?? matchMedia("(prefers-reduced-motion: reduce)").matches;
  const canvas = document.createElement("canvas");
  canvas.className = "east-stage";
  canvas.setAttribute("aria-hidden", "true");
  const ctx = canvas.getContext("2d")!;
  let since = 0, spent = 0, request = 0, ready = false, paused = document.hidden, disposed = false;
  let spoken = false;
  function draw() {
    const width = root.clientWidth || innerWidth, height = root.clientHeight || innerHeight;
    // Draw at the screen's own pixels, so an iPad gets the pictures sharp.
    const sharp = Math.min(globalThis.devicePixelRatio || 1, 2, 2048 / Math.max(width, height));
    const wide = Math.round(width * sharp), tall = Math.round(height * sharp);
    if (canvas.width !== wide || canvas.height !== tall) {
      canvas.width = wide;
      canvas.height = tall;
    }
    const elapsed = spent + (paused ? 0 : performance.now() - since);
    const view = {width, height};
    const frame = stageFrame(state, cue, view, elapsed, reduced, options.skin);
    ctx.save();
    ctx.scale(wide / width, tall / height);
    paint(ctx, frame, view, sharp, !reduced, options.drawEastMap);
    ctx.restore();
    return frame;
  }
  function loop() {
    if (paused || disposed || !ready) return;
    draw();
    if (!reduced) request = requestAnimationFrame(loop);
  }
  const resize = new ResizeObserver(() => { if (ready && !disposed) draw(); });
  const speak = () => {
    spoken = true;
    if (/^row\d+\.\d+[a-z]?$/.test(cue.id)) options.sayCue?.(structuredClone(cue));
  };
  function pause(value: boolean) {
    if (paused === value) return;
    paused = value;
    if (!ready) return;
    if (paused) {
      spent += performance.now() - since;
      cancelAnimationFrame(request);
    } else {
      since = performance.now();
      if (!spoken) speak();
      loop();
    }
  }
  const hidden = () => { if (document.hidden) pause(true); };
  function close() {
    disposed = true;
    cancelAnimationFrame(request);
    resize.disconnect();
    document.removeEventListener("visibilitychange", hidden);
    canvas.remove();
    players.delete(root);
  }
  players.get(root)?.close();
  players.set(root, {pause, replay: () => { if (ready && !paused) speak(); }, close});
  document.addEventListener("visibilitychange", hidden);
  void prepareStage().then(() => {
    if (disposed) return;
    ready = true;
    since = performance.now();
    const frame = draw();
    canvas.dataset.scene = frame.shot;
    canvas.dataset.cue = cue.id;
    root.prepend(canvas);
    resize.observe(root);
    if (!paused && !reduced) request = requestAnimationFrame(loop);
    if (!paused) speak();
    options.onReady?.(token, frame);
  });
}

export function pauseStage(paused: boolean, root = host()) { players.get(root)?.pause(paused); }
export function replayStage(root = host()) { players.get(root)?.replay(); }
export function closeStage(root = host()) { players.get(root)?.close(); }

import bridge from "./bridge.tmj.json";
import { WalkGrid } from "./walk-grid.mjs";
import village from "./village.tmj.json";
import mill from "./mill.tmj.json";
import lodge from "./lodge.tmj.json";
export type Area = "lodge" | "village" | "mill" | "bridge";
export type Point = { x: number; z: number };
export const pos = (x: number, z: number) => ({ x, z });
export const distance = (a: Point, b: Point) =>
  Math.hypot(a.x - b.x, a.z - b.z);
function inside(poly: { x: number; y: number }[], x: number, y: number) {
  let yes = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i],
      b = poly[j];
    if (a.y > y != b.y > y && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x)
      yes = !yes;
  }
  return yes;
}
// Traverse every grid cell a route crosses, including both neighbors at exact corners.
// Sampling at fixed distances can miss a sliver at the edge of the dock.
class StreetGrid extends WalkGrid {
  override lineFree(a: Point, b: Point) {
    let x = this.cellX(a.x),
      z = this.cellZ(a.z);
    const endX = this.cellX(b.x),
      endZ = this.cellZ(b.z);
    const dx = b.x - a.x,
      dz = b.z - a.z,
      sx = Math.sign(dx),
      sz = Math.sign(dz);
    if (!this.free(x, z)) return false;
    while (x !== endX || z !== endZ) {
      const tx =
        x === endX ? Infinity : ((x + (sx > 0 ? 1 : 0)) * this.cell - a.x) / dx;
      const tz =
        z === endZ ? Infinity : ((z + (sz > 0 ? 1 : 0)) * this.cell - a.z) / dz;
      if (tx === tz && (!this.free(x + sx, z) || !this.free(x, z + sz)))
        return false;
      if (tx <= tz) x += sx;
      if (tx >= tz) z += sz;
      if (!this.free(x, z)) return false;
    }
    return true;
  }
}
export function navigation(area: Area) {
  const layers = (
    area === "lodge"
      ? lodge
      : area === "bridge"
        ? bridge
        : area === "mill"
          ? mill
          : village
  ).layers;
  const shapes = (n: number) =>
    layers[n].objects as { polygon: { x: number; y: number }[] }[];
  const points: Record<string, Point> = {};
  for (const p of layers[3].objects!) points[p.name] = pos(p.x, p.y);
  let gate = false,
    vines = area === "village";
  const valid = (x: number, y: number) =>
    (area !== "bridge" || gate || x < 967) &&
    (!vines || x > 165 || y > 433) &&
    (area !== "village" || gate || x < 1100 || x > 1300 || y > 366) &&
    shapes(1).some((o) => inside(o.polygon, x, y)) &&
    !shapes(2).some((o) => inside(o.polygon, x, y));
  const grid = new StreetGrid({
    bounds: { minX: 0, minZ: 0, maxX: 1536, maxZ: 1024 },
    radius: 9,
    cell: 6,
    walkable: valid,
    maxOpen: 55000,
  });
  return {
    points,
    grid,
    valid,
    clearVines: () => {
      vines = false;
      grid.forget();
    },
    open: (b: boolean) => {
      if (gate !== b) {
        gate = b;
        grid.forget();
      }
    },
  };
}
// A third companion's place, on the far side of the friend from the ranger, so nobody ever
// stands on top of anybody. It changes sides only once the friend is clearly past the ranger.
export function outerPlace(me: Point, friend: Point, ranger: Point, gap = 88) {
  const past = friend.x - ranger.x;
  const side = Math.abs(past) > 24 ? Math.sign(past) : Math.sign(me.x - friend.x) || -1;
  return { x: Math.min(1466, Math.max(70, friend.x + side * gap)), z: friend.z + 14 };
}

export function advance(current: Point, path: Point[], step: number) {
  while (path.length && step > 0) {
    const target = path[0],
      d = distance(current, target);
    if (d <= step) {
      current.x = target.x;
      current.z = target.z;
      path.shift();
      step -= d;
    } else {
      current.x += ((target.x - current.x) * step) / d;
      current.z += ((target.z - current.z) * step) / d;
      break;
    }
  }
}

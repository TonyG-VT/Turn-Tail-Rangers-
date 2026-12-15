// The four bits on a dock are its open ends, clockwise from north.
export const rotate = (x: number) => ((x << 1) | (x >> 3)) & 15;
export const fixed = (i: number) => [0, 3, 8].includes(i);
export const layout = (roof: boolean) =>
  roof
    ? [6, 5, 10, 12, 10, 9, 5, 14, 3, 14, 5, 3]
    : [6, 5, 5, 12, 10, 3, 5, 14, 3, 14, 5, 6];
const dirs = [-4, 1, 4, -1];
export function reachable(m: number[], from = 8) {
  const paths = new Map<number, number[]>([[from, [from]]]);
  for (const [k, p] of paths)
    dirs.forEach((d, i) => {
      const n = k + d;
      if (n < 0 || n >= 12 || paths.has(n) || Math.abs((n % 4) - (k % 4)) > 1)
        return;
      if (m[k] & (1 << i) && m[n] & (1 << ((i + 2) % 4)))
        paths.set(n, [...p, n]);
    });
  return paths;
}
// Find a route that needs the fewest remaining quarter turns, even on a partly solved board.
export function suggestion(m: number[], dest: number) {
  let best = Infinity,
    first = -1;
  function visit(
    k: number,
    seen: number[],
    incoming: number,
    cost: number,
    hint: number,
  ) {
    if (cost >= best) return;
    if (k === dest) {
      if (m[k] & incoming) {
        best = cost;
        first = hint;
      }
      return;
    }
    dirs.forEach((d, i) => {
      const n = k + d;
      if (
        n < 0 ||
        n > 11 ||
        Math.abs((n % 4) - (k % 4)) > 1 ||
        seen.includes(n)
      )
        return;
      const mask = incoming | (1 << i);
      let v = m[k];
      for (let t = 0; t < (fixed(k) ? 1 : 4); t++) {
        if ((v & mask) === mask) {
          visit(
            n,
            [...seen, n],
            1 << ((i + 2) % 4),
            cost + t,
            hint < 0 && t ? k : hint,
          );
          break;
        }
        v = rotate(v);
      }
    });
  }
  visit(8, [8], 0, 0, -1);
  return first;
}

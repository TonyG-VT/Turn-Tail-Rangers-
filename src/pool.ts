import type { Friend } from "./battle";
import type { Reeds } from "./reeds";
import type { Line } from "./sound";

export type PoolBoard = {
  level: "M1" | "M2";
  digits: string;
  answers: number[];
  help: Line[];
  alone: boolean;
  solved: boolean;
  placed: number[];
  prompt?: Line;
};

const slots = [0, 1, 2, 3];
export const canPlace = (b: PoolBoard) =>
  b.level === "M1" || b.help.includes("poolPlace") || b.placed.length > 0;

// B9c stored practice stones but no typed answer. A completed repair
// already has a mark and never comes through this conversion.
export function openPool(r: Reeds, lastAlone?: boolean): Reeds {
  const placed = slots.slice(0, r.fitted);
  return {
    ...r,
    tilted: true,
    fitted: placed.length,
    miss: undefined,
    board: {
      level: lastAlone === false ? "M1" : "M2",
      digits: "",
      placed,
      answers: [],
      help: [],
      alone: false,
      solved: false,
      prompt: r.tilted ? "poolMore2" : "poolFit",
    },
  };
}

function help(r: Reeds): Reeds {
  const b = r.board!;
  if (b.help.includes("poolTogether"))
    return { ...r, board: { ...b, prompt: "poolHowMany" } };
  const prompt =
    b.placed.length < 4 && !b.help.length
      ? "poolSpots"
      : !canPlace(b)
        ? "poolPlace"
        : "poolTogether";
  return {
    ...r,
    phase: prompt === "poolTogether" ? "stones" : "pool",
    board: { ...b, prompt, help: [...b.help, prompt] },
  };
}

export function poolAction(r: Reeds, action: string): Reeds {
  const b = r.board!;
  if (r.miss || b.solved) return r;
  if (action === "help") return help(r);
  if (action === "check" && b.digits) {
    const n = Number(b.digits);
    return {
      ...r,
      phase: "stones",
      board: {
        ...b,
        answers: [...b.answers, n],
        alone: n === 4 && !b.answers.length && !b.help.length,
        prompt: undefined,
      },
    };
  }
  if (action === "erase" && b.digits)
    return { ...r, board: { ...b, digits: b.digits.slice(0, -1) } };
  if (/^digit[0-9]$/.test(action) && b.digits.length < 2) {
    const digits = (b.digits === "0" ? "" : b.digits) + action.slice(-1);
    return { ...r, board: { ...b, digits } };
  }
  if (!canPlace(b)) return r;
  let placed = b.placed;
  if (action === "stone") {
    const next = slots.find((i) => !placed.includes(i));
    if (next !== undefined) placed = [...placed, next];
  } else if (/^undo[0-3]$/.test(action)) {
    const i = Number(action.slice(-1));
    if (placed.includes(i)) placed = placed.filter((slot) => slot !== i);
  }
  if (placed === b.placed) return r;
  return {
    ...r,
    triedStones: true,
    fitted: placed.length,
    board: { ...b, placed },
  };
}

// Keep the child's practice layout separate from the typed attempt.
// Count from the original six. Even 99 shows only the first excess stone.
export function stonePlay(b: PoolBoard) {
  const together = b.prompt === "poolTogether";
  const n = together ? 4 : Number(b.digits);
  const keep = !together && n === 4 ? b.placed : [];
  const add = slots.slice(0, n).filter((i) => !keep.includes(i));
  const first = b.placed.length && !keep.length ? 480 : 120;
  const pace = together ? 670 : 320;
  const end = first + (add.length + Number(n > 4)) * pace + 390;
  return { together, keep, add, first, pace, end, overflow: n > 4 };
}

// With a visible tray, return the practice pieces before counting the
// attempt. Keep the spare outside unless the child supplied an excess.
export function outsideStones(b: PoolBoard, elapsed: number) {
  const { first, pace, add, keep, overflow } = stonePlay(b);
  if (elapsed < 300 && first > 300) return 5 - b.placed.length;
  const moved = Math.max(0, Math.floor((elapsed - first) / pace) + 1);
  return 5 - keep.length - Math.min(moved, add.length + Number(overflow));
}

export function finishStones(r: Reeds, friend: Friend): Reeds {
  const b = r.board!;
  if (b.prompt === "poolTogether")
    return {
      ...r,
      phase: "pool",
      fitted: 4,
      board: { ...b, placed: slots, prompt: "poolHowMany" },
    };
  const n = Number(b.digits);
  if (n === 4)
    return {
      ...r,
      phase: "fixed",
      fitted: 4,
      mark: friend,
      pins: r.pins ?? "repair",
      board: { ...b, placed: slots, solved: true },
    };
  const prompt =
    n === 3
      ? "poolKeep"
      : [5, 6, 10, 16].includes(n)
        ? "poolCount"
        : n < 4
          ? "poolShort2"
          : "poolOver2";
  return {
    ...r,
    phase: "pool",
    miss: n < 4 ? "short" : "over",
    board: { ...b, prompt },
  };
}

export function retryPool(r: Reeds): Reeds {
  const b = r.board!;
  const next: Reeds = {
    ...r,
    miss: undefined,
    board: { ...b, digits: "", prompt: "poolMore2" },
  };
  return b.answers.length % 2 === 0 && !b.help.includes("poolTogether")
    ? help(next)
    : next;
}

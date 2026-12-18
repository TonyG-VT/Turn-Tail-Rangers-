import { turn } from "../numberTrails";
import type { Phase } from "./contract";

// A saves this alongside the walk. Enter only on the edge of the habitat,
// never on a resumed frame. A blocked entry creates no deferred interruption.
export type Siding = {
  draws: number;
  offers: number;
  spot?: "near" | "far" | "quiet";
  away: boolean;
  worked: boolean;
  escaped: boolean;
  found: boolean;
};
export const sidingStart = (): Siding => ({
  draws: 0, offers: 0, away: true, worked: false, escaped: false,
  found: false,
});

type Walk = {
  ticketHall: boolean; phase: Phase; stopped: boolean; guided: boolean; helping: boolean;
  retrying: boolean; rescuing: boolean;
};
export function enterSiding(s: Siding, seed: number, walk: Walk): Siding {
  if (!walk.ticketHall || !walk.stopped || walk.phase !== "walk" || walk.guided || walk.helping ||
      walk.retrying || walk.rescuing || !s.away || s.escaped || s.found ||
      s.offers >= 2 || (s.offers && !s.worked)) return s;
  const draws = s.draws + 1;
  const spot = (["near", "far", "quiet"] as const)[turn("siding-" + draws, seed)(0, 2)];
  return {...s, draws, spot, offers: s.offers + 1, away: false, worked: false};
}

export function atSiding(s: Siding, action: "leave" | "localJob" | "progressElsewhere" |
  "escaped" | "won" | "repaired"): Siding {
  switch (action) {
    case "leave": return {...s, away: true};
    case "localJob": return s.away ? {...s, worked: true} : s;
    case "progressElsewhere": return s.away ? {...s, offers: 0, escaped: false, worked: false} : s;
    case "escaped": return {...s, escaped: true, away: true};
    case "repaired":
    case "won": return {...s, away: true, found: true};
  }
}

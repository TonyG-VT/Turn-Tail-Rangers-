import type { Cue, EastState, FightStart, RideResult } from "./east/contract";

// Seconds between the approved joins, excluding the repeated audio at both ends
// of the compressed files. The packer uses this same list for the standalone HTML.
export const loopSeconds = {
  field: 69.89,
  "battle-2": 64.89,
  boss: 66.68,
  "boss-2": 73.32,
  "rail-2": 69.76,
  "depths-2": 64.43,
} as const;
export type Track = keyof typeof loopSeconds;
export type BrackTrack = "boss" | "boss-2";

// Change only on entry, so opening a question or a saved fight keeps the take.
export function nextBossTrack(previous?: BrackTrack): BrackTrack {
  return previous === "boss" ? "boss-2" : "boss";
}

// The encounter owns the music, including while its board or hit is on screen.
export function millbrookMusic(game: {
  inFight: boolean;
  fight: { boss: boolean };
  j: {
    brackTrack: BrackTrack;
    run: { page: string; reeds?: { phase: string } };
  };
}): Track {
  if (game.inFight) return game.fight.boss ? game.j.brackTrack : "battle-2";
  const { page, reeds } = game.j.run;
  if (page === "duel") return "battle-2";
  if (
    page === "creek" &&
    reeds &&
    ["lunge", "fight", "roll", "reply"].includes(reeds.phase)
  )
    return "battle-2";
  return "field";
}

export function trailMusic(s: {
  view: string;
  map: string;
  bossTrack?: BrackTrack;
  clash?: { enemy: string };
  work?: { source: string };
}): Track {
  if (s.view === "ride") return "rail-2";
  if (
    s.view === "battle" ||
    s.view === "lost" ||
    (s.view === "school" && s.work?.source === "combat")
  )
    return s.clash?.enemy === "foreman" ? (s.bossTrack ?? "boss") : "battle-2";
  return mapMusic(s.map) ?? "field";
}

function mapMusic(map: string): Track | undefined {
  if (["east", "station", "hall"].includes(map)) return "rail-2";
  if (["vault", "river", "mine", "yard", "repair", "forge"].includes(map))
    return "depths-2";
  if (map === "forest") return "field";
}

// A keeps the encounter on the snapshot through loads, help and hit cues.
// The route picks the Foreman take once on entry using nextBossTrack.
export function eastMusic(
  state: Pick<EastState, "phase" | "map"> & {
    ride?: Pick<RideResult, "arrival">;
    fight?: Pick<FightStart, "encounter">;
    cue?: Pick<Cue, "audio">;
    bossTrack?: BrackTrack;
  },
  cue = state.cue,
): Track {
  const audio = cue?.audio;
  if (state.phase === "ride" || (state.phase === "cue" && state.ride?.arrival === false))
    return "rail-2";
  if (state.fight) {
    if (state.fight.encounter !== "foreman") return "battle-2";
    return state.bossTrack ?? (audio === "boss-2" ? "boss-2" : "boss");
  }
  const area = mapMusic(state.map) ?? "field";
  if (!audio || state.phase === "load") return area;
  if (audio === "ride") return "rail-2";
  if (audio === "clatter" || audio === "wild") return "battle-2";
  if (audio === "foreman") return state.bossTrack ?? "boss";
  if (Object.hasOwn(loopSeconds, audio)) return audio as Track;
  return mapMusic(audio) ?? area;
}

export function rangeMusic(
  a: { view: string; pending?: { job: string } },
  area: string,
  arcade: boolean,
  bossTrack: BrackTrack = "boss",
): Track {
  const job = a.view === "study" ? a.pending?.job : undefined;
  if (arcade || job === "post") return "rail-2";
  if (a.view === "fight" || a.view === "break" || job === "battle")
    return bossTrack;
  if (area === "Sunken City") return "depths-2";
  if (area === "Ember Station") return "rail-2";
  return "field";
}

// Public boundary. Only A commits results. Lane-specific continuation data
// (detail, draft and evidence) must round-trip through JSON.
export type Pair = [string, string];
export type Phase = "walk" | "ride" | "load" | "fight" | "cue" | "post";
export type RideStart = {
  route: number; replay: boolean; help: boolean; slow: boolean; magnet: boolean;
};
export type RideControl = {
  control: "left" | "right" | "brake" | "boost" | "glove" | "pause" | "resume" | "help" | "slow" | "clear";
  down: boolean; pointer?: number;
};
export type RideResult = RideStart & {
  position: number; fork: number; bank: number; gate: boolean;
  collision: boolean; secret: boolean; arrival: boolean; detail?: unknown;
};
export type LoadStart = {
  stop: number; item: string; source: "story" | "combat" | "side" | "practice" | "bench" | "wild";
  parked: boolean; pair: Pair; attempt: number; warnedCost: number;
};
export type LoadResult = LoadStart & {
  draft: unknown; help: string[]; submission?: unknown; evidence?: unknown;
  outcome: "editing" | "accepted" | "missed";
};
export type FightStart = {
  encounter: "clatter" | "foreman" | "wild"; pair: Pair; seed: number;
  gear: EastState["gear"]; grown: string[]; marks: Record<string, number>;
};
export type FightMove = {
  move: string; target?: string; friend?: string; friendMove?: string;
  friendTarget?: string; load?: "accepted" | "missed";
};
export type FightResult = FightStart & {
  hp: number; max: number; parts: Record<string, number>; signal?: string;
  cost: number; charge: boolean; exposed: string[]; cues: string[];
  outcome: "playing" | "won" | "lost" | "escaped" | "repaired";
  die?: number; detail?: unknown;
};
export type Cue = {
  id: string; scene: string; actors: string[];
  contacts: Record<string, { x: number; y: number }>; audio: string;
};
export type EastState = {
  // A's serializable continuations. Optional for producers.
  offers?: string[]; receipts?: Record<string, number>; seed?: number;
  lines?: string[]; after?: "begin" | "walk" | "post";
  home?: { map: string; x: number; y: number };
  bossTrack?: "boss" | "boss-2";
  siding?: {
    draws: number; offers: number; spot?: "near" | "far" | "quiet";
    away: boolean; worked: boolean; escaped: boolean; found: boolean;
  };
  combatHistory?: string[];
  rideTipDone?: boolean;
  version: 1; profile: string; stop: number; phase: Phase; map: string;
  active: string; waiting: string; roster: string[]; grown: string[];
  crumb: { id: "pup"; name: string }; marks: Record<string, number>;
  gear: {
    storedShield?: boolean; berry?: boolean; hearts?: number;
    jacket: boolean; shell: "missing" | "off" | "worn"; magnet: boolean;
    lining: boolean; padding: boolean; trim: boolean; pass: boolean;
    snacks: number; charms: number; forked: boolean;
  };
  purse: { coins: number; xp: number; crystals: number };
  rewards: string[]; job?: LoadResult; ride?: RideResult;
  fight?: FightResult; cue?: Cue; lastActionId: number;
};
// Stamp at input time from the presented snapshot, never at callback time.
export type Stamp = { phase: Phase; id: number };
export type EastCommand = Stamp & (
  | { type: "ride"; result: RideResult }
  | { type: "load"; result: LoadResult }
  | { type: "fight"; result: FightResult }
  | { type: "finished"; cueId: string }
);

// Signatures for the producers in ride.ts, loads.ts, mining.ts and stage.ts.
// Implementations can accept additional optional parameters.
export interface EastLanes {
  startRide(start: RideStart): RideResult;
  rideInput(ride: RideResult, input: RideControl): RideResult;
  advanceRide(ride: RideResult, ticks: number): RideResult;
  openLoad(start: LoadStart): LoadResult;
  editLoad(job: LoadResult, edit: unknown): LoadResult;
  checkLoad(job: LoadResult): LoadResult;
  preview(fight: FightStart | FightResult, move?: FightMove): FightResult;
  resolveTurn(fight: FightResult, move: FightMove): FightResult;
  rollRun(fight: FightResult): FightResult;
  present(state: EastState, cue: Cue): void;
  sayCue(cue: Cue): void;
  finished(stamp: Stamp, cueId: string): EastCommand;
}

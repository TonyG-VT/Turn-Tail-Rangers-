import type { RecordRow } from "../academy";
import { stops } from "../expedition";
import { preview, resolveTurn, type MineFight } from "../mining";
import { nextBossTrack } from "../music";
import type { EastCommand, EastState, FightResult, LoadResult, Stamp } from "./contract";
import { cueSequence } from "./cues";
import { nextCombatLoad, openLoad } from "./loads";
import { chooseFriend, markPair, pairOf } from "./party";
import { startRide } from "./ride";
import { atSiding, sidingStart } from "./siding";

export function snapshot(state: EastState): EastState {
  return structuredClone(state);
}

export function stamp(state: EastState): Stamp {
  return { phase: state.phase, id: state.lastActionId + 1 };
}

export const rides = [4, 6, 12, 14, 17, 21];
// Stop 16 (Express siding) reads a load (C06); Stop 18 (Rescue Landing lift) loads 43 crystals (C04).
export const cargo: Record<number, string> = {
  3: "A03", 5: "A04", 8: "B01", 15: "C03", 16: "C06", 18: "C04", 20: "D04", 22: "D08",
};
export const arrivals = ["mine", "repair", "yard", "yard", "river", "forge"];

// Canonical plan cue IDs (from Lane E's eastCues). Expanded once through cueSequence.
const before: Record<number, string[]> = {
  0: ["row33.1", "row33.2"],
  2: ["row34.1", "row34.2", "row34.3", "row34.4"],
  3: ["row35.1", "row35.2", "row35.3"],
  4: ["row36.1", "row36.2", "row36.3"],
  5: ["row37.1"],
  6: ["row37.3", "row37.4"],
  7: ["row38.1"],
  8: ["row38.2"],
  12: ["row40.1"],
  13: ["row40.2", "row40.3"],
  14: ["row41.1"],
  15: ["row42.1"],
  16: ["row43.1"],
  18: ["row45.1", "row45.2"],
  20: ["row46.1", "row46.2"],
  22: ["row47.1", "row47.2", "row47.3", "row47.4"],
  24: ["row49.3", "row49.4"],
  25: ["row49.6"],
};
const after: Record<number, string[]> = {
  1: ["stopped"],
  9: ["row38.4", "row38.5"],
  10: ["row39.0", "row39.1", "row39.2"],
  11: ["aligned"],
  18: ["row45.4"],
  19: ["lift", "rescued"],
  22: ["row48.2", "row49.1"],
  23: ["shutoff", "row49.2"],
  24: ["row49.5"],
};
const bonus: Record<number, [string, number, number]> = {
  9: ["copper", 30, 10], 10: ["magnet", 35, 10], 19: ["rescued", 50, 10],
  23: ["restored", 75, 10], 24: ["pass", 50, 40],
};

export function earn(s: EastState, key: string, xp = 0, coins = 0) {
  if (s.rewards.includes(key)) return false;
  s.rewards.push(key);
  s.purse.xp += xp;
  s.purse.coins += coins;
  return true;
}

function refund(s: EastState, item: "buy2" | "buy3") {
  const paid = s.receipts?.[item];
  return !!paid && s.rewards.includes(item) && earn(s, "refund:" + item, 0, paid);
}

function show(s: EastState, ids: string[], end: EastState["after"] = "walk") {
  const expanded = ids.flatMap(id =>
    id.startsWith("row") ? cueSequence(id, { pupName: s.crumb.name }) : [id],
  );
  const [id, ...rest] = expanded;
  if (!id) return;
  const scene = id.startsWith("row") ? s.map : id;
  s.cue = { id, scene, actors: [...new Set([s.active, s.waiting, "pup"])], contacts: {}, audio: s.map };
  s.lines = rest;
  s.phase = "cue";
  s.after = end;
}

function advance(s: EastState, cues?: string[]) {
  const step = s.stop;
  if (!rides.includes(step) && ![15, 22, 25].includes(step)) earn(s, "step:" + step, 18, 6);
  if (bonus[step]) earn(s, ...bonus[step]);
  if (step === 1) earn(s, "brake");
  if (step === 9) {
    earn(s, "wheel");
    if (!s.roster.includes("claw")) s.roster.push("claw");
  }
  if (step === 10) s.gear.magnet = true;
  if (step === 11) earn(s, "track");
  if (step === 20) earn(s, "shipment");
  if (step === 21) earn(s, "delivered");
  if (step === 24) s.gear.pass = true;
  if (s.siding && step >= 4) s.siding = atSiding(s.siding, "progressElsewhere");
  s.stop++;
  s.phase = step === 25 ? "post" : "walk";
  if (step === 25) earn(s, "postEntry");
  const lines = cues ?? after[step];
  if (lines?.length) show(s, lines);
}

function board(s: EastState, route: number, replay: boolean, help = true, slow = false) {
  s.phase = "ride";
  s.ride = startRide({ route, replay, magnet: s.gear.magnet, help, slow });
}

function load(
  s: EastState,
  item: string,
  source: LoadResult["source"],
  attempt = 1,
  book?: RecordRow[],
  at = 0,
) {
  s.phase = "load";
  s.job = openLoad(
    {
      stop: s.stop,
      item,
      source,
      parked: true,
      pair: s.fight?.pair ?? pairOf(s),
      attempt,
      warnedCost: source === "combat" ? (s.fight?.cost ?? 0) : 0,
    },
    { session: s.profile, at, book },
  );
}

function encounter(s: EastState, enemy: FightResult["encounter"]) {
  if (enemy === "foreman") s.bossTrack = nextBossTrack(s.bossTrack);
  s.phase = "fight";
  s.fight = preview({
    encounter: enemy,
    pair: pairOf(s),
    seed: s.seed ?? 1,
    gear: { ...s.gear },
    grown: [...s.grown],
    marks: { ...s.marks },
  });
}

function begin(s: EastState, opts?: { help?: boolean; slow?: boolean; book?: RecordRow[]; at?: number }) {
  const route = rides.indexOf(s.stop);
  if (route >= 0) board(s, route, false, opts?.help ?? true, opts?.slow ?? false);
  else if (s.stop === 15 || s.stop === 22) encounter(s, s.stop === 15 ? "clatter" : "foreman");
  else if (cargo[s.stop]) load(s, cargo[s.stop], "story", 1, opts?.book, opts?.at);
  else advance(s);
}

function canBegin(s: EastState) {
  if (stops[s.stop]?.[0] !== s.map) return false;
  const has = (key: string) => s.rewards.includes(key);
  switch (s.stop) {
    case 9: return has("load:8");
    case 10: return has("wheel") && s.roster.includes("claw");
    case 11: return s.gear.magnet;
    case 12: return s.gear.magnet && has("track");
    case 15: return s.roster.includes("claw");
    case 19: return has("load:18");
    case 20: return has("rescued");
    case 21: return has("shipment");
    case 22: return has("delivered");
    case 23: return has("guardian");
    case 24: return has("restored");
    case 25: return s.gear.pass && has("restored");
    default: return true;
  }
}

function syncFightGear(s: EastState, result: FightResult) {
  s.gear.snacks = result.gear.snacks;
  s.gear.charms = result.gear.charms;
  if ("storedShield" in result.gear) s.gear.storedShield = result.gear.storedShield;
  if ("berry" in result.gear) s.gear.berry = result.gear.berry;
}

// The route owns the trigger. The producer owns the outcome. No view may
// issue a reward or select the next stop.
export type RouteAction = Stamp & (
  | { type: "visit"; target: string; help?: boolean; slow?: boolean; book?: RecordRow[]; at?: number }
  | { type: "replay"; route: number; help?: boolean; slow?: boolean }
  | { type: "pair"; friend: string; waiting: boolean }
  | { type: "growth"; friend: string; grow: boolean }
  | { type: "side"; item: "C02" | "B02"; book?: RecordRow[]; at?: number }
  | { type: "loadCart"; book?: RecordRow[]; at?: number }
  | { type: "care"; book?: RecordRow[]; at?: number }
  | { type: "vault" | "siding" | "retry" | "leaveFight" }
);

function accept(s: EastState, result: LoadResult) {
  const job = s.job;
  if (!job || s.ride || !result.parked || result.stop !== s.stop || result.item !== job.item ||
      result.attempt !== job.attempt || result.source !== job.source ||
      job.pair.some((friend, i) => result.pair[i] !== friend)) return false;
  if (result.outcome === "editing" || (result.outcome === "missed" && job.source !== "combat")) {
    s.job = structuredClone(result);
    return true;
  }
  delete s.job;
  const success = result.outcome === "accepted";
  if (job.source === "combat") {
    s.combatHistory = [...(s.combatHistory ?? []), job.item].slice(-12);
  }
  const key = ["combat", "story"].includes(job.source) ? String(s.stop) : job.item;
  if (success && job.source !== "wild") {
    markPair(s, job.pair, "load:" + key);
    earn(s, "load:" + key);
  }
  if (job.source === "combat" && s.fight) {
    s.phase = "fight";
    const resolved = resolveTurn(s.fight, { move: "load", load: result.outcome });
    s.fight = resolved;
    syncFightGear(s, resolved);
  } else if (job.source === "wild" && s.fight) {
    s.phase = "fight";
    if (success) {
      const repaired = resolveTurn(s.fight, { move: "care", load: "accepted" });
      syncFightGear(s, repaired);
      s.siding = atSiding(s.siding ?? sidingStart(), "repaired");
      if (earn(s, "wild:crawler")) s.gear.snacks++;
      delete s.fight;
      s.phase = "walk";
    }
  } else if (job.source === "story") {
    advance(s);
  } else if (job.source === "side") {
    const missing = job.item === "C02";
    if (earn(s, missing ? "job:9" : "job:11", 20, 20)) {
      if (missing) s.gear.snacks++;
      else earn(s, "courierBag", 15, 5);
    }
    show(s, [missing ? "row63.2" : "row64.3"]);
  } else {
    s.phase = "walk";
  }
  return true;
}

function resolve(s: EastState, result: FightResult) {
  const fight = s.fight;
  if (!fight || result.encounter !== fight.encounter || fight.pair.some((id, i) => result.pair[i] !== id)) return false;
  const detail = result.detail as MineFight["detail"] | undefined;
  if (fight.encounter === "foreman" && detail?.beltDone) earn(s, "belt");
  syncFightGear(s, result);
  if (result.outcome === "playing" || result.outcome === "lost") {
    s.fight = structuredClone(result);
    return true;
  }
  delete s.fight;
  s.phase = "walk";
  if (fight.encounter === "wild") {
    if (result.outcome === "won") {
      s.siding = atSiding(s.siding ?? sidingStart(), "won");
      if (earn(s, "wild:crawler")) s.gear.snacks++;
    } else if (result.outcome === "repaired") {
      s.siding = atSiding(s.siding ?? sidingStart(), "repaired");
      if (earn(s, "wild:crawler")) s.gear.snacks++;
    } else if (result.outcome === "escaped") {
      s.siding = atSiding(s.siding ?? sidingStart(), "escaped");
      show(s, ["row62.4"]);
    }
    return true;
  }
  const boss = fight.encounter === "foreman";
  if (result.outcome !== "won" || !s.rewards.includes("load:" + s.stop) ||
      (boss && !s.rewards.includes("belt"))) return false;
  const reward = boss ? "guardian" : "chassis";
  if (earn(s, reward, boss ? 100 : 60, boss ? 50 : 30)) markPair(s, fight.pair, reward, 3);
  if (boss) advance(s);
  else {
    s.gear.lining = true;
    advance(s, ["row42.3", "row42.4", s.gear.padding ? "row66.1" : "row42.5",
      ...(refund(s, "buy3") ? ["row66.2"] : [])]);
  }
  return true;
}

export function dispatch(
  state: EastState,
  command: EastCommand | RouteAction,
  context?: { help?: boolean; slow?: boolean; book?: RecordRow[]; at?: number },
): EastState {
  if (command.phase !== state.phase || command.id !== state.lastActionId + 1) return state;
  const s = snapshot(state);
  const safe = s.phase === "walk" && !s.ride && !s.job && !s.fight;
  const has = (key: string) => s.rewards.includes(key);
  switch (command.type) {
    case "visit":
      if (!safe || !canBegin(s) || command.target !== stops[s.stop][1]) return state;
      if (before[s.stop]) show(s, before[s.stop], "begin");
      else begin(s, {
        help: command.help ?? context?.help,
        slow: command.slow ?? context?.slow,
        book: command.book ?? context?.book,
        at: command.at ?? context?.at,
      });
      break;
    case "finished":
      if (s.phase !== "cue" || s.cue?.id !== command.cueId) return state;
      if (s.lines?.length) {
        const [nextId, ...rest] = s.lines;
        const scene = nextId.startsWith("row") ? s.map : nextId;
        s.cue = { id: nextId, scene, actors: [...new Set([s.active, s.waiting, "pup"])], contacts: {}, audio: s.map };
        s.lines = rest;
      } else {
        const end = s.after;
        delete s.cue;
        delete s.lines;
        delete s.after;
        s.phase = "walk";
        if (end === "begin") begin(s, context);
      }
      break;
    case "pair":
      if (!safe || !chooseFriend(s, command.friend, command.waiting)) return state;
      break;
    case "growth":
      if (!safe || s.roster[0] !== command.friend || !(s.marks[command.friend] >= 10) ||
          s.grown.includes(command.friend)) return state;
      s.offers = s.offers?.filter(id => id !== command.friend);
      if (command.grow) s.grown.push(command.friend);
      break;
    case "replay":
      if (!safe || !rides.some((n, i) => i === command.route && n < s.stop) || !has("ride:" + command.route)) return state;
      board(s, command.route, true, command.help ?? context?.help ?? true, command.slow ?? context?.slow ?? false);
      break;
    case "ride": {
      const r = command.result;
      if (s.phase !== "ride" || !s.ride || s.ride.route !== r.route || s.ride.replay !== r.replay ||
          !Number.isSafeInteger(r.bank) || r.bank < 0 || (!r.replay && rides[r.route] !== s.stop)) return state;
      if (!r.arrival) {
        s.ride = structuredClone(r);
        break;
      }
      delete s.ride;
      if (r.route === 0 && !r.replay) s.rideTipDone = true;
      s.purse.crystals += r.bank;
      s.purse.coins += Math.floor(r.bank / 4);
      if (!r.replay) {
        earn(s, "ride:" + r.route, 25, 10);
        s.map = arrivals[r.route];
        advance(s);
      } else s.phase = "walk";
      if (r.secret && [1, 4].includes(r.route) && earn(s, r.route === 4 ? "vaultKey" : "secretTrack", 15, 12))
        show(s, [r.route === 4 ? "row61.3" : "row61.1"]);
      break;
    }
    case "load":
      if (s.phase !== "load" || !accept(s, command.result)) return state;
      break;
    case "fight":
      if (s.phase !== "fight" || !resolve(s, command.result)) return state;
      break;
    case "loadCart": {
      const f = s.fight as MineFight | undefined;
      if (s.phase !== "fight" || !f || f.encounter === "wild" || f.charge || f.signal ||
          f.outcome !== "playing" || f.detail?.recovering || f.detail?.launched) return state;
      const first = f.encounter === "clatter" ? "C03" : "D08";
      const recent = s.combatHistory ?? [];
      const item = nextCombatLoad(first, recent);
      const attempt = recent.filter(id => (f.encounter === "clatter" ? id.startsWith("C") : id.startsWith("D"))).length + 1;
      load(s, item, "combat", attempt, command.book ?? context?.book, command.at ?? context?.at);
      break;
    }
    case "care": {
      const f = s.fight;
      if (s.phase !== "fight" || !f || f.encounter !== "wild" || f.outcome !== "playing" || f.die) return state;
      load(s, "A01", "wild", 1, command.book ?? context?.book, command.at ?? context?.at);
      break;
    }
    case "retry":
      if (s.phase !== "fight" || s.fight?.outcome !== "lost") return state;
      if (s.fight.encounter === "foreman") s.bossTrack = nextBossTrack(s.bossTrack);
      s.fight = resolveTurn(s.fight, { move: "retry" });
      syncFightGear(s, s.fight);
      break;
    case "leaveFight":
      if (s.phase !== "fight" || s.fight?.outcome !== "lost") return state;
      delete s.fight;
      s.phase = "walk";
      break;
    case "side": {
      if (!safe || s.map !== "station" || has(command.item === "C02" ? "job:9" : "job:11")) return state;
      load(s, command.item, "side", 1, command.book ?? context?.book, command.at ?? context?.at);
      break;
    }
    case "vault":
      if (!safe || s.map !== "vault" || !has("vaultKey") || !earn(s, "treasure", 15, 15)) return state;
      show(s, [...(!s.gear.trim ? ["row61.5"] : []), "row61.6", ...(refund(s, "buy2") ? ["row66.2"] : [])]);
      s.gear.trim = true;
      break;
    case "siding":
      if (!safe || s.stop < 4 || !["mine", "yard"].includes(s.map)) return state;
      if (s.siding?.found || s.siding?.escaped) return state;
      encounter(s, "wild");
      break;
  }
  s.lastActionId = command.id;
  return s;
}

import { stops } from "../expedition";
import { turn as seededTurn } from "../numberTrails";
import type { EastCommand, EastState, FightResult, LoadResult, Stamp } from "./contract";
import { chooseFriend, markPair, pairOf, scraps, snack } from "./party";

export function snapshot(state: EastState): EastState {
  return structuredClone(state);
}

export function stamp(state: EastState): Stamp {
  return { phase: state.phase, id: state.lastActionId + 1 };
}

export const rides = [4, 6, 12, 14, 17, 21];
export const cargo: Record<number, string> = {
  3: "A03", 5: "A04", 8: "B01", 15: "C03", 16: "C04", 18: "C06", 20: "D04", 22: "D08",
};
const arrivals = ["mine", "repair", "yard", "yard", "river", "forge"];
const before: Record<number, string[]> = {
  0: ["eastRiver", "eastBrake"],
  2: ["eastEmpty", "eastBlocked", "eastDad", "eastLift"],
  3: ["eastBorrow", "eastPower", "eastTen"],
  4: ["eastAuto", "eastArrows", "eastSlow"],
  5: ["eastCheck"],
  6: ["eastWheel", "eastFollow"],
  7: ["eastFamily"], 8: ["eastGate"],
  12: ["eastGlove"], 13: ["eastChase", "eastNeedCart"],
  14: ["eastLead"], 15: ["eastLaunch"], 16: ["eastExpress"],
  18: ["eastThere", "eastNeedLift"], 20: ["eastOrder", "eastEnter"],
  22: ["eastControls", "eastLeft", "eastRight", "eastHit"],
  24: ["eastHome", "eastPass"], 25: ["eastWhistle"],
};
const after: Record<number, string[]> = {
  9: ["eastReturned", "eastJoin"], 10: ["eastMagnet", "eastSwitch"],
  18: ["eastHandle"], 22: ["eastWon", "eastStop"], 23: ["eastClear"], 24: ["eastPaws"],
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
  const [id, ...rest] = ids;
  s.cue = { id, scene: s.map, actors: [...new Set([s.active, s.waiting, "pup"])], contacts: {}, audio: s.map };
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
  s.stop++;
  s.phase = step === 25 ? "post" : "walk";
  if (step === 25) earn(s, "postEntry");
  const lines = cues ?? after[step];
  if (lines?.length) show(s, lines);
}

function board(s: EastState, route: number, replay: boolean) {
  s.phase = "ride";
  s.ride = { route, replay, magnet: s.gear.magnet, help: true, slow: false,
    position: 0, fork: 0, bank: 0, gate: false, collision: false, secret: false, arrival: false };
}

function load(s: EastState, item: string, source: LoadResult["source"], attempt = 1) {
  s.phase = "load";
  s.job = { stop: s.stop, item, source, parked: true, pair: s.fight?.pair ?? pairOf(s),
    attempt, warnedCost: source === "combat" ? s.fight!.cost : 0, help: [], draft: {}, outcome: "editing" };
}

function encounter(s: EastState, enemy: FightResult["encounter"]) {
  const boss = enemy === "foreman";
  const max = (boss ? 12 : s.gear.jacket ? 10 : 8) + (s.gear.padding || (boss && s.gear.lining) ? 2 : 0);
  const hit = (boss ? 4 : 2) - (s.gear.shell === "worn" ? 2 : 0);
  s.phase = "fight";
  s.fight = { encounter: enemy, pair: pairOf(s), seed: s.seed ?? 1, gear: { ...s.gear },
    marks: { ...s.marks }, grown: [...s.grown], hp: max, max, charge: false, exposed: [],
    cost: Math.max(0, hit - s.gear.charms), cues: [], outcome: "playing",
    parts: boss ? { main: 36, left: 5, right: 5 } : { main: enemy === "clatter" ? 24 : 1 } };
}

function begin(s: EastState) {
  const route = rides.indexOf(s.stop);
  if (route >= 0) board(s, route, false);
  else if (s.stop === 15 || s.stop === 22) encounter(s, s.stop === 15 ? "clatter" : "foreman");
  else if (cargo[s.stop]) load(s, cargo[s.stop], "story");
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

// The route owns the trigger. The producer owns the outcome. No view may
// issue a reward or select the next stop.
export type RouteAction = Stamp & (
  | { type: "visit"; target: string }
  | { type: "replay"; route: number }
  | { type: "pair"; friend: string; waiting: boolean }
  | { type: "growth"; friend: string; grow: boolean }
  | { type: "side"; item: "MTE" | "C02" | "B02" }
  | { type: "vault" | "siding" | "care" | "invite" | "decline" | "loadCart" | "retry" }
);

function accept(s: EastState, result: LoadResult) {
  const job = s.job;
  if (!job || s.ride || !result.parked || result.stop !== s.stop || result.item !== job.item ||
      result.attempt !== job.attempt || result.source !== job.source ||
      job.pair.some((friend, i) => result.pair[i] !== friend)) return false;
  if (result.outcome === "editing" || (result.outcome === "missed" && !s.fight)) {
    s.job = structuredClone(result);
    return true;
  }
  delete s.job;
  const success = result.outcome === "accepted";
  const key = ["combat", "story"].includes(job.source) ? String(s.stop) : job.item;
  if (success) {
    markPair(s, job.pair, "load:" + key);
    earn(s, "load:" + key);
  }
  if (job.source === "combat" && s.fight) {
    // D takes this single saved event at join. The sample response has no
    // animation and leaves the next Load under the player's control.
    const f = s.fight;
    s.phase = "fight";
    f.charge = success;
    f.detail = { load: result.outcome, attempt: job.attempt, submission: result.submission, help: result.help };
    if (!success) {
      f.hp = Math.max(0, f.hp - job.warnedCost);
      f.cost = 2;
      if (!f.hp) f.outcome = "lost";
    }
  } else if (job.source === "story") advance(s);
  else if (job.source === "side") {
    const missing = job.item === "C02";
    if (earn(s, missing ? "job:9" : "job:11", 20, 20)) {
      if (missing) s.gear.snacks++;
      else earn(s, "courierBag", 15, 5);
    }
    show(s, [missing ? "eastFound" : "eastDelivery"]);
  } else if (job.source === "bench") {
    earn(s, "forked");
    s.gear.forked = true;
    s.gear.shell = s.gear.shell === "missing" ? "missing" : "off";
    s.phase = "walk";
  } else if (job.source === "wild") {
    wildFind(s);
    earn(s, "repaired:crawler");
    delete s.fight;
    show(s, ["eastInvite"]);
  } else s.phase = "walk";
  return true;
}

function wildFind(s: EastState) {
  if (earn(s, "scrap:crawler")) s.gear.snacks++;
}

function resolve(s: EastState, result: FightResult) {
  const fight = s.fight;
  if (!fight || result.encounter !== fight.encounter || fight.pair.some((id, i) => result.pair[i] !== id)) return false;
  if (result.outcome === "playing" || result.outcome === "lost") {
    if (fight.encounter === "foreman" && fight.signal === "guard" && result.signal === "clear")
      earn(s, "belt");
    s.fight = structuredClone(result);
    return true;
  }
  delete s.fight;
  s.phase = "walk";
  s.gear.snacks = result.gear.snacks;
  s.gear.charms = result.gear.charms;
  if (fight.encounter === "wild") {
    if (result.outcome !== "escaped") wildFind(s);
    if (result.outcome === "repaired") {
      earn(s, "repaired:crawler");
      show(s, ["eastInvite"]);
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
    advance(s, ["eastClatter", "eastLining", s.gear.padding ? "eastPadded" : "eastHearts",
      ...(refund(s, "buy3") ? ["eastRefund"] : [])]);
  }
  return true;
}

export function dispatch(state: EastState, command: EastCommand | RouteAction): EastState {
  if (command.phase !== state.phase || command.id !== state.lastActionId + 1) return state;
  const s = snapshot(state);
  const safe = s.phase === "walk" && !s.ride && !s.job && !s.fight;
  const has = (key: string) => s.rewards.includes(key);
  switch (command.type) {
    case "visit":
      if (!safe || !canBegin(s) || command.target !== stops[s.stop][1]) return state;
      if (before[s.stop]) show(s, before[s.stop], "begin");
      else begin(s);
      break;
    case "finished":
      if (s.phase !== "cue" || s.cue?.id !== command.cueId) return state;
      if (s.lines?.length) show(s, s.lines, s.after);
      else {
        const end = s.after;
        delete s.cue;
        delete s.lines;
        delete s.after;
        s.phase = "walk";
        if (end === "begin") begin(s);
      }
      break;
    case "pair":
      if (!safe || !chooseFriend(s, command.friend, command.waiting)) return state;
      break;
    case "growth":
      if (!safe || !s.roster.includes(command.friend) || !(s.marks[command.friend] >= 10) ||
          s.grown.includes(command.friend)) return state;
      s.offers = s.offers?.filter(id => id !== command.friend);
      if (command.grow) s.grown.push(command.friend);
      break;
    case "replay":
      if (!safe || !rides.some((n,i) => i === command.route && n < s.stop) || !has("ride:" + command.route)) return state;
      board(s, command.route, true);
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
      s.purse.crystals += r.bank;
      s.purse.coins += Math.floor(r.bank / 4);
      if (!r.replay) {
        earn(s, "ride:" + r.route, 25, 10);
        s.map = arrivals[r.route];
        advance(s);
      } else s.phase = "walk";
      if (r.secret && [1, 4].includes(r.route) && earn(s, r.route === 4 ? "vaultKey" : "secretTrack", 15, 12))
        show(s, [r.route === 4 ? "eastKey" : "eastShortcut"]);
      break;
    }
    case "load":
      if (s.phase !== "load" || !accept(s, command.result)) return state;
      break;
    case "fight":
      if (s.phase !== "fight" || !resolve(s, command.result)) return state;
      break;
    case "loadCart": {
      const f = s.fight;
      if (s.phase !== "fight" || !f || f.encounter === "wild" || f.charge || f.signal || f.outcome !== "playing") return state;
      const attempt = ((f.detail as {attempt?: number})?.attempt ?? 0) + 1;
      const items = f.encounter === "clatter" ? ["C03", "C05", "C09"] : ["D08", "D11", "D02", "D05"];
      load(s, items[(attempt - 1) % items.length], "combat", attempt);
      break;
    }
    case "retry":
      if (s.phase !== "fight" || s.fight?.outcome !== "lost") return state;
      {
        const detail = s.fight.detail;
        encounter(s, s.fight.encounter);
        s.fight.detail = detail;
      }
      break;
    case "side": {
      const bench = command.item === "MTE";
      if (!safe || (bench ? s.map !== "repair" || scraps(s.rewards) < 2 || has("forked")
        : s.map !== "station" || has(command.item === "C02" ? "job:9" : "job:11"))) return state;
      load(s, command.item, bench ? "bench" : "side");
      break;
    }
    case "vault":
      if (!safe || s.map !== "vault" || !has("vaultKey") || !earn(s, "treasure", 15, 15)) return state;
      show(s, [...(!s.gear.trim ? ["eastTrim"] : []), "eastChest", ...(refund(s, "buy2") ? ["eastRefund"] : [])]);
      s.gear.trim = true;
      break;
    case "siding":
      if (!safe || s.map !== "yard" || s.stop < 16 || has("repaired:crawler")) return state;
      encounter(s, "wild");
      break;
    case "care":
      if (s.phase !== "fight" || s.fight?.encounter !== "wild") return state;
      load(s, "A01", "wild");
      break;
    case "invite":
    case "decline":
      if (s.cue?.id !== "eastInvite" || !has("repaired:crawler")) return state;
      if (command.type === "invite" && earn(s, "invited:crawler")) s.roster.push("crawler");
      delete s.cue;
      delete s.lines;
      delete s.after;
      s.phase = "walk";
      break;
  }
  s.lastActionId = command.id;
  return s;
}

// Temporary producers for the isolated A worktree. They issue the same
// stamped results as B–E. No synthetic answer goes into the learning book.
export function sample(s: EastState, action: string): EastCommand | RouteAction | undefined {
  const token = stamp(s);
  if (s.phase === "cue" && s.cue && action === "next")
    return { ...token, type: "finished", cueId: s.cue.id };
  if (s.phase === "ride" && s.ride && ["left", "right", "arrive"].includes(action)) {
    const r = s.ride;
    const secret = r.route === 1 ? action === "left" : r.route === 4 && action === "right";
    return { ...token, type: "ride", result: { ...r, arrival: true, secret,
      bank: r.bank + (secret ? 5 : 4) } };
  }
  if (s.phase === "load" && s.job) {
    const job = s.job;
    if (action === "fill") return { ...token, type: "load", result: { ...job, draft: { filled: true } } };
    if (action === "check" && (job.draft as {filled?: boolean})?.filled)
      return { ...token, type: "load", result: { ...job, outcome: "accepted" } };
  }
  if (s.phase !== "fight" || !s.fight) return;
  const f = structuredClone(s.fight);
  if (f.outcome === "lost") return action === "retry" ? { ...token, type: "retry" } : undefined;
  if (action === "loadCart" || action === "care") return { ...token, type: action };
  if (action === "snack" && f.hp < f.max && !f.cues.includes("snack")) {
    const food = snack(f.hp, f.max, f.gear.snacks, false);
    f.hp = food.hp;
    f.gear.snacks = food.stock;
    f.cues.push("snack");
  } else if (f.encounter === "wild") {
    if (action === "run" && !f.die) {
      f.die = seededTurn("siding-" + token.id, f.seed)(1, 6);
    } else if (action === "roll" && f.die) {
      if (f.die >= 4) f.outcome = "escaped";
      else {
        f.hp = Math.max(0, f.hp - f.cost);
        f.cost = 2;
        if (!f.hp) f.outcome = "lost";
        delete f.die;
      }
    } else if (action === "strike" && !f.die) f.outcome = "won";
    else return;
  } else if (action === "launch" && f.charge) {
    f.charge = false;
    f.signal = f.encounter === "foreman" ? "reverse" : "clear";
    f.parts.main = f.encounter === "foreman" ? 18 : 15;
  } else if (action === "reverse" && f.signal === "reverse") f.signal = "guard";
  else if (action === "guard" && f.signal === "guard") f.signal = "clear";
  else if (action === "strike" && f.signal === "clear") {
    f.parts.main = 0;
    f.outcome = "won";
  } else return;
  return { ...token, type: "fight", result: f };
}

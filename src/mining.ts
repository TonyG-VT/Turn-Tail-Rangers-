import { growthBonus, type Growth } from "./growth";
import { damageTaken } from "./battle";
import { escapeDie } from "./reeds";
import type { FightMove, FightResult, FightStart } from "./east/contract";

export const mates = {
  fox: ["Sizzle", "Flame Leap"],
  turtle: ["Pebble", "Shell Guard"],
  bat: ["Whisk", "Distract"],
  pup: ["Crumb", "Pounce"],
  claw: ["Copperclaw", "Pinch"],
  bun: ["Dandelion", "Heal"],
};
export type Mate = keyof typeof mates;
export type Action = "hit" | "guard" | "snack" | "ram" | "mirror";
export type Enemy = "clatter" | "foreman";
export type Target = "main" | "left" | "right";
export type Clash = {
  enemy: Enemy;
  hp: number;
  max: number;
  main: number;
  left: number;
  right: number;
  armor: number;
  shield: number;
  round: number;
  mate: Mate;
  specials: Mate[];
  snack: boolean;
  mirror: boolean;
  charge: boolean;
  spent: boolean;
  target: Target;
  hero?: Action;
  pet?: boolean;
  log: string;
  last: string;
  lost: boolean;
  won: boolean;
  reflects: number;
  help: number;
};
export function clash(
  enemy: Enemy,
  mate: Mate,
  gear: boolean,
  help = 0,
): Clash {
  const boss = enemy === "foreman",
    max = (boss ? 12 : 10) + (gear ? 2 : 0);
  return {
    enemy,
    mate,
    hp: max,
    max,
    main: boss ? 36 : 24,
    left: boss ? 5 : 0,
    right: boss ? 5 : 0,
    armor: 2,
    shield: help,
    round: 1,
    specials: [],
    snack: true,
    mirror: false,
    charge: false,
    spent: false,
    target: "main",
    log: boss
      ? "The left arm hits you. The right arm repairs his armor."
      : "Clatter’s armor softens your hits. Copperclaw can pull it off.",
    last: "",
    won: false,
    lost: false,
    help,
    reflects: 0,
  };
}
export const incoming = (b: Clash) =>
  (b.enemy === "foreman"
    ? b.round % 3 === 2
      ? 6
      : 3
    : b.round % 3 === 2
      ? 5
      : 2) + (b.left > 0 ? 1 : 0);
export function penalty(b: Clash) {
  if (b.lost || b.won) return;
  b.hp = Math.max(0, b.hp - 3);
  b.round++;
  b.lost = !b.hp;
  b.log = "You lost three hearts. Let’s look at the cargo together.";
  b.last = "miss";
}
export function turn(before: Clash, hero: Action, power: boolean, run?: Growth) {
  const b = structuredClone(before);
  if (
    b.won ||
    b.lost ||
    (power && b.specials.includes(b.mate)) ||
    (hero === "snack" && !b.snack) ||
    (hero === "mirror" && b.mirror) ||
    (hero === "ram" && !b.charge)
  )
    throw Error("That move is unavailable");
  let notes: string[] = [];
  const target = b.target;
  const attacking = b.round % 3 === 2;
  function hurt(t: Target, n: number, pierce = false, bonus = 0) {
    if (!b[t]) return;
    // Apply growth after armor, so even a one-point team hit gets stronger.
    const base = t === "main" && !pierce ? Math.max(1, n - b.armor) : n;
    const amount = Math.min(b[t], base + bonus);
    b[t] -= amount;
    notes.push(
      (t === "main"
        ? b.enemy === "clatter"
          ? "Clatter"
          : "The Foreman"
        : t === "left"
          ? "Left arm"
          : "Right arm") +
        " −" +
        amount,
    );
  }
  let dodge = false;
  const ally = () => {
    const bonus = growthBonus(b.mate, run);
    if (!power) {
      hurt(b[target] ? target : "main", 2, false, bonus);
      return;
    }
    b.specials.push(b.mate);
    switch (b.mate) {
      case "claw":
        b.armor = 0;
        hurt(target, 3, true);
        notes.push("Armor off");
        break;
      case "fox":
        hurt(target, 6, false, bonus);
        break;
      case "turtle":
        b.shield += 5;
        notes.push("+5 shield");
        hurt(target, 2, false, bonus);
        break;
      case "pup":
        hurt(target, 5, true);
        break;
      case "bat":
        dodge = true;
        hurt(target, 3, true, bonus);
        break;
      case "bun":
        b.hp = Math.min(b.max, b.hp + 3);
        notes.push("Healed");
        break;
    }
  };
  if (hero === "hit") {
    ally();
    if (b.main) hurt(b[target] ? target : "main", 4);
  }
  if (hero === "ram") {
    b.charge = false;
    hurt(target, 12, true);
    if (b.main) ally();
  }
  if (hero === "snack") {
    b.hp = Math.min(b.max, b.hp + 3);
    b.snack = false;
    notes.push("Healed");
    ally();
  }
  if (hero === "mirror") {
    b.mirror = true;
    notes.push("Mirror raised");
    ally();
  }
  let hit = 0;
  if (b.main > 0) {
    if (hero === "guard" && b.mirror && attacking) {
      b.mirror = false;
      b.reflects++;
      hurt("main", 10, true);
      notes.push("Reflected!");
    } else if (!dodge) {
      const dmg = Math.max(0, incoming(b) - (hero === "guard" ? 4 : 0));
      const saved = Math.min(dmg, b.shield);
      b.shield -= saved;
      hit = dmg - saved;
      b.hp = Math.max(0, b.hp - hit);
      notes.push(hit ? "Team −" + hit : "Blocked!");
    } else notes.push("Dodged!");
    if (hero === "guard" && b.hp && b.main) hurt(target, 2, true);
    if (b.right && b.round % 3 === 0 && b.main && b.armor < 2) {
      b.armor++;
      notes.push("Armor repaired");
    }
  }
  if (!b[b.target]) b.target = "main";
  b.round++;
  b.hero = undefined;
  b.pet = undefined;
  b.won = !b.main;
  b.lost = !b.hp;
  b.log = notes.join("  ·  ");
  b.last = hero;
  return b;
}

// Eastbank. The original Clash entry points above still serve the old railway.
// The route saves the result first. Events only describe how to play it back.
export type FightEvent = {
  kind: "close" | "charge" | "roll" | "heal" | "shield" | "strip" | "hold" |
    "cart" | "bounce" | "strike" | "friend" | "open" | "repair" | "hit" |
    "dodge" | "block" | "counter" | "warning" | "reverse" | "care";
  target?: string;
  amount?: number;
  incoming?: number;
  absorbed?: number;
  saved?: number;
};
type Signal = "rush" | "reverse" | "guard";
type Continuation = {
  active: string;
  aim?: string;
  friendAim?: string;
  switched: boolean;
  specials: string[];
  shellReady: boolean;
  shield: number;
  charm: boolean;
  snack: boolean;
  foodSpent?: "snack" | "berry";
  recovering: boolean;
  dodge: boolean;
  leftSpent: boolean;
  rightSpent: boolean;
  stage: 1 | 2;
  launched: boolean;
  exchanges: number;
  rushDone: boolean;
  beltDone: boolean;
  losses: number;
  rolls: number;
  misses: number;
  bounces: number;
  events: FightEvent[];
  forecast?: FightEvent[];
};
// Optional fields carried from Millbrook by the route.
type Supplies = FightStart["gear"] & { storedShield?: boolean; berry?: boolean };
export type MineFight = FightResult & { gear: Supplies; detail: Continuation; signal?: Signal };

function open(f: MineFight) {
  const p = f.parts;
  if (f.encounter === "clatter") return !p.plate;
  if (f.encounter === "foreman") return !p.left || !p.right;
  return true;
}
function intention(f: MineFight) {
  if (f.signal) return f.signal === "rush" ? 5 : 6;
  return f.parts.left && !f.detail.leftSpent ? 4 : 2;
}
function damage(f: MineFight, n: number) {
  const d = f.detail;
  return damageTaken({ hp: f.hp, shield: d.shield, shellReady: d.shellReady,
    pin: f.gear.shell === "worn" ? "shell" : undefined, charm: d.charm }, d.dodge ? 0 : n);
}
function ready(f: MineFight) {
  f.exposed = Object.keys(f.parts).filter(k => f.parts[k] > 0 && (k !== "main" || open(f)));
  f.cost = f.outcome === "playing" ? damage(f, intention(f)).hurt : 0;
  return f;
}
function begin(start: FightStart): MineFight {
  const { encounter, pair, seed, grown, marks } = structuredClone(start);
  const gear: Supplies = {...start.gear};
  const boss = encounter === "foreman", wild = encounter === "wild";
  const max = (boss ? 12 : 10) + (gear.padding || (boss && gear.lining) ? 2 : 0);
  const parts: Record<string, number> = boss ? { main: 36, left: 5, right: 5, plate: 0 }
    : wild ? { main: 6 } : { main: 24, plate: 2 };
  const charm = gear.charms > 0;
  return ready({
    encounter, pair, seed, gear, grown, marks, hp: max, max, parts,
    charge: false, exposed: [], cost: 0, outcome: "playing",
    cues: boss ? ["row47.1", "row47.2", "row47.3"] : wild ? ["row62.1", "row62.2", "row62.3"] : ["row42.1"],
    detail: {
      active: pair[0], switched: false, specials: [], shellReady: gear.shell === "worn",
      shield: Number(charm) + Number(!!gear.storedShield), charm, snack: true, recovering: false, dodge: false,
      leftSpent: false, rightSpent: false, stage: 1, launched: false, exchanges: 0,
      rushDone: false, beltDone: false, losses: 0, rolls: 0, misses: 0, bounces: 0, events: [],
    },
  });
}

function draft(before: MineFight): MineFight {
  const f = structuredClone(before);
  f.cues = [];
  f.detail.events = [];
  delete f.detail.forecast;
  return f;
}

// Look ahead with the same arithmetic used at contact. The snapshot, including
// the Run seed and number of rolls, stays put. Never reveal the next die.
export function preview(input: FightStart | FightResult, move?: FightMove): MineFight {
  const f = "hp" in input ? ready(structuredClone(input) as MineFight) : begin(input);
  delete f.detail.forecast;
  if (!move || move.move === "run") return f;
  const next = resolveTurn(f, move);
  if (next !== f) {
    f.detail.forecast = next.detail.events;
    f.cost = next.detail.events.find(e => e.kind === "hit")?.amount ?? 0;
  }
  return f;
}

function warn(f: MineFight, signal: Signal) {
  f.signal = signal;
  f.detail.events.push({kind: "warning", target: signal});
  f.cues.push(signal === "rush" ? "row70.1" : signal === "guard" ? "row70.3" : "row48.1");
}

function receive(f: MineFight, incoming: number, block = false) {
  const d = f.detail;
  if (block) {
    d.events.push({kind: "block", incoming});
    return;
  }
  const {hurt, absorb, saved, cracked} = damage(f, incoming);
  d.events.push({kind: d.dodge ? "dodge" : "hit", incoming, amount: hurt, absorbed: absorb, saved});
  d.dodge = false;
  d.shield -= absorb;
  if (cracked) {
    d.charm = false;
    f.gear.charms--;
  }
  if (f.gear.storedShield && absorb > Number(cracked)) f.gear.storedShield = false;
  if (saved) {
    d.shellReady = false;
    f.cues.push(saved === 1 ? "row67.3" : "row67.4");
  }
  f.hp -= hurt;
  if (f.hp) return;
  f.outcome = "lost";
  if (d.foodSpent) {
    if (d.foodSpent === "berry") f.gear.berry = true;
    else f.gear.snacks++;
    delete d.foodSpent;
  }
  f.cues.push("row72.1");
  if (++d.losses >= 2) f.cues.push(f.signal && f.signal !== "reverse" ? "row72.2" : "row72.3");
}
function ordinary(f: MineFight, block = false, hold = false) {
  const d = f.detail;
  receive(f, intention(f), block);
  if (f.parts.left) d.leftSpent = true;
  if (f.hp && f.parts.right && !d.rightSpent && open(f)) {
    d.rightSpent = true;
    if (!hold) {
      f.parts.plate = 2;
      d.events.push({kind: "repair", target: "plate", amount: 2});
    }
  }
}

// What gets past the armor, in the words Help uses.
const opening = (f: MineFight) =>
  f.encounter === "foreman" ? "row69.5" : f.pair.includes("claw") ? "row69.2" : "row69.3";

function finish(f: MineFight) {
  f.detail.switched = false;
  // Let the first bounce speak for itself. Still stuck after another one, say what works.
  if (f.hp && !f.signal && f.detail.bounces > 1 &&
      f.detail.events.some(e => e.kind === "bounce" && e.target !== "friend"))
    f.cues.push(opening(f));
  if (!f.parts.main) {
    f.outcome = "won";
    if (f.encounter !== "wild") f.cues.push(f.encounter === "foreman" ? "row48.2" : "row42.3");
  }
  return ready(f);
}

export function rollRun(input: FightResult): MineFight {
  const before = input as MineFight;
  if (before.encounter !== "wild" || before.outcome !== "playing" || before.die) return before;
  const f = draft(before);
  f.die = escapeDie("siding", f.seed, ++f.detail.rolls);
  f.detail.events.push({kind: "roll", amount: f.die});
  if (f.die >= 4) {
    f.outcome = "escaped";
    f.cues.push("row62.4");
  } else {
    f.cues.push("row62.5");
    ordinary(f);
  }
  return finish(f);
}

// Aim at a specific part. Neither a broken target nor the excess from a
// broken arm can move the second arrow to the core.
function hit(f: MineFight, kind: "cart" | "strike" | "friend" | "counter",
             target: string, power: number, bonus = 0) {
  const d = f.detail, p = f.parts;
  if (!p[target]) return;
  if (target === "main" && !open(f)) {
    if (!d.events.some(e => e.kind === "bounce")) {
      d.events.push({kind: "bounce", target: kind});
      d.bounces++;
      if (f.encounter === "foreman") f.cues.push("row69.4");
      else if (kind === "cart") f.cues.push("row69.1");
    }
    return;
  }
  const closed = !open(f);
  let floor = 0;
  if (target === "main") {
    if (p.plate) {
      const paid = Math.min(power, p.plate);
      p.plate -= paid;
      power -= paid;
      d.events.push({kind: "strip", target: "plate", amount: paid});
    }
    // Even the strongest pair can't skip the launch or a pending obstacle.
    if (f.encounter === "foreman" && !d.launched) floor = 19;
    if (f.encounter === "clatter" && !d.rushDone) floor = 1;
  }
  const amount = Math.min(p[target] - floor, power > 0 ? power + bonus : 0);
  p[target] -= amount;
  d.events.push({kind, target, amount});
  if (closed && open(f)) {
    d.events.push({kind: "open", target: "main"});
    if (f.encounter === "foreman") f.cues.push("row69.6");
  }
}

const talents: Record<string, string> = {
  fox: "flame", turtle: "shield", bat: "dodge", bun: "dodge", pup: "pounce",
  claw: "pinch", swimmer: "heal",
};
const learned: Record<string, string> = {
  claw: "hold", bun: "heal", turtle: "shove",
};

export function friendMoves(f: MineFight) {
  const d = f.detail, id = d.active;
  if (d.specials.includes(id)) return ["basic"];
  const choices = [talents[id]];
  if (f.marks[id] >= 3) choices.push(learned[id]);
  return ["basic", ...choices.filter(move => {
    switch (move) {
      case "pinch": return !!f.parts.plate;
      case "pounce": return f.encounter === "foreman" && !!f.parts.plate;
      case "shove": case "hold": return !!f.parts.right && !d.rightSpent;
      case "shield": return d.shield < 4;
      case "heal": return f.hp < f.max;
      case "dodge": return !d.dodge;
      default: return !!move;
    }
  })];
}
function boost(f: MineFight, kind: "heal" | "shield", points: number) {
  const amount = Math.min(points, kind === "heal" ? f.max - f.hp : 4 - f.detail.shield);
  if (kind === "heal") f.hp += amount;
  else f.detail.shield += amount;
  f.detail.events.push({kind, amount});
}
function growth(f: MineFight) {
  const id = f.detail.active;
  return ["fox", "turtle", "bat"].includes(id) && f.grown.includes(id) ? 1 : 0;
}

function pair(f: MineFight, move: FightMove) {
  const d = f.detail, cart = move.move === "cart", lift = move.move === "lift";
  const special = move.friendMove ?? "basic";
  const strip = ["pinch", "pounce"].includes(special);
  const hold = special === "hold" || special === "shove";
  const target = lift ? "plate" : (move.target ?? "main");
  const aim = strip ? "plate" : (move.friendTarget ?? (lift ? "main" : target));
  const valid = (key: string) => ["main","left","right"].includes(key) && f.parts[key] > 0;
  if ((!lift && !valid(target)) || (!strip && !valid(aim)) ||
      (strip && move.friendTarget && move.friendTarget !== "plate") ||
      !friendMoves(f).includes(special)) return false;
  if (!lift) d.aim = target;
  if (!strip) d.friendAim = aim;
  if (cart) {
    f.charge = false;
    d.launched = true;
  }
  if (special !== "basic") d.specials.push(d.active);
  function removePlate() {
    if (!f.parts.plate) return;
    d.events.push({kind: "strip", target: lift ? "rail" : "plate", amount: f.parts.plate});
    f.parts.plate = 0;
  }
  function ranger() {
    if (lift) removePlate();
    else hit(f, cart ? "cart" : "strike", target, cart ? 6 : d.launched ? 4 : 2);
  }
  function friend() {
    if (!f.parts.main) return;
    if (strip) return removePlate();
    if (special === "shield") boost(f, "shield", 3);
    if (special === "dodge") d.dodge = true;
    if (hold) d.events.push({kind: "hold", target: "right"});
    const match = special !== "basic" && aim === "main" && open(f) &&
      ((f.encounter === "foreman" && d.active === "turtle") ||
       (f.encounter === "clatter" && ["swimmer", "claw"].includes(d.active)));
    if (special === "heal") {
      boost(f, "heal", 3);
      if (match) hit(f, "friend", aim, 2);
    } else hit(f, "friend", aim, (special === "flame" ? 3 : 1) + (match ? 2 : 0), growth(f));
  }
  if (target !== "main") ranger();
  if (aim !== "main") friend();
  if (target === "main") ranger();
  if (aim === "main") friend();
  if (!f.parts.main) return true;
  if (f.encounter === "foreman" && f.parts.main <= 18 && d.stage === 1) {
    d.stage = 2;
    d.leftSpent = d.rightSpent = false;
    warn(f, "reverse");
  } else {
    ordinary(f, false, hold);
    if (f.encounter === "clatter" && d.launched && ++d.exchanges === 2 && f.hp) warn(f, "rush");
  }
  return true;
}

function signalTurn(f: MineFight, move: string) {
  const d = f.detail;
  if (f.signal === "reverse" && move === "reverse") {
    d.events.push({kind: "reverse"});
    hit(f, "friend", "main", 1, growth(f));
    boost(f, "shield", 3);
    warn(f, "guard");
  } else if (f.signal !== "reverse" && move === "guard") {
    receive(f, intention(f), true);
    const rush = f.signal === "rush";
    if (rush) d.rushDone = true;
    else d.beltDone = true;
    delete f.signal;
    hit(f, "counter", "main", rush ? 3 : 6);
  } else {
    receive(f, intention(f));
    if (f.hp) {
      if (f.signal === "reverse") f.cues.push("row70.2");
      else warn(f, f.signal!);
    }
  }
}

// Invalid input returns the original object. The route stamps all commits,
// including Load results and the acknowledgement of a settled die face.
export function resolveTurn(input: FightResult, move: FightMove): MineFight {
  const before = input as MineFight;
  const action = move.move;
  if (action === "run") return rollRun(before);
  if (action === "retry" && before.outcome === "lost") {
    const f = begin(before);
    const {losses, rolls, misses, launched, bounces} = before.detail;
    Object.assign(f.detail, {losses, rolls, misses, bounces});
    f.charge = before.charge || launched;
    if (f.charge) f.cues = [];
    return f;
  }
  if (before.outcome !== "playing") return before;
  const f = draft(before), d = f.detail;
  if (f.die) {
    if (action !== "continue") return before;
    delete f.die;
    return f;
  }
  const wild = f.encounter === "wild";
  if (action === "switch" || action === "undo") {
    if (d.switched !== (action === "undo")) return before;
    d.active = f.pair[d.active === f.pair[0] ? 1 : 0];
    d.switched = !d.switched;
    return f;
  }
  if (move.friend && move.friend !== d.active) return before;
  if (action === "help") {
    if (f.signal === "reverse") f.cues.push("row70.2");
    else if (f.signal) f.cues.push(f.signal === "rush" ? "row70.1" : "row70.3");
    else if (!open(f) && d.bounces)
      f.cues.push(opening(f));
    else return before;
    return f;
  }
  if (action === "snack") {
    if (!d.snack || f.hp === f.max) return before;
    d.snack = false;
    if (f.gear.berry) {
      d.foodSpent = "berry";
      f.gear.berry = false;
    } else if (f.gear.snacks > 0) {
      d.foodSpent = "snack";
      f.gear.snacks--;
    }
    boost(f, "heal", d.foodSpent === "berry" ? 4 : 3);
    return ready(f);
  }
  // The optional siding repair is a safe job. C keeps an unfinished load
  // open for help. There is no attack, power-up or invitation on this path.
  if (action === "care" && wild && move.load === "accepted") {
    f.outcome = "repaired";
    d.events.push({kind: "care"});
    return finish(f);
  }
  if (action === "load") {
    if (wild || f.signal || f.charge || d.launched || d.recovering ||
        (move.load !== "accepted" && move.load !== "missed")) return before;
    d.events.push({kind: "close"});
    if (move.load === "accepted") {
      f.charge = true;
      d.events.push({kind: "charge"});
      return ready(f);
    }
    d.misses++;
    d.recovering = true;
    ordinary(f);
    if (f.hp) f.cues.push("row71.1");
    return finish(f);
  }
  // A switch, help or a snack cannot replace the round between loads.
  d.recovering = false;
  if (f.signal) {
    if (!["strike", "guard", "reverse"].includes(action)) return before;
    signalTurn(f, action);
  } else if (action === "guard") {
    ordinary(f, true);
  } else {
    if (action === "cart" && !f.charge) return before;
    if (action === "lift" && (f.encounter !== "clatter" || !f.parts.plate)) return before;
    if (!["cart", "strike", "lift"].includes(action) || !pair(f, move)) return before;
  }
  return finish(f);
}

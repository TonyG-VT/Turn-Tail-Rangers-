import { growthBonus, type Growth } from "./growth";

export type Route = "mirror" | "spring";
export type Friend = "fox" | "turtle" | "bat" | "pup";
export const friends: Record<Friend, [string, string, string, string, string]> =
  {
    fox: ["Sizzle", "Bite", "Flame Leap", "3 damage", "fire"],
    turtle: ["Pebble", "Bump", "Shell Guard", "3 shield + 1 hit", "shield"],
    bat: ["Whisk", "Wing Tap", "Distract", "Dodge a hit", "bat"],
    pup: ["Crumb", "Nip", "Pounce", "Knock it down", "bell"],
  };
export const strikeName = "Strike";
export type Hero = "strike" | "guard" | "snack";
export type Pet = "bite" | "flame" | "shove";
export type Pin = "shell" | "hook";
export type CreekTarget = "swimmer" | "leaf";
export const bellMax = 9;
export type Fight = {
  berry?: boolean;
  healed?: boolean;
  hp: number;
  max: number;
  enemy: number;
  shield: number;
  round: number;
  snack: boolean;
  leap: boolean;
  route?: Route;
  outcome?: "reflected" | "won" | "lost";
  boss: boolean;
  bell: number;
  bounces?: number;
  refillPaused?: boolean;
  aimBell: boolean;
  friendBell?: boolean;
  benchLeap?: boolean;
  legacyRefill?: boolean;
  friend: Friend;
  switched: boolean;
  reflected: boolean;
  mirrorRound?: number;
  // Optional on saves made before Nell gave the glove.
  aimed?: boolean;
  charm?: boolean;
  earned?: Route;
  earnedBonus?: number;
  rush?: boolean;
  unlocked?: boolean;
  pin?: Pin;
  shellReady?: boolean;
  // At the creek, enemy is the swimmer. Zero leaf means the partner fled.
  leaf?: number;
  target?: CreekTarget;
  friendTarget?: CreekTarget;
  losses?: number;
};
export function start(
  jacket = false,
  shield = 0,
  friend: Friend = "fox",
  boss = false,
  pin?: Pin,
): Fight {
  const max = jacket || boss ? 10 : 8;
  return {
    max,
    hp: max,
    enemy: boss ? 24 : 18,
    shield,
    round: boss ? 1 : 0,
    snack: true,
    leap: boss,
    boss,
    bell: boss ? bellMax : 0,
    aimBell: false,
    friend,
    switched: false,
    reflected: false,
    ...(pin === "shell" && { pin, shellReady: true }),
    aimed: false,
    ...(boss
      ? { bounces: 0, friendBell: false, benchLeap: true }
      : { charm: shield > 0 }),
  };
}

const swimmerMax = 5;
export function startCreek(friend: Friend, pin?: Pin): Fight {
  return {
    ...start(true, 0, friend, false, pin),
    enemy: swimmerMax,
    leaf: 3,
    round: 1,
    leap: true,
    snack: false,
  };
}

function present(f: Fight, target?: CreekTarget) {
  return target === "leaf" ? !!f.leaf : target === "swimmer" && !!f.enemy;
}

export function aimCreek(
  f: Fight,
  target: CreekTarget,
  friendOnly = false,
): Fight {
  if (f.leaf === undefined || f.outcome || !present(f, target))
    throw Error("No creek target");
  const ranger = friendOnly ? f.target : target;
  return { ...f, target: ranger, friendTarget: target, aimed: !!ranger };
}

export function aimBrack(
  f: Fight,
  target: "bell" | "boss",
  friendOnly = false,
): Fight {
  const bell = target === "bell";
  if (!f.boss || f.outcome || (bell && !f.bell)) throw Error("No mill target");
  return {
    ...f,
    aimed: true,
    aimBell: friendOnly ? f.aimBell : bell,
    friendBell: bell,
  };
}

// A second tap undoes the switch. The two special uses belong to the
// friends, so switching back after Go cannot refresh a spent Pounce.
export function switchBrack(f: Fight, starter: Friend): Fight {
  if (!f.boss || f.outcome || starter === "pup") throw Error("No switch");
  return {
    ...f,
    friend: f.friend === "pup" ? starter : "pup",
    switched: !f.switched,
    leap: f.benchLeap ?? true,
    benchLeap: f.leap,
  };
}

export function needsRefill(f: Fight) {
  return (
    f.leaf === undefined &&
    !f.outcome &&
    !f.route &&
    !f.refillPaused &&
    f.round >= 2 &&
    (!f.bell || !!f.legacyRefill)
  );
}

// Restore the old implicit aim, without replaying even a single paid hit.
export function restoreFight(f: Fight, bonus = f.boss ? 2 : 1): Fight {
  // Keep already-paid hearts, remaining bell health and old shield balances.
  // A B9c shell on an earned refill was already paid out as shields.
  if (f.pin === "hook") f = { ...f, pin: undefined, shellReady: false };
  if (
    f.pin === "shell" &&
    f.bounces === undefined &&
    (f.shellReady === undefined || (f.boss && f.route && f.shellReady))
  )
    f = { ...f, shellReady: !f.route && f.round <= 1 };
  if (f.boss && f.bounces === undefined)
    f = { ...f, bounces: f.bell && f.round > 1 ? 1 : 0 };
  if (f.leaf !== undefined || f.aimed !== undefined) return f;
  if (f.boss) {
    // Before B7, round two offered a refill even with the bell still up.
    // Let a child finish that board without losing the turns already paid.
    return {
      ...f,
      aimed: true,
      friendBell: f.aimBell,
      benchLeap: !f.switched,
      switched: false,
      earned: f.route,
      earnedBonus: f.route ? bonus : undefined,
      legacyRefill: !!f.bell && f.round >= 2 && !f.route,
    };
  }
  return {
    ...f,
    aimed: f.round > 0,
    charm: f.round <= 1 && f.shield > 0,
    leap: false,
    earned: f.route,
    // Older gloves could have a different remainder than today's 7 + 4.
    earnedBonus: f.route ? bonus : undefined,
    rush: f.route === "mirror" || (f.route === "spring" && f.enemy <= 6),
  };
}
export function aim(f: Fight): Fight {
  if (f.boss || f.leaf !== undefined || f.outcome) throw Error("No beetle");
  return { ...f, aimed: true };
}
export function opening(f: Fight): Fight {
  if (!f.aimed || f.round || f.outcome) throw Error("Flip unavailable");
  return { ...f, enemy: f.enemy - 3, round: 1 };
}
export function retry(f: Fight, pin: Pin | null | undefined = f.pin): Fight {
  if (f.outcome !== "lost") throw Error("No defeat");
  if (f.leaf !== undefined)
    return { ...startCreek(f.friend, pin ?? undefined), losses: f.losses };
  return {
    ...start(
      f.max === 10,
      0,
      f.boss ? "pup" : f.friend,
      f.boss,
      pin ?? undefined,
    ),
    // Keep the bell target and Pounce available after the child discovered
    // them. Older fights can have a fallen bell without a bounce counter.
    ...(f.boss && (f.bounces || !f.bell) ? { bounces: 1 } : {}),
    berry: f.berry,
    earned: f.earned ?? f.route,
    earnedBonus: f.earnedBonus,
  };
}
export function takeJacket(f: Fight): Fight {
  if (f.boss || f.leaf !== undefined || !f.outcome || f.outcome === "lost")
    throw Error("No jacket");
  return f.max === 10 ? f : { ...f, max: 10, hp: 10 };
}

// Mirror and Pebble share Brack's four shield slots.
function addShields(f: Fight, count: number) {
  return f.boss ? Math.min(4, f.shield + count) : f.shield + count;
}

export function flip(f: Fight, route: Route, bonus = f.boss ? 2 : 1): Fight {
  if (!needsRefill(f) || !Number.isInteger(bonus) || bonus < 1 || bonus > 8)
    throw Error("Invalid power");
  const bell = f.bell;
  const damage = route === "spring" && !bell ? bonus : 0;
  return {
    ...f,
    bell,
    aimBell: !!bell && f.aimBell,
    route,
    mirrorRound: f.round,
    enemy: Math.max(1, f.enemy - damage),
    shield: addShields(f, route === "mirror" ? bonus : 0),
    earned: route,
    earnedBonus: bonus,
    ...(f.boss
      ? { friendBell: !!bell && !!f.friendBell, legacyRefill: false }
      : { rush: route === "mirror" }),
  };
}
export const rushing = (f: Fight) =>
  f.boss ? !f.outcome && !!f.route && !f.bell && f.enemy <= 10 : !!f.rush;
export const reflecting = (f: Fight) =>
  f.route === "mirror" && !f.reflected && !f.outcome && (!f.boss || rushing(f));
export function intent(f: Fight) {
  if (f.leaf !== undefined) return f.enemy ? 2 : 0;
  if (rushing(f)) return f.boss ? 5 : 3;
  if (f.boss) return f.bell ? ((f.bounces ?? 0) < 2 ? 2 : 3) : 1;
  return f.round >= 2 && !f.route ? 1 : 2;
}

export function bellCue(f: Fight) {
  if (!f.bell) return "again";
  if (!f.bounces) return "newplan";
  if (f.bell < bellMax) return "again";
  return f.bounces > 1 && f.friend === "pup" && f.leap ? "bellPounce" : "bell";
}
// An ordinary hit or a wrong answer needs no advice about a charge.
export const lossCue = (f: Fight, ordinary = false) =>
  f.bell
    ? "lostBell"
    : ordinary
      ? "lostCharge2"
      : !f.boss
        ? "lost"
        : // No charge could have happened before the first power-up.
          !f.route
          ? "lostDrop"
          : "lostBoss";

// Guard and shields take the blow first. A fully blocked hit leaves the pin ready.
export function damageTaken(
  f: Pick<Fight, "hp" | "shield" | "pin" | "shellReady" | "charm">,
  incoming: number,
) {
  const absorb = Math.min(f.shield, incoming);
  const saved =
    f.pin === "shell" && f.shellReady ? Math.min(2, incoming - absorb) : 0;
  const hurt = Math.min(f.hp, incoming - absorb - saved);
  return {
    hurt,
    absorb,
    saved,
    shell: saved > 0,
    cracked: !!f.charm && absorb > 0,
  };
}
function takeHit(f: Fight, incoming: number) {
  const d = damageTaken(f, incoming);
  f.hp -= d.hurt;
  f.shield -= d.absorb;
  if (d.cracked) f.charm = false;
  if (d.shell) f.shellReady = false;
  return d;
}
export const missCost = (step: number) => (step === 1 ? 0 : step === 2 ? 2 : 1);
export const missRisk = (f: Fight) => damageTaken(f, missCost(f.boss ? 2 : 0));
export const brackMissCost = (f: Fight) => missRisk(f).hurt;
export const brackRisk = (f: Fight) => damageTaken(f, intent(f)).hurt;
export const snackHeal = (f: Fight) => Math.min(f.max - f.hp, f.berry ? 4 : 3);
export function missedTurn(f: Fight): Fight {
  if (!needsRefill(f)) throw Error("No pending charge");
  const next = { ...f, round: f.round + 1, refillPaused: true };
  takeHit(next, missCost(f.boss ? 2 : 0));
  if (!next.hp) next.outcome = "lost";
  return next;
}

type Hit = { target: "part" | "body"; damage: number; foe?: CreekTarget };
type Arrow = Hit & { source: "ranger" | "friend" };

// Preview and commit share one ordering. A broken part can't pass excess
// damage on to the body. A second arrow keeps its original destination.
export function pairHits(
  body: number,
  part: number,
  ranger: Hit | undefined,
  friend: Hit,
  covered = true,
  leaf = 0,
) {
  // A Snack heals before the first arrow. A blocked Strike, by contrast,
  // still needs its arrow even when it can't take any hearts.
  const arrows: Arrow[] = [];
  if (ranger) arrows.push({ source: "ranger", ...ranger });
  arrows.push({ source: "friend", ...friend });
  if (ranger?.target === "body" && friend.target === "part") arrows.reverse();
  for (const arrow of arrows) {
    if (arrow.target === "part") {
      arrow.damage = Math.min(arrow.damage, part);
      part -= arrow.damage;
    } else if (arrow.foe === "leaf") {
      arrow.damage = Math.min(arrow.damage, leaf);
      leaf -= arrow.damage;
    } else {
      arrow.damage = covered && part ? 0 : Math.min(arrow.damage, body);
      body -= arrow.damage;
    }
  }
  return arrows;
}

export function resolve(f: Fight, hero: Hero | "run", pet: Pet, run?: Growth) {
  const wild = f.leaf !== undefined;
  const guarding = hero === "guard";
  const caught = hero === "run";
  const shoved = pet === "shove";
  if (
    !f.round ||
    f.outcome ||
    needsRefill(f) ||
    (f.boss && !guarding && !f.aimed) ||
    (f.boss &&
      pet === "flame" &&
      f.friend === "pup" &&
      (!f.bell || !f.friendBell)) ||
    (!wild && !f.boss && (!f.aimed || hero === "snack" || pet === "flame")) ||
    (caught && (!wild || pet !== "bite")) ||
    (wild &&
      !guarding && !caught &&
      (!present(f, f.target) || !present(f, f.friendTarget))) ||
    (shoved && (f.friend !== "turtle" || !f.enemy || !f.leaf)) ||
    (guarding && pet !== "bite") ||
    (hero === "snack" && !f.snack) ||
    (pet !== "bite" && !f.leap)
  )
    throw Error("Move unavailable");
  const n = { ...f },
    special = pet === "flame" ? f.friend : null;
  if (f.boss) n.switched = false;
  if (f.refillPaused) n.refillPaused = false;
  const heal = hero === "snack" ? snackHeal(f) : 0;
  if (hero === "snack") n.snack = false;
  if (special || shoved) n.leap = false;
  n.hp += heal;
  if (special === "turtle") n.shield = addShields(f, 3);
  const strike =
    hero !== "strike"
      ? 0
      : f.route === "spring"
        ? 4
        : f.boss && f.route === "mirror"
          ? 3
          : 2;
  const hitsBell = hero === "strike" && f.aimBell && !!f.bell;
  const bitesBell = !guarding && !!f.friendBell && !!f.bell;
  // A heavy pair cannot skip the scrape. Even a low-heart B6 save has
  // to stop the rush, and ignoring it cannot end the fight by damage.
  const floor = f.boss ? Math.min(10, f.enemy) : !wild && !f.unlocked ? 1 : 0;
  const arrows = guarding || caught
    ? []
    : pairHits(
        f.enemy - floor,
        f.bell,
        f.boss && hero === "snack"
          ? undefined
          : {
              target: hitsBell ? "part" : "body",
              damage: strike,
              ...(wild && { foe: f.target }),
            },
        {
          target: bitesBell ? "part" : "body",
          damage: (special === "fox" || (special === "pup" && bitesBell) ? 3 : 1)
            + growthBonus(f.friend, run),
          ...(wild && { foe: f.friendTarget }),
        },
        true,
        f.leaf,
      );
  let hit = 0,
    bite = 0;
  for (const arrow of arrows) {
    if (arrow.target === "part") n.bell -= arrow.damage;
    else if (arrow.foe === "leaf") n.leaf! -= arrow.damage;
    else n.enemy -= arrow.damage;
    if (arrow.source === "ranger") hit = arrow.damage;
    else bite = arrow.damage;
  }

  if (f.boss && f.bell && !n.bell) {
    // A surviving body aim holds for the next pair. If both arrows
    // pointed at the fallen bell, the child needs to aim again.
    n.aimed = !(f.aimBell && f.friendBell);
    n.aimBell = n.friendBell = false;
  }
  const reflect = guarding && reflecting(f) && rushing(f);
  const skip = special === "bat";
  const progress = f.bell > n.bell;
  const bounced = !!n.bell && arrows.some((a) => a.target === "body");
  if (bounced) n.bounces = (f.bounces ?? 0) + 1;
  const scrape = f.boss && !rushing(f) && rushing(n);
  const posted = !n.enemy || shoved || scrape ? 0 : progress ? 1 : intent(f);
  // On a failed escape even a lone leaf bearer can splash. The party
  // makes no attacks and the creatures only get the one free hit.
  const splash = caught ? 2 : wild ? posted : 0;
  const incoming = skip ? 0 : wild ? splash : posted;
  const block = guarding ? incoming : 0;
  const { hurt, absorb, saved, shell, cracked } = takeHit(n, incoming - block);

  // The leaf supports only a living swimmer, after its splash. Dodge
  // avoids the water. Shove overturns the leaf and cancels both actions.
  const healed = !caught && splash && n.leaf ? Math.min(3, swimmerMax - n.enemy) : 0;
  n.enemy += healed;
  if (wild) {
    if (!present(n, n.target)) n.target = undefined;
    if (!present(n, n.friendTarget)) n.friendTarget = undefined;
    n.aimed = !!n.target && !!n.friendTarget;
    if (!n.hp) n.losses = (f.losses ?? 0) + 1;
  }

  // The rush lands on Guard before either the return or the lock breaks.
  if (f.boss && guarding && rushing(f)) {
    n.reflected = reflect;
    n.enemy = Math.max(1, n.enemy - (reflect ? 6 : 3));
    n.outcome = "won";
  } else if (reflect) {
    n.reflected = n.unlocked = true;
    n.rush = false;
    n.shield = 0;
    n.outcome = "reflected";
  } else if (guarding && n.hp && rushing(f)) {
    bite = 1;
    n.enemy--;
    n.rush = false;
    n.unlocked = true;
  } else if (!guarding && !f.boss && f.route === "spring" && !f.unlocked) {
    n.rush = true;
  }
  if (!n.bell) n.aimBell = false;
  if (!n.enemy && !n.leaf) n.outcome = "won";
  else if (!n.hp) n.outcome = "lost";
  else if (!n.outcome && (wild || !guarding || rushing(f) || f.refillPaused))
    n.round++;
  const next =
    needsRefill(n) && n.earned ? flip(n, n.earned, n.earnedBonus) : n;
  return {
    next,
    arrows,
    hit,
    bite,
    heal,
    healed,
    splash,
    shoved,
    reflect,
    block,
    absorb,
    shell,
    saved,
    bounced,
    hurt,
    cracked,
    hitsBell,
    bitesBell,
    skip,
  };
}

// Before the ranger picks, show the companion's own hit if Snack is an
// option. Once Strike is chosen, only the health it leaves can be taken.
export function moveDamage(f: Fight, hero?: Hero, pet: Pet = "bite", run?: Growth) {
  const plan = hero ?? (f.boss && f.snack && f.hp < f.max ? "snack" : "strike");
  if (f.boss && !f.aimed) return { strike: 0, bite: 0, flame: 0 };
  return {
    strike: resolve(f, "strike", pet, run).hit,
    bite: resolve(f, plan, "bite", run).bite,
    flame:
      f.leap && (f.friend !== "pup" || f.friendBell)
        ? resolve(f, plan, "flame", run).bite
        : 0,
  };
}

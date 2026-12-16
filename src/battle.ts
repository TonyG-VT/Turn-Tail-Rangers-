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
  aimBell: boolean;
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
    enemy: 18,
    shield,
    round: boss ? 1 : 0,
    snack: true,
    leap: boss,
    boss,
    bell: boss ? 3 : 0,
    aimBell: false,
    friend,
    switched: false,
    reflected: false,
    ...(pin && { pin }),
    ...(!boss && { aimed: false, charm: shield > 0 }),
  };
}

const swimmerMax = 5;
export function startCreek(friend: Friend): Fight {
  return {
    ...start(true, 0, friend),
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

// Restore the old implicit aim, without replaying even a single paid hit.
export function restoreFight(f: Fight, bonus = 1): Fight {
  if (f.boss || f.leaf !== undefined || f.aimed !== undefined) return f;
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
export function retry(f: Fight): Fight {
  if (f.boss || f.outcome !== "lost") throw Error("No defeat");
  if (f.leaf !== undefined)
    return { ...startCreek(f.friend), losses: f.losses };
  return {
    ...start(f.max === 10, 0, f.friend),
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
export function flip(f: Fight, route: Route, bonus = f.boss ? 3 : 1): Fight {
  if (
    f.leaf !== undefined ||
    f.round < 2 ||
    f.route ||
    f.outcome ||
    !Number.isInteger(bonus) ||
    bonus < 1 ||
    bonus > 8
  )
    throw Error("Invalid power");
  // The refill can only resolve once per attempt. Hook can't hit the body
  // through a thin plate or if the bell already dropped.
  const bell = f.pin === "hook" ? Math.max(0, f.bell - 2) : f.bell;
  return {
    ...f,
    bell,
    aimBell: !!bell && f.aimBell,
    route,
    mirrorRound: f.round,
    enemy: f.enemy - (route === "spring" ? bonus : 0),
    shield:
      f.shield + (route === "mirror" ? bonus : 0) + (f.pin === "shell" ? 2 : 0),
    ...(!f.boss && {
      earned: route,
      earnedBonus: bonus,
      rush: route === "mirror",
    }),
  };
}
export const reflecting = (f: Fight) =>
  f.route === "mirror" && !f.reflected && !f.outcome;
export const rushing = (f: Fight) =>
  f.boss
    ? (reflecting(f) && f.round === (f.mirrorRound ?? f.round)) ||
      f.round % 3 === 2
    : !!f.rush;
export function intent(f: Fight) {
  if (f.leaf !== undefined) return f.enemy ? 2 : 0;
  if (rushing(f)) return f.boss ? 5 : 3;
  return !f.boss && f.round >= 2 && !f.route ? 0 : 2;
}

// A teaching guard catches every Gate refill miss, including after a reload.
export const missCost = (step: number) => (step === 0 ? 0 : 3);
export function missedTurn(f: Fight): Fight {
  if (f.leaf !== undefined || f.outcome || f.round < 2 || f.route)
    throw Error("No pending charge");
  const hp = Math.max(0, f.hp - missCost(f.boss ? 2 : 0));
  return { ...f, hp, round: f.round + 1, outcome: hp ? undefined : "lost" };
}

type Hit = { target: "part" | "body"; damage: number; foe?: CreekTarget };
type Arrow = Hit & { source: "ranger" | "friend" };

// Preview and commit share one ordering. A broken part can't pass excess
// damage on to the body. A second arrow keeps its original destination.
export function pairHits(
  body: number,
  part: number,
  ranger: Hit,
  friend: Hit,
  covered = true,
  leaf = 0,
) {
  const arrows: Arrow[] = [
    { source: "ranger", ...ranger },
    { source: "friend", ...friend },
  ];
  if (ranger.target === "body" && friend.target === "part") arrows.reverse();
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

export function resolve(f: Fight, hero: Hero, pet: Pet) {
  const wild = f.leaf !== undefined;
  const guarding = hero === "guard";
  const shoved = pet === "shove";
  if (
    !f.round ||
    f.outcome ||
    (!wild && f.round >= 2 && !f.route) ||
    (!wild && !f.boss && (!f.aimed || hero === "snack" || pet === "flame")) ||
    (wild &&
      !guarding &&
      (!present(f, f.target) || !present(f, f.friendTarget))) ||
    (shoved && (f.friend !== "turtle" || !f.enemy || !f.leaf)) ||
    (guarding && pet !== "bite") ||
    (hero === "snack" && !f.snack) ||
    (pet !== "bite" && !f.leap)
  )
    throw Error("Move unavailable");
  const n = { ...f },
    special = pet === "flame" ? f.friend : null;
  const heal = hero === "snack" ? Math.min(f.max - f.hp, f.berry ? 4 : 3) : 0;
  if (hero === "snack") n.snack = false;
  if (special || shoved) n.leap = false;
  n.hp += heal;
  if (special === "turtle") n.shield += 3;
  const strike = hero === "strike" ? (f.route === "spring" ? 4 : 2) : 0;
  const hitsBell = f.aimBell && !!f.bell;
  // Brack keeps his existing follow-through when Strike alone drops the bell.
  const bitesBell =
    (f.aimBell || special === "pup") && f.bell > (hitsBell ? strike : 0);
  const floor = !wild && !f.boss && !f.unlocked ? 1 : 0;
  const arrows = guarding
    ? []
    : pairHits(
        f.enemy - floor,
        f.bell,
        {
          target: hitsBell ? "part" : "body",
          damage: strike,
          ...(wild && { foe: f.target }),
        },
        {
          target: bitesBell ? "part" : "body",
          damage: special === "fox" || (special === "pup" && bitesBell) ? 3 : 1,
          ...(wild && { foe: f.friendTarget }),
        },
        !f.boss,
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

  const reflect = guarding && reflecting(f) && rushing(f);
  const skip = special === "bat";
  const posted = n.enemy && !shoved ? intent(f) + (n.bell ? 1 : 0) : 0;
  const splash = wild ? posted : 0;
  const incoming = (reflect && f.boss) || skip ? 0 : posted;
  const block = guarding ? Math.min(incoming, 3) : 0;
  const absorb = Math.min(n.shield, incoming - block);
  const hurt = Math.min(n.hp, incoming - block - absorb);
  const cracked = !!f.charm && absorb > 0;
  if (cracked) n.charm = false;
  n.shield -= absorb;
  n.hp -= hurt;

  // The leaf supports only a living swimmer, after its splash. Dodge
  // avoids the water. Shove overturns the leaf and cancels both actions.
  const healed = splash && n.leaf ? Math.min(3, swimmerMax - n.enemy) : 0;
  n.enemy += healed;
  if (wild) {
    if (!present(n, n.target)) n.target = undefined;
    if (!present(n, n.friendTarget)) n.friendTarget = undefined;
    n.aimed = !!n.target && !!n.friendTarget;
    if (!n.hp) n.losses = (f.losses ?? 0) + 1;
  }

  // The rush lands on Guard before either the return or the lock breaks.
  if (reflect) {
    n.reflected = true;
    if (f.boss) n.enemy = Math.max(0, n.enemy - 6);
    else {
      n.unlocked = true;
      n.rush = false;
      n.shield = 0;
      n.outcome = "reflected";
    }
  } else if (guarding && n.hp) {
    if (f.boss || rushing(f)) {
      bite = 1;
      if (bitesBell) n.bell--;
      else n.enemy--;
      if (!f.boss) {
        n.rush = false;
        n.unlocked = true;
      }
    }
  } else if (!f.boss && f.route === "spring" && !f.unlocked) {
    n.rush = true;
  }
  if (!n.bell) n.aimBell = false;
  if (!n.enemy && !n.leaf) n.outcome = "won";
  else if (!n.hp) n.outcome = "lost";
  else if (!n.outcome && (wild || f.boss || !guarding || rushing(f))) n.round++;
  const next =
    !wild && !f.boss && n.round === 2 && n.earned && !n.route && !n.outcome
      ? flip(n, n.earned, n.earnedBonus)
      : n;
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
    hurt,
    cracked,
    hitsBell,
    bitesBell,
    skip,
  };
}

// Before the ranger picks, show the companion's own hit if Snack is an
// option. Once Strike is chosen, only the health it leaves can be taken.
export function moveDamage(f: Fight, hero?: Hero) {
  const plan = hero ?? (f.boss && f.snack && f.hp < f.max ? "snack" : "strike");
  return {
    strike: resolve(f, "strike", "bite").hit,
    bite: resolve(f, plan, "bite").bite,
    flame: f.leap ? resolve(f, plan, "flame").bite : 0,
  };
}

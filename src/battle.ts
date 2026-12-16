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
export type Pet = "bite" | "flame";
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
};
export function start(
  jacket = false,
  shield = 0,
  friend: Friend = "fox",
  boss = false,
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
    ...(!boss && { aimed: false, charm: shield > 0 }),
  };
}

// Restore the old implicit aim, without replaying even a single paid hit.
export function restoreFight(f: Fight, bonus = 1): Fight {
  if (f.boss || f.aimed !== undefined) return f;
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
  if (f.boss || f.outcome) throw Error("No beetle");
  return { ...f, aimed: true };
}
export function opening(f: Fight): Fight {
  if (!f.aimed || f.round || f.outcome) throw Error("Flip unavailable");
  return { ...f, enemy: f.enemy - 3, round: 1 };
}
export function retry(f: Fight): Fight {
  if (f.boss || f.outcome !== "lost") throw Error("No Gate defeat");
  return {
    ...start(f.max === 10, 0, f.friend),
    berry: f.berry,
    earned: f.earned ?? f.route,
    earnedBonus: f.earnedBonus,
  };
}
export function takeJacket(f: Fight): Fight {
  if (f.boss || !f.outcome || f.outcome === "lost") throw Error("No jacket");
  return f.max === 10 ? f : { ...f, max: 10, hp: 10 };
}
export function flip(f: Fight, route: Route, bonus = f.boss ? 3 : 1): Fight {
  if (
    f.round < 2 ||
    f.route ||
    f.outcome ||
    !Number.isInteger(bonus) ||
    bonus < 1 ||
    bonus > 8
  )
    throw Error("Invalid power");
  return {
    ...f,
    route,
    mirrorRound: f.round,
    enemy: f.enemy - (route === "spring" ? bonus : 0),
    shield: f.shield + (route === "mirror" ? bonus : 0),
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
export const intent = (f: Fight) =>
  rushing(f) ? (f.boss ? 5 : 3) : !f.boss && f.round >= 2 && !f.route ? 0 : 2;

// A teaching guard catches every Gate refill miss, including after a reload.
export const missCost = (step: number) => (step === 0 ? 0 : 3);
export function missedTurn(f: Fight): Fight {
  if (f.outcome || f.round < 2 || f.route) throw Error("No pending charge");
  const hp = Math.max(0, f.hp - missCost(f.boss ? 2 : 0));
  return { ...f, hp, round: f.round + 1, outcome: hp ? undefined : "lost" };
}

type Hit = { target: "part" | "body"; damage: number };
type Arrow = Hit & { source: "ranger" | "friend" };

// Preview and commit share one ordering. A broken part can't pass excess
// damage on to the body. A second arrow keeps its original destination.
export function pairHits(
  body: number,
  part: number,
  ranger: Hit,
  friend: Hit,
  covered = true,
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
    } else {
      arrow.damage = covered && part ? 0 : Math.min(arrow.damage, body);
      body -= arrow.damage;
    }
  }
  return arrows;
}

export function resolve(f: Fight, hero: Hero, pet: Pet) {
  if (
    !f.round ||
    f.outcome ||
    (f.round >= 2 && !f.route) ||
    (!f.boss && (!f.aimed || hero === "snack" || pet === "flame")) ||
    (hero === "guard" && pet !== "bite") ||
    (hero === "snack" && !f.snack) ||
    (pet === "flame" && !f.leap)
  )
    throw Error("Move unavailable");
  const n = { ...f },
    special = pet === "flame" ? f.friend : null;
  const heal = hero === "snack" ? Math.min(f.max - f.hp, f.berry ? 4 : 3) : 0;
  if (hero === "snack") n.snack = false;
  if (special) n.leap = false;
  n.hp += heal;
  if (special === "turtle") n.shield += 3;
  const guarding = hero === "guard";
  const strike = hero === "strike" ? (f.route === "spring" ? 4 : 2) : 0;
  const hitsBell = f.aimBell && !!f.bell;
  // Brack keeps his existing follow-through when Strike alone drops the bell.
  const bitesBell =
    (f.aimBell || special === "pup") && f.bell > (hitsBell ? strike : 0);
  const floor = !f.boss && !f.unlocked ? 1 : 0;
  const arrows = guarding
    ? []
    : pairHits(
        f.enemy - floor,
        f.bell,
        { target: hitsBell ? "part" : "body", damage: strike },
        {
          target: bitesBell ? "part" : "body",
          damage: special === "fox" || (special === "pup" && bitesBell) ? 3 : 1,
        },
        !f.boss,
      );
  let hit = 0,
    bite = 0;
  for (const arrow of arrows) {
    if (arrow.target === "part") n.bell -= arrow.damage;
    else n.enemy -= arrow.damage;
    if (arrow.source === "ranger") hit = arrow.damage;
    else bite = arrow.damage;
  }

  const reflect = guarding && reflecting(f) && rushing(f);
  const skip = special === "bat";
  const incoming =
    (reflect && f.boss) || !n.enemy || skip ? 0 : intent(f) + (n.bell ? 1 : 0);
  const block = guarding ? Math.min(incoming, 3) : 0;
  const absorb = Math.min(n.shield, incoming - block);
  const hurt = Math.min(n.hp, incoming - block - absorb);
  const cracked = !!f.charm && absorb > 0;
  if (cracked) n.charm = false;
  n.shield -= absorb;
  n.hp -= hurt;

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
  if (!n.enemy) n.outcome = "won";
  else if (!n.hp) n.outcome = "lost";
  else if (!n.outcome && (f.boss || !guarding || rushing(f))) n.round++;
  const next =
    !f.boss && n.round === 2 && n.earned && !n.route && !n.outcome
      ? flip(n, n.earned, n.earnedBonus)
      : n;
  return {
    next,
    arrows,
    hit,
    bite,
    heal,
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

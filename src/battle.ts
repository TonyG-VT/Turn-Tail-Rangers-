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
    leap: true,
    boss,
    bell: boss ? 3 : 0,
    aimBell: false,
    friend,
    switched: false,
    reflected: false,
  };
}
export function opening(f: Fight): Fight {
  if (f.round) throw Error("Already open");
  return { ...f, enemy: f.enemy - 3, round: 1 };
}
export function flip(f: Fight, route: Route, bonus = 3): Fight {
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
  };
}
export const reflecting = (f: Fight) =>
  f.route === "mirror" && !f.reflected && !f.outcome;
export const intent = (f: Fight) =>
  (reflecting(f) && f.round === (f.mirrorRound ?? f.round)) ||
  f.round % 3 === (f.boss ? 2 : 0)
    ? 5
    : 2;
// A missed answer leaves the glove open. Armor still protects against normal moves.
export const missCost = (step: number) => (step === 0 ? 2 : 3);
export function missedTurn(f: Fight): Fight {
  if (f.outcome || f.round < 2 || f.route) throw Error("No pending charge");
  const hp = Math.max(0, f.hp - missCost(f.boss ? 2 : 0));
  return { ...f, hp, round: f.round + 1, outcome: hp ? undefined : "lost" };
}
export function resolve(f: Fight, hero: Hero, pet: Pet) {
  if (
    !f.round ||
    f.outcome ||
    (f.round >= 2 && !f.route) ||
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
  const deal = (value: number, bell: boolean) => {
    if (bell && n.bell) {
      const d = Math.min(value, n.bell);
      n.bell -= d;
      return d;
    }
    const d = Math.min(value, n.enemy);
    n.enemy -= d;
    return d;
  };
  const hitsBell = f.aimBell && !!f.bell;
  const hit = deal(
    hero === "strike" ? (f.route === "spring" ? 4 : 2) : 0,
    hitsBell,
  );
  const guarding = hero === "guard";
  const bitesBell = (f.aimBell || special === "pup") && !!n.bell;
  let bite = guarding
    ? 0
    : deal(
        special === "fox" || (special === "pup" && bitesBell) ? 3 : 1,
        bitesBell,
      );
  const reflect = guarding && reflecting(f) && intent(f) === 5;
  if (reflect) {
    n.reflected = true;
    if (f.boss) n.enemy = Math.max(0, n.enemy - 6);
  }
  const skip = special === "bat";
  const incoming =
    reflect || !n.enemy || skip ? 0 : intent(f) + (n.bell ? 1 : 0);
  const block = guarding ? Math.min(incoming, 3) : 0;
  const absorb = Math.min(n.shield, incoming - block);
  const hurt = Math.min(n.hp, incoming - block - absorb);
  n.shield -= absorb;
  n.hp -= hurt;
  // Guard always takes the hit first. A surviving friend's counter happens afterwards.
  if (guarding && !reflect && n.hp) bite = deal(1, bitesBell);
  if (!n.bell) n.aimBell = false;
  if (!n.enemy) n.outcome = "won";
  else if (reflect && !f.boss) n.outcome = "reflected";
  else if (!n.hp) n.outcome = "lost";
  else n.round++;
  return {
    next: n,
    hit,
    bite,
    heal,
    reflect,
    block,
    absorb,
    hurt,
    hitsBell,
    bitesBell,
    skip,
  };
}

// Before the ranger picks, show the companion's own hit if Snack is an
// option. Once Strike is chosen, only the health it leaves can be taken.
export function moveDamage(f: Fight, hero?: Hero) {
  const plan = hero ?? (f.snack && f.hp < f.max ? "snack" : "strike");
  return {
    strike: resolve(f, "strike", "bite").hit,
    bite: resolve(f, plan, "bite").bite,
    flame: f.leap ? resolve(f, plan, "flame").bite : 0,
  };
}

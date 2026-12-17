import type { Friend } from "./battle";
import { growthBonus, type Growth } from "./growth";
export type Move = "pounce" | "parry" | "rest";
export type Duel = {
  hearts: number;
  hp: number;
  round: number;
  charge: number;
  support: boolean;
  healed: boolean;
  friend: Friend;
};
export function startDuel(friend: Friend): Duel {
  return {
    hearts: 10,
    hp: 24,
    round: 0,
    charge: 3,
    support: true,
    friend,
    healed: false,
  };
}
export const intent = (d: Duel) =>
  (["stomp", "rush", "hide", "stomp", "rush", "rush"] as const)[d.round % 6];
export const warning = (d: Duel) =>
  intent(d) === "hide" && d.charge === 3
    ? "fullCharge"
    : intent(d) !== "hide" && d.charge === 0
      ? "noCharge"
      : intent(d) === "stomp" && d.charge === 1
        ? "oneCharge"
        : (
            { stomp: "stompPip", rush: "chargePip", hide: "shieldPip" } as const
          )[intent(d)];
// The shield round rewards refilling. Spending both charges on a jump leaves no counter.
export function spar(d: Duel, act: Move, useFriend: boolean, run?: Growth) {
  const rival = intent(d),
    t = { ...d },
    spend = act === "pounce" ? 2 : act === "parry" ? 1 : 0;
  if (
    t.hearts <= 0 ||
    t.hp <= 0 ||
    spend > t.charge ||
    (useFriend && !t.support)
  )
    return d;
  t.charge = Math.min(3, t.charge - spend + (act === "rest" ? 2 : 0));
  let hit = rival === "rush" ? 6 : rival === "stomp" ? 4 : 0;
  let deal = 0;
  if (act === "parry") {
    if (rival === "rush") deal = 7;
    hit = 0;
  } else if (act === "pounce") {
    if (rival === "stomp") hit = 0;
    deal = rival === "hide" ? 1 : 7;
  } else if (rival !== "hide") deal = 2;
  if (useFriend) {
    t.support = false;
    deal += growthBonus(t.friend, run);
    if (t.friend === "fox") deal += 5;
    if (t.friend === "pup") {
      deal += 3;
      t.charge = 3;
    }
    if (t.friend === "turtle") {
      hit = 0;
      deal += 2;
    }
    if (t.friend === "bat") {
      hit = 0;
      t.charge = 3;
    }
  }
  t.hp = Math.max(0, t.hp - deal);
  if (t.hp) t.hearts = Math.max(0, t.hearts - hit);
  t.round++;
  return t;
}

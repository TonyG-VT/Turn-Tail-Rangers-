import { growthBonus, type Growth } from "./growth";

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
        b.hp = Math.min(b.max, b.hp + 5);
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
    b.hp = Math.min(b.max, b.hp + 5);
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

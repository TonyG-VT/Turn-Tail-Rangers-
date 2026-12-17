import { portrait } from "./portraits";
import { crew, valley } from "./valley";
import { growthArt, growthBonus, growthName, type Growth } from "./growth";
import { preferences, sound } from "./sound";
import "./guardian.css";

type Terrain = "mirror" | "spring";
type Decision = "play" | "power" | "leave" | "retry" | "win";
type Strike = "weak" | "light" | "rush" | "mend" | "shell" | "wave";
type Move =
  | "hit"
  | "guard"
  | "mirror"
  | "spring"
  | "counter"
  | "miss"
  | "heal"
  | "swap"
  | "none";

export type Fight = {
  index: number;
  hp: number;
  max: number;
  enemy: number;
  limit: number;
  pet: string;
  round: number;
  shield: number;
  armor: number;
  snack: boolean;
  used: string[];
  stage: "choose" | "partner" | "change" | "power";
  pending?: Terrain;
  terrain?: Terrain;
  charge: boolean;
  ready: boolean;
  won: boolean;
  lost: boolean;
  log: string;
  move: Move;
  dealt: number;
  hurt: number;
  healed: number;
  blocked: number;
  mended: number;
  // Older saved fights may omit these. A missing bell is not a broken one.
  bell?: number;
  aiming?: boolean;
  rung?: number;
  boosted?: boolean;
};
// The letters are moves, one per opposing turn. The preview and the actual strike use the same intent.
const orders = [
  "lrllr",
  "llrw",
  "srll",
  "wlsr",
  "lrmr",
  "msrl",
  "lwrl",
  "lsrw",
  "srls",
  "rlls",
  "wrml",
  "rlwr",
  "mlrs",
  "wlrm",
  "lwsr",
  "smlr",
  "rslw",
  "srmwlr",
];
const patterns: Record<string, Strike> = {
  l: "light",
  r: "rush",
  m: "mend",
  s: "shell",
  w: "wave",
};
const moves: Record<Strike, { name: string; hit: number; hint: string }> = {
  weak: {
    name: "Light tap",
    hit: 1,
    hint: "The bell is broken. This hit only costs one heart.",
  },
  light: {
    name: "Quick hit",
    hit: 2,
    hint: "Choose your move, then pick a move for your friend.",
  },
  wave: {
    name: "Big wave",
    hit: 3,
    hint: "A wave is coming! Guard to block it.",
  },
  shell: {
    name: "Armor",
    hit: 1,
    hint: "Watch out! After this hit, armor will block two points.",
  },
  mend: {
    name: "Recovery",
    hit: 1,
    hint: "After this hit, your opponent can get two hearts back.",
  },
  rush: {
    name: "Charge!",
    hit: 5,
    hint: "Here comes a charge! Guard to block it.",
  },
};
type Element = "Fire" | "Wind" | "Water" | "Earth";
const affinity: Record<string, Element> = {
  fox: "Fire",
  f23: "Fire",
  bat: "Wind",
  bird: "Wind",
  bun: "Wind",
  f22: "Wind",
  turtle: "Earth",
  pup: "Earth",
  f19: "Earth",
  bison: "Earth",
  claw: "Water",
  f18: "Water",
  f20: "Water",
  f21: "Water",
};
const weaknesses: Element[] = [
  "Wind",
  "Earth",
  "Water",
  "Fire",
  "Wind",
  "Water",
  "Earth",
  "Wind",
  "Fire",
  "Water",
  "Water",
  "Earth",
  "Wind",
  "Fire",
  "Earth",
  "Fire",
  "Wind",
  "Water",
];
const strong = (f: Fight, id = f.pet) =>
  affinity[id] === weaknesses[f.index] && !f.used.includes(id);
const strength = (f: Fight, id: string) =>
  affinity[id] + (strong(f, id) ? " +2" : "");
const powerOf = (f: Fight, move: Strike) =>
  f.bell === 0 && move === "rush" ? 2 : moves[move].hit;

function next(f: Fight): Strike {
  const sequence = orders[f.index];
  const move = patterns[sequence[f.round % sequence.length]];
  return f.bell === 0 && (move === "shell" || move === "mend") ? "weak" : move;
}
export function start(
  index: number,
  pet: string,
  level: number,
  shield: number,
  charge = false,
): Fight {
  const max = 11 + Math.max(0, Math.min(4, Math.floor(level / 3)));
  const limit = 14 + Math.floor(index / 3) + (index % 3);
  const f: Fight = {
    index,
    hp: max,
    max,
    enemy: limit,
    limit,
    pet: crew[pet] ? pet : "fox",
    round: 0,
    shield: Math.max(0, Math.min(6, Math.floor(shield))),
    armor: 0,
    used: [],
    snack: true,
    bell: index < 5 ? undefined : index < 10 ? 3 : index < 17 ? 5 : 6,
    stage: "choose",
    charge,
    ready: false,
    won: false,
    lost: false,
    log: "",
    move: "none",
    dealt: 0,
    hurt: 0,
    healed: 0,
    blocked: 0,
    mended: 0,
  };
  f.log = charge
    ? "Your glove is still charged. Pick a spring or a mirror."
    : next(f) === "rush"
      ? "A charge is coming. Try the mirror, then guard!"
      : "Pick a spring to hit harder or a mirror to send a charge back.";
  return f;
}
function clear(f: Fight) {
  f.move = "none";
  f.dealt = 0;
  f.hurt = 0;
  f.healed = 0;
  f.blocked = 0;
  f.mended = 0;
  f.rung = 0;
  f.boosted = false;
}
function fx(name: string) {
  if (typeof window !== "undefined" && typeof document !== "undefined")
    sound.fx(name);
}
function harm(f: Fight, amount: number, ignore = false) {
  const reduction = ignore ? 0 : Math.min(amount, f.armor);
  if (!ignore) {
    f.blocked = reduction;
    f.armor = 0;
  }
  const before = f.enemy;
  f.enemy = Math.max(f.terrain ? 0 : 1, before - (amount - reduction));
  f.dealt = before - f.enemy;
  if (!f.enemy) {
    f.won = true;
    f.log = `You won! ${valley[f.index].enemy} is out of the way.`;
    fx("win");
  }
}
function restore(f: Fight) {
  f.healed = Math.min(3, f.max - f.hp);
  f.hp += f.healed;
}
function face(f: Fight, move: Move, special = false, run?: Growth) {
  clear(f);
  f.stage = "choose";
  const intent = next(f);
  const name = valley[f.index].enemy;
  const friend = crew[f.pet];
  const who = growthName(f.pet, run);
  const ability = special ? friend[3] : "";
  const bellTarget = move === "hit" && f.aiming && f.bell;
  f.aiming = false;
  const action =
    move === "guard" && intent === "rush" && f.ready ? "counter" : move;
  f.move = action;
  if (action === "counter") {
    f.ready = false;
    harm(f, 7, true);
  } else if (action === "hit") {
    f.boosted = special && strong(f);
    if (special) f.used.push(f.pet);
    if (ability === "Heal three hearts") restore(f);
    if (ability === "Add a shield") f.shield += 3;
    if (ability === "Break their armor") f.armor = 0;
    const extra =
      ability === "Hit twice" ? 3 : ability === "Break their armor" ? 2 : 0;
    const force =
      (f.terrain === "spring" ? 6 : 3) + extra + (f.boosted ? 2 : 0)
      + growthBonus(f.pet, run);
    if (bellTarget) {
      f.rung = Math.min(force, bellTarget);
      f.bell = bellTarget - f.rung;
      if (!f.bell) {
        f.round++;
        f.armor = 0;
        f.log = "You broke the bell! The hit missed. Charges are weaker now.";
        fx("equip");
        return;
      }
    } else harm(f, force);
  } else if (action === "heal") {
    f.snack = false;
    restore(f);
  }
  f.round++;
  if (f.won) return;
  let damage = powerOf(f, intent);
  // A guard is a complete turn. No queued companion attack gets in the way.
  const dodged = ability === "Dodge the next hit",
    bounced = ability === "Reflect a hit";
  if (action === "guard" || action === "counter" || dodged || bounced)
    damage = 0;
  if (bounced) {
    const already = f.dealt;
    harm(f, powerOf(f, intent), true);
    f.dealt += already;
    if (f.won) return;
  }
  if (action !== "miss") {
    const absorb = Math.min(f.shield, damage);
    damage -= absorb;
    f.shield -= absorb;
  }
  f.hurt = Math.min(f.hp, damage);
  f.hp -= f.hurt;
  if (!f.hp) {
    f.lost = true;
    f.stage = "choose";
    delete f.pending;
    f.log = f.charge
      ? "Let’s try again. Your glove is still charged."
      : "Let’s try again. Guard when a charge is coming.";
    fx("lose");
    return;
  }
  if (action === "miss") f.stage = "power";
  if (intent === "shell" && f.bell !== 0) f.armor = 2;
  if (intent === "mend" && f.bell !== 0) {
    f.mended = Math.min(2, f.limit - f.enemy);
    f.enemy += f.mended;
  }
  if (action === "miss")
    f.log = "You lost a turn. Try again to power your glove.";
  else if (action === "counter") f.log = "You sent the charge right back!";
  else if (action === "guard") f.log = "You blocked the hit!";
  else if (action === "heal")
    f.log = `Your snack gave you ${f.healed} ${f.healed === 1 ? "heart" : "hearts"} back.`;
  else if (f.rung)
    f.log = `The bell still has ${f.bell} ${f.bell === 1 ? "heart" : "hearts"} left.`;
  else if (f.boosted)
    f.log = `${who} did two extra damage with ${affinity[f.pet].toLowerCase()}!`;
  else if (dodged) f.log = `${who} dodged the hit for you!`;
  else if (bounced) f.log = `${who} sent the hit back!`;
  else if (special) f.log = `${who} used ${friend[2]}!`;
  else if (f.blocked) f.log = "The armor blocked part of your hit.";
  else if (f.mended) f.log = `${name} got some hearts back.`;
  else if (f.hurt) f.log = `${name} hit back!`;
  else f.log = "Your shield stopped the hit.";
  if (!f.terrain && f.enemy === 1)
    f.log = "Use a spring or a mirror to finish the fight.";
  else if (next(f) === "rush" && action !== "miss") f.log += " Guard now!";
  fx(
    action === "miss"
      ? "hurt"
      : action === "counter"
        ? "flip"
        : action === "guard"
          ? "guard"
          : action === "heal"
            ? "heal"
            : "strike",
  );
}
function power(f: Fight) {
  if (!f.pending || f.terrain) return;
  clear(f);
  f.terrain = f.pending;
  f.move = f.terrain;
  f.charge = true;
  delete f.pending;
  f.stage = "choose";
  if (f.terrain === "mirror") {
    f.shield += 3;
    f.ready = true;
    f.log =
      next(f) === "rush"
        ? "Guard now! Send that charge back."
        : "Your mirror is up. Guard when you see a charge.";
  } else {
    f.log =
      next(f) === "rush"
        ? "Your hits are stronger. Guard now!"
        : "Jump off the spring to hit twice as hard.";
    harm(f, 3, true);
  }
  if (!f.won) fx("flip");
}
// The app owns saving, the question and the retry checkpoint. Events may safely arrive late.
export function act(f: Fight, value: string, run?: Growth): Decision {
  if (f.won) return value === "win" ? "win" : "play";
  if (value === "leave") return "leave";
  if (f.lost) return value === "retry" ? "retry" : "play";
  if (f.stage === "power") {
    if (value === "charged") power(f);
    if (value === "miss") face(f, "miss");
    return "play";
  }
  if (value === "back") {
    clear(f);
    f.stage = "choose";
    f.aiming = false;
    f.log = moves[next(f)].hint;
  } else if (f.stage === "change") {
    const id = value.slice(5);
    if (value.startsWith("pick-") && Object.hasOwn(crew, id) && id !== f.pet) {
      clear(f);
      f.pet = id;
      f.move = "swap";
      f.stage = "choose";
      f.log = `${growthName(id, run)} is here to help.`;
    }
  } else if (f.stage === "partner") {
    if (
      value === "assist" ||
      (value === "special" && !f.used.includes(f.pet))
    ) {
      face(f, "hit", value === "special", run);
    }
  } else if (value === "hit" || (value === "bell" && f.bell)) {
    clear(f);
    f.stage = "partner";
    f.aiming = value === "bell";
    f.log = f.aiming
      ? "Break the bell to stop this hit and weaken charges."
      : strong(f)
        ? `${growthName(f.pet, run)} can do two extra damage with ${affinity[f.pet].toLowerCase()}.`
        : `How should ${growthName(f.pet, run)} help you?`;
  } else if (value === "guard") face(f, "guard");
  else if (value === "snack" && f.snack && f.hp < f.max) face(f, "heal");
  else if (value === "swap") {
    clear(f);
    f.stage = "change";
    f.log = "Which friend do you want to bring in?";
  } else if (!f.terrain && (value === "spring" || value === "mirror")) {
    clear(f);
    f.pending = value;
    f.stage = "power";
    if (f.charge) power(f);
    else return "power";
  }
  return "play";
}
const art = (id: string) => `<img src="${portrait(id)}" draggable="false" alt="">`;
const button = (id: string, body: string, cls = "", params = "") =>
  `<button class="guard-btn ${cls}" data-x="g:${id}" ${params}>${body}</button>`;
const command = (icon: string, title: string, caption = "") =>
  `${art(icon)}<span>${title}${caption ? `<small>${caption}</small>` : ""}</span>`;
const pill = (
  title: string,
  hp: number,
  max: number,
  color: string,
  badge: string,
) =>
  `<div class="guard-meter" style="--guard-color:${color}"><b>${title}</b><span>♥ ${hp} / ${max}</span><div><i style="width:${(100 * hp) / max}%"></i></div>${badge ? `<small>${badge}</small>` : ""}</div>`;
const read = `<button data-x="read" class="circle" aria-label="Read aloud"><svg width="26" height="26" viewBox="0 0 24 24" stroke="currentColor" stroke-linecap="round" fill="none" stroke-width="2"><path d="M3 9h4l5-4v14l-5-4H3Z M16 9q3 3 0 6 M19 5q7 7 0 14"/></svg></button>`;
function commands(f: Fight, team: string[], run?: Growth) {
  const pet = crew[f.pet];
  const icon = growthArt(f.pet, run);
  const bonus = growthBonus(f.pet, run);
  const allies = team.filter((id) => id !== f.pet && Object.hasOwn(crew, id));
  const danger = next(f) === "rush";
  const back = button("back", "‹ Back");
  if (f.lost)
    return button("retry", "Try again", "primary") + button("leave", "Leave");
  if (f.won) return button("win", command("badge", "Continue ›"), "primary");
  if (f.stage === "change")
    return (
      back +
      allies
        .map((id) =>
          button(
            "pick-" + id,
            command(growthArt(id, run), growthName(id, run), strength(f, id)),
            strong(f, id) ? "guard-strong" : "",
          ),
        )
        .join("")
    );
  if (f.stage === "partner")
    return (
      back +
      button(
        "assist",
        command(
          icon,
          f.aiming ? "Hit bell" : "Team hit",
          `${(f.terrain === "spring" ? 6 : 3) + bonus} damage`,
        ),
        "primary",
      ) +
      button(
        "special",
        command(
          icon,
          pet[2] + (strong(f) ? " +2" : ""),
          f.used.includes(f.pet) ? "Used" : pet[3] + (bonus ? ` · +${bonus} damage` : ""),
        ),
        strong(f) ? "guard-strong" : "",
        f.used.includes(f.pet) ? "disabled" : "",
      )
    );
  const gear = f.terrain
    ? ""
    : button(
        "spring",
        command("spring", "Spring", "Double hits"),
        "guard-power",
      ) +
      button(
        "mirror",
        command("mirror", "Mirror", "Reflect a charge"),
        "guard-power",
      );
  return (
    button("hit", command("glove", "Strike"), "primary") +
    button(
      "guard",
      command("shield", "Guard", danger ? "Now!" : ""),
      danger ? "guard-danger" : "",
      `data-danger="${danger ? "yes" : "no"}"`,
    ) +
    gear +
    button(
      "snack",
      command("berry", "Snack", "Heal 3"),
      "",
      f.snack && f.hp < f.max ? "" : "disabled",
    ) +
    (allies.length
      ? button(
          "swap",
          command(
            icon,
            "Switch",
            allies.some((id) => strong(f, id)) ? "Find +2" : "",
          ),
        )
      : "")
  );
}
const float = (n: number, where: string, bonus = false) =>
  n
    ? `<span class="guard-float guard-${where} ${bonus ? "guard-plus" : ""}">${bonus ? "+" : "−"}${n}</span>`
    : "";
export function display(f: Fight, hero: string, team: string[], run?: Growth) {
  const enemy = valley[f.index].enemy;
  const intent = next(f);
  const { name } = moves[intent];
  const hit = powerOf(f, intent);
  const defended = ["guard", "counter"].includes(f.move);
  const over = f.lost || f.won;
  const pose = f.lost || f.won ? 0 : defended ? 14 : f.move === "hit" ? 13 : 4;
  const effects = preferences.motion ? "guard-motion" : "";
  const last = f.hurt
    ? `Lost ${f.hurt} ♥`
    : f.dealt
      ? `Hit for ${f.dealt}`
      : defended
        ? "Blocked"
        : "";
  const title = f.won ? "Victory!" : f.lost ? "Try again?" : name;
  const hint = over ? "" : `${hit} damage`;
  const chip = f.ready
    ? "Mirror ready"
    : f.terrain === "spring"
      ? "Double hits"
      : f.terrain === "mirror"
        ? "Mirror used"
        : f.charge
          ? "Glove ready"
          : "";
  return `<section class="guard-shell ${effects} guard-action-${f.move} ${f.won ? "guard-win" : f.lost ? "guard-loss" : ""}" style="--zone:${valley[f.index].tint}" aria-label="Battle with ${enemy}">
   <div class="guard-top">
     ${pill("Your team", f.hp, f.max, "#5beca1", [strength(f, f.pet), chip, f.shield ? "Shield +" + f.shield : ""].filter(Boolean).join(" · "))}
     <div class="guard-intent ${intent === "rush" && !over ? "guard-warning" : ""}">
       ${over ? "" : "<small>Next move</small>"}<b>${title}</b>${hint ? `<span>${hint}</span>` : ""}
     </div>
     ${pill(enemy, f.enemy, f.limit, "#ff8976", [`Weak to ${weaknesses[f.index]}`, f.bell === 0 ? "Bell off" : f.armor ? "Armor 2" : ""].filter(Boolean).join(" · "))}
   </div>
   <div class="guard-stage">
    ${f.bell && !over && f.stage === "choose" ? button("bell", command("bell", "Hit bell", `♥ ${f.bell}`), "guard-bell") : ""}
    ${f.aiming && !over ? `<div class="guard-aim">${art("bell")} ♥ ${f.bell}</div>` : ""}
    ${f.rung ? float(f.rung, "chime") : ""}
    <div class="guard-shadow guard-left"></div><div class="guard-shadow guard-right"></div>
    ${f.terrain && (f.terrain === "spring" || f.ready) ? `<div class="guard-item guard-item-${f.terrain}">${art(f.terrain)}</div>` : ""}
    <div class="guard-sprite guard-hero">${art(hero + pose)}</div>
    <div class="guard-sprite guard-pet">${art(growthArt(f.pet, run))}</div>
    <div class="guard-sprite guard-boss">${art("f" + f.index)}</div>
    ${defended ? `<div class="guard-barrier">${art("shield")}</div>` : ""}
    ${f.boosted ? `<span class="guard-bonus">${affinity[f.pet]} +2</span>` : ""}
    ${f.dealt ? '<div class="guard-burst"></div>' : ""}
    ${float(f.dealt, "enemy") + float(f.hurt, "ally") + float(f.healed, "ranger", true) + float(f.mended, "mend", true)}
   </div>
   <div class="guard-below">
    <div class="guard-talk">
     ${over ? "" : button("leave", "‹ Leave", "guard-leave")}
     <span aria-live="polite">${last ? `<b>${last}</b>` : ""}${f.log}</span>${read}
    </div>
    <div class="guard-options ${f.stage === "change" ? "guard-swap" : ""}">${commands(f, team, run)}</div>
   </div>
 </section>`;
}

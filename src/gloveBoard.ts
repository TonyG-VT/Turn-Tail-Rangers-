import { missRisk } from "./battle";
import { shape, type Task } from "./learning";
import type { Millbrook } from "./main";
import { image, type Line } from "./sound";
import lines from "./lines.json";

const names = { spring: "Springboard", mirror: "Mirror", lift: "Rescue lift" };

// One unbroken mound. Its outline and size never reveal the remainder.
const pile = `<svg class="sparkPile" viewBox="0 0 180 110" aria-hidden="true">
  <defs>
    <radialGradient id="pileSea" cx=".44" cy=".17" r=".82">
      <stop stop-color="#eeffff"/><stop offset=".3" stop-color="#74fbea"/>
      <stop offset=".67" stop-color="#19c8bf"/><stop offset="1" stop-color="#096c8b"/>
    </radialGradient>
  </defs>
  <ellipse cx="90" cy="89" rx="83" ry="16" fill="#02141d"/>
  <path d="M11 80Q10 74 34 60C55 48 58 16 89 14C120 13 124 47 147 60Q178 78 167 87C148 102 26 103 13 88Z"
    fill="url(#pileSea)" stroke="#b9fff7" stroke-width="4"/>
  <path d="M34 70Q53 60 70 31M124 56Q136 69 148 71" fill="none" stroke="#fff" opacity=".65" stroke-width="5" stroke-linecap="round"/>
  <path d="M88 34L105 57 88 80 71 57Z" fill="#086883" stroke="#affff5" stroke-width="3"/>
</svg>`;

export function riskLine(g: Millbrook) {
  const risk = missRisk(g.fight);
  const cost = risk.hurt
    ? `You lose ${risk.hurt} ${risk.hurt === 1 ? "heart" : "hearts"}.`
    : `Your ${risk.shell ? "shell pin" : "shield"} protects you.`;
  const foe = g.fight.boss ? "Brack" : "the beetle";
  return `If you get the number wrong, ${foe} hits you and your turn ends. ${cost}`;
}

function keypad(t: Task) {
  const help = '<button class="tip" data-act="tip">Help</button>';
  if (t.stage === "count") return `<div class="rescueCount">${help}</div>`;
  return `<div class="rescueKeys" ${t.modeling ? "inert" : ""}>
    ${[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((n) => `<button class="numberKey" data-act="digit:${n}">${n}</button>`).join("")}
    <button class="numberKey" data-act="erase" aria-label="Erase digit">⌫</button>
    ${help}
    <button class="gold" data-act="check" ${t.digits && !t.modeling ? "data-primary" : "disabled"}>Check</button>
  </div>`;
}

function orb(cls: string, command?: string, label?: string) {
  return command
    ? `<button class="orb ${cls}" data-act="${command}" aria-label="${label}"><span></span></button>`
    : `<i class="orb ${cls}"><span></span></i>`;
}

function groups(t: Task) {
  const { base, extra, need } = shape(t);
  const gate = t.step === 0,
    lift = t.step === 1;
  const done = t.stage === "done",
    counting = t.stage === "count";
  const level = done && !gate ? "S1" : t.support;
  const movable = !done && !counting && !t.locked;
  const ids = Array.from({ length: extra }, (_, i) => i);
  // A typed sum can be right before a single move. Complete the picture
  // without adding moves to the child's record. The Gate fills on its clock.
  const moved =
    done && !gate
      ? [...t.moved, ...ids.filter((i) => !t.moved.includes(i))].slice(0, need)
      : t.moved;
  const numbered = (art: string, n: number) =>
    `<div class="loose numberedGroup">${art}<strong>${n}</strong></div>`;
  const frame =
    level === "S3"
      ? numbered(`<img alt="" src="${image(lift ? "wheel" : "glove")}">`, base)
      : `<div class="tenGrid" id="frame">${Array.from(
          { length: 10 },
          (_, i) => {
            if (i < base) return orb("fixed");
            const id = moved[i - base];
            if (id === undefined) return orb(t.glow ? "hole light" : "hole");
            return orb(
              counting ? "arrived emphasis" : "arrived",
              movable ? "back:" + id : undefined,
              "Return spark " + (id + 1),
            );
          },
        ).join("")}</div>`;
  const tray = () => {
    if (level === "S3") return numbered(pile, extra);
    if (level === "S2")
      return `<div class="loose closedPile">${
        movable
          ? `<button data-act="pile" aria-label="Move a spark from the pile">${pile}</button>`
          : pile
      }</div>`;
    // Leave the source buttons in the inert tray during a demonstration.
    // The existing spark flight uses their positions on the previous frame.
    const compact = !t.modeling && (done || t.locked);
    const sparks = ids
      .map((i) => {
        if (moved.includes(i)) return compact ? "" : orb("vacant");
        if (counting && t.touched.includes(i)) return orb("newSpark checked");
        return orb(
          counting ? "newSpark point" : "newSpark",
          counting || movable || t.modeling ? "spark:" + i : undefined,
          (counting ? "Count spark " : "Move spark ") + (i + 1),
        );
      })
      .join("");
    const visible = compact ? extra - moved.length : extra;
    return `<div class="loose" style="--cols:${Math.min(5, visible)}">${sparks}</div>`;
  };
  const left = `<div class="cluster"><b>${lift ? "Wheel" : "Glove"}</b>${frame}</div>`;
  const right = `<div class="cluster"><b>Outside</b>${tray()}</div>`;
  const middle =
    level === "S1" && movable
      ? '<button class="switchSide" data-act="swap">⇄<small>Swap</small></button>'
      : "<strong>+</strong>";
  const swapped = t.swapped && level === "S1";
  return `<div class="toolsBoard ${gate ? "gateBoard" : lift ? "liftBoard" : "bellBoard"}" ${t.modeling ? "inert" : ""}>
    ${swapped ? right : left}<div class="transfer">${middle}</div>${swapped ? left : right}
  </div>`;
}

export function gloveBoard(g: Millbrook, voice: string): string {
  const t = g.j.run.task!;
  const { base, extra, need, left, total } = shape(t);
  const gate = t.step === 0,
    lift = t.step === 1,
    done = t.stage === "done";
  const last = t.responses.at(-1);
  const missed = lift && !done && !t.digits && last?.correct === false;
  const answer = done
    ? gate
      ? need
      : total
    : missed
      ? last.answer
      : t.digits || "?";
  const box = `<output class="${missed ? "missedTotal" : ""}">${answer}</output>`;
  const equation = gate
    ? `${base} + ${box} = 10`
    : `${base} + ${extra} ${missed ? "isn't" : "="} ${box}`;
  const name = names[t.move];
  const solved =
    done && !gate
      ? `<div class="rescueSolved"><b>${base} + ${extra} = ${base} + ${need} + ${left} = 10 + ${left} = ${total}</b>
        <button class="gold" data-act="releasePower" data-primary>${lift ? "Turn the wheel" : "Use " + name} ›</button></div>`
      : "";
  return `<section class="rescueMath gloveMath${gate ? " mathShade" : ""}"><article class="sparkCase">
    <div class="rescueHeading"><div><span>${gate ? "Charge the " + name.toLowerCase() : name}</span>
      <b>${equation}</b></div><p aria-live="polite">${lines[t.prompt as Line]}</p>${voice}</div>
    ${groups(t)}
    ${!lift && !done ? `<div class="atRisk"><b>♥ ${g.fight.hp}</b><span>${riskLine(g)}</span></div>` : ""}
    ${done ? solved : keypad(t)}
  </article></section>`;
}

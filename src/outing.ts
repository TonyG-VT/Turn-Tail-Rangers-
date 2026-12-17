import { portrait } from "./portraits";
import { reedsScene } from "./reedsScene";
import type { Run } from "./journey";
import type { Millbrook } from "./main";
import type { Friend } from "./battle";
import { growthArt, growthBonus, growthName } from "./growth";
import { reachable, fixed } from "./creek";
import { intent } from "./rival";
import { image } from "./sound";
import lines from "./lines.json";

const pic = (id: string, cls = "") =>
  `<img alt="" class="${cls}" draggable="false" src="${portrait(id)}">`;
const button = (cmd: string, text: string, cls = "sub") =>
  `<button class="${cls}" data-act="${cmd}">${text}</button>`;
const avatar = (r: Run, i = 0) => pic("hab"[r.skin] + i, "walkHero");
const glow = (hot: boolean) => (hot ? "#fff380" : "#207782");
// Piece ends meet at the edge of each cell. Rotation affects both the drawing and the route graph.
function boards(mask: number, hot: boolean, i: number) {
  const arms = [0, 1, 2, 3]
    .map((d) =>
      mask & (1 << d)
        ? `<g transform="rotate(${d * 90} 50 50)">
 <path fill="#5e371b" stroke="#3e2b23" stroke-width="2" d="M33 0H67V49H33Z"/>
 ${[0, 10, 20, 30].map((a, k) => `<g transform="translate(0 ${a})"><rect x="32" width="36" height="9" rx="1" fill="${(k + i) % 2 ? "#cb8445" : "#e6a658"}"/><path d="M33 1H67M40 4h8m5 2h7" stroke="#ffda89" stroke-width="1.1"/><circle cx="36" cy="5" r="1.2" fill="#6a3d22"/><circle cx="64" cy="5" r="1.2" fill="#6a3d22"/></g>`).join("")}
 <path d="M32 0V34M68 0V34" stroke="#723a19" stroke-width="4"/>
 <path d="M32 0V34M68 0V34" stroke="${hot ? "#ffe45b" : "#e5a762"}" stroke-width="1.7"/>
 ${hot ? '<circle cx="50" cy="15" r="3" fill="#fff6a8" stroke="#ffe147"/>' : ""}</g>`
        : "",
    )
    .join("");
  return `<svg viewBox="0 0 100 100" aria-hidden="true">
 <ellipse cx="50" cy="54" rx="31" ry="30" fill="#002b37" opacity=".4"/>
 ${arms}
 <circle cx="50" cy="51" r="27" fill="#803f24" stroke="#40291e" stroke-width="2"/>
 <circle cx="50" cy="49" r="25.5" fill="${fixed(i) ? "#a4b957" : "#f8b653"}" stroke="#ffdc89" stroke-width="2"/>
 <circle cx="50" cy="49" r="20" fill="${fixed(i) ? "#82a24b" : glow(hot)}" stroke="#743c1c" stroke-width="2"/>
 ${[0, 90, 180, 270].map((a) => `<circle cx="50" cy="26" transform="rotate(${a} 50 49)" r="1.7" fill="#773d14"/>`).join("")}
 ${fixed(i) ? "" : `<g fill="none" stroke="${hot ? "#725425" : "#fff4c2"}" stroke-width="3.7" stroke-linecap="round" stroke-linejoin="round"><path d="M59 42a12 12 0 1 0 2 11M59 34v9h-9"/></g>`}
</svg>`;
}
export function creek(g: Millbrook, voice: string) {
  if (g.j.run.creek?.atPool && g.j.run.reeds)
    return reedsScene(
      g.j.run,
      g.j.run.reeds,
      voice,
      g.j.creekCue,
      g.j.waitingForQuestion,
    );
  const r = g.j.run,
    c = r.creek!,
    paths = reachable(c.tiles);
  const cells = c.tiles
    .map((m, i) => {
      const goal = i === 3,
        hot = paths.has(i),
        label = fixed(i)
          ? goal
            ? "Mill"
            : i === 0
              ? r.bunny
                ? "Island"
                : "Dandelion"
              : "Start"
          : ["North", "East", "South", "West"]
              .filter((_, d) => m & (1 << d))
              .join(" and ");
      const action = fixed(i)
        ? i === 8 || (i === 0 && r.bunny)
          ? ""
          : goal
            ? "cross"
            : "befriend"
        : "plank:" + i;
      return `<button aria-label="${fixed(i) ? label : "Turn plank " + i + ", " + label}${hot ? ", connected" : ""}" class="tile ${hot ? "lit" : ""} ${c.hint === i ? "point" : ""}" ${action ? `data-act="${action}"` : "disabled"}>
 ${boards(m, hot, i)}
 ${goal ? pic("wheel", "islandArt") : i === 0 && !r.bunny ? pic("bun", "islandArt") : ""}
 ${fixed(i) ? `<span>${label}</span>` : ""}
</button>`;
    })
    .join("");
  return `<div class="river" style="--bg:url(${image("creek")})">
 <div class="promptBar">${pic("compass")}<div><b>Willow Creek</b><div role="status">${lines[g.line]}</div></div>${voice}</div>
 <div class="boardGrid">${cells}<div class="crossWalker" aria-hidden="true">${avatar(r)}${pic(growthArt(r.walkWith || r.starter, r), "walkPet")}${pic("runbun", "walkBun")}</div></div>
 <div class="riverActions">${r.done && r.reeds ? button("brook:pool", "Swimmer’s pool") : ""}${r.done ? button("lodge", "Back to Lodge") : ""}${button("clue", "Hint")}${button("rewind", "Reset")}${paths.has(0) && !r.bunny ? button("befriend", "Meet Dandelion", "gold") : ""}${paths.has(3) && !r.done ? button("cross", "Cross to the mill", "gold") : ""}</div></div>`;
}
export function club(g: Millbrook, voice: string) {
  const r = g.j.run;
  const name = (k: Friend) => k === "pup" ? r.name : growthName(k, r);
  const powers = {
    fox: `Hit for ${5 + growthBonus("fox", r)} more`,
    turtle: `Block and hit for ${2 + growthBonus("turtle", r)}`,
    bat: growthBonus("bat", r) ? "Dodge, refill and hit for 1" : "Dodge and refill",
    pup: "Fill glove + hit for 3",
  };
  const box = (hero: string, body: string) =>
    `<div class="club"><section>${pic(hero, "friendArt")}<div><div class="clubTitle"><h1>${r.page === "crew" ? "Your friends" : r.page === "duel" ? (r.duel!.hp ? "Try again?" : "You beat Pip!") : "Pip & Rumble"}</h1>${voice}</div><p>${lines[g.line]}</p>${body}</div></section></div>`;
  const back = button("lodge", "Back to Lodge");
  if (r.page === "crew")
    return box(
      r.bunny ? "bun" : "pup",
      `<div class="mates">${[r.starter, "pup" as const].map((k) => button("mate:" + k, pic(growthArt(k, r)) + `<span>${name(k)}<small>${powers[k]}</small></span>`, r.walkWith === k || (!r.walkWith && k === r.starter) ? "gold" : "sub")).join("")}</div><p>${r.bunny ? "Dandelion can heal you once in each fight." : "There’s a bunny on an island in the creek. Look through the telescope to find her."}</p>${back}`,
    );
  if (r.page === "pip")
    return box(
      "pip",
      `<div class="mates">${[r.starter, "pup" as const].map((k) => button("duel:" + k, pic(growthArt(k, r)) + `<span>Team up with ${name(k)}<small>${powers[k]}</small></span>`, k === (r.walkWith || r.starter) ? "gold" : "sub")).join("")}</div>${back}`,
    );
  const d = r.duel!,
    what = intent(d),
    flash =
      what === "rush" ? "bisoncharge" : what === "stomp" ? "bisonup" : "bison";
  if (!d.hp || !d.hearts)
    return box(
      d.hp ? "pip" : "medal",
      `<div class="mates">${button("duel:" + d.friend, "Rematch", "gold")}${button("rival", "Switch friend")}</div>${back}`,
    );
  const hp = (n: number, max: number, tag: string) =>
    `<div class="sparHP"><b>${tag} <span>♥ ${n}/${max}</span></b><div><i style="width:${(100 * n) / max}%"></i></div></div>`;
  const action = (
    id: string,
    title: string,
    desc: string,
    art: string,
    cost: number,
  ) =>
    `<button data-act="spar:${id}" ${d.charge < cost ? "disabled" : ""}>${pic(art)}<span>${title}<small>${desc}</small></span></button>`;
  return `<div class="match" style="--bg:url(${image("lodge")})">
 <div class="matchTop">${hp(d.hearts, 10, "Rangers")}${button("lodge", "Leave")}${hp(d.hp, 24, "Rumble")}</div>
 <div class="promptBar"><div role="status"><b>${{ stomp: "Stomp · 4", rush: "Charge · 6", hide: "Wing shield" }[what]}</b> ${lines[g.line]}</div>${voice}</div>
 <div class="sparArt"><div class="rangerTeam">${avatar(r, 12)}${pic(growthArt(d.friend, r), "mate " + d.friend)}</div><div class="pipTeam">${pic("pipready", "coach")}${pic(flash, "rumble")}${what === "hide" ? pic("shield", "wingGuard") : ""}</div></div>
 <div class="sparBar"><div class="powerLine"><span>Glove ${[1, 2, 3].map((k) => (k <= d.charge ? "◆" : "◇")).join(" ")}</span>
 ${d.support ? `<button class="sub" data-act="assistPip" aria-pressed="${!!r.callMate}">${pic(growthArt(d.friend, r))}${r.callMate ? "✓ " : ""}${powers[d.friend]}</button>` : ""}
 ${r.bunny && !d.healed && d.hearts < 10 ? button("bunHeal", pic("bun") + " +3 ♥") : ""}</div>
 <div class="powerMoves">${action("pounce", "Jump", what === "hide" ? "Use 2 ◆ · Hit for 1" : "Use 2 ◆ · Hit for 7", "spring", 2)}${action("parry", "Mirror", what === "rush" ? "Use 1 ◆ · Hit for 7" : "Use 1 ◆ · Block", "mirror", 1)}${action("rest", d.charge === 3 ? (what === "hide" ? "Wait" : "Strike") : "Refill", d.charge === 3 ? (what === "hide" ? "Save power" : "Hit for 2") : (d.charge === 2 ? "+1 ◆" : "+2 ◆") + (what === "hide" ? "" : " · Hit for 2"), "glove", 0)}</div></div></div>`;
}

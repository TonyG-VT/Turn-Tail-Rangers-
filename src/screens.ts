import { club, creek } from "./outing";
import type { Millbrook } from "./main";
import type { PoolBoard } from "./pool";
import { slotNames, type Slot } from "./journey";
import {
  lesson,
  options,
  shape,
  mastery,
  recommend,
  tier,
  type Evidence,
} from "./learning";
import { image, type Line } from "./sound";
import { friends, type Friend } from "./battle";
import { volatile } from "./saves";
import lines from "./lines.json";
import "./rescueMath.css";
import { gloveBoard, riskLine } from "./gloveBoard";
const pic = (id: string, cls = "") =>
  `<img draggable="false" alt="" class="${cls}" src="${image(id)}">`;
const btn = (cmd: string, label: string, cls = "sub", primary = false) =>
  `<button class="${cls}" data-act="${cmd}" ${primary ? "data-primary" : ""}>${label}</button>`;
const go = (cmd: string, label: string) =>
  btn(cmd, label + "  ›", "gold", true);
const crest = (s: string) => `<span class="crest">${s}</span>`;
const corner = () =>
  `<div class="review">${btn("demo", "Demo controls", "chip")}${btn("settings", "Settings", "chip")}</div>`;
export const names = ["Sizzle", "Pebble", "Whisk"];
const regions = [
  lines.region0,
  lines.region1,
  lines.region2,
  lines.region3,
  lines.region4,
  lines.region5,
];
export function story(g: Millbrook, voice: string) {
  const j = g.j,
    r = j.run;
  const panel = (body: string) =>
    `<div class="setup" style="--bg:url(${image("village")})"><article>${body}</article>${corner()}</div>`;
  const lead = (title: string) =>
    `<div class="lead"><h1>${title}</h1>${voice}</div>`;
  // The dissolve uses this same layout, without a default keyboard action.
  const rangerPanel = (live: boolean) =>
    panel(
      crest("Millbrook Ranger Lodge") +
        lead("Pick your ranger") +
        `<div class="trio">${["Fern", "Iris", "Reed"].map((h, i) => btn("skin:" + i, pic("hab"[i] + "0") + "<b>" + h + "</b>", "pickCard heroCard", live && !i)).join("")}</div>`,
    );
  const say = lines[g.line];
  const rescue = (art: string, title: string, controls: string) =>
    `<section class="rescueStory"><article>
      <div class="rescueHeading">${pic(art)}<h2>${title}</h2>${voice}</div>
      <p>${say}</p><div>${controls}</div>
    </article></section>`;
  const save = !!j.available.home;
  switch (r.page) {
    case "title":
      return `<div class="cover" style="--bg:url(${image("cover")})"><div class="brand">Varsity Tutors</div><section>
 <div class="logotype">Turntail<br><span>Rangers</span></div>
 <h2>The Heart of Millbrook</h2>
 <div class="playRow">${!j.initialized ? "Packing your bag…" : save ? go("resume", "Continue") + btn("begin", "New game", "quiet") : go("begin", "Play")}</div>
 ${j.slot !== "home" ? crest(slotNames[j.slot]) : ""}</section>${corner()}</div>`;
    case "story":
      return `<div class="prologue"><div class="riverView"><canvas width="1920" height="1200" aria-hidden="true"></canvas><div class="riverCaption"><output></output>${voice}</div></div><template>${rangerPanel(false)}</template></div>`;
    case "ranger":
      return rangerPanel(true);
    case "starter":
      return panel(
        lead("Who’s coming with you?") +
          `<div class="trio">${(["fox", "turtle", "bat"] as Friend[]).map((id, i) => btn("starter:" + id, pic(id) + `<b>${names[i]}</b><small>${["Hits harder", "Protects you", "Dodges attacks"][i]}</small>`, "pickCard " + (id === r.starter ? "picked" : ""))).join("")}</div>
          <p class="friendCaption">${lines[r.starter]}</p><div class="foot">${btn("nextScene", "Back")}${go("startTeam", "Go with " + friends[r.starter][0])}</div>`,
      );
    case "pre": {
      let i = r.warm.length;
      return panel(
        crest("Optional warm-up") +
          lead(i === 3 ? "One more makes ten" : say) +
          `<div class="preSum">${["7 + ? = 10", "5 = 2 + ?", "10 + 4 = ?", "9 + 1 = 10"][i]}</div><div class="foot">${
            i === 3
              ? go("readyDone", "Let’s go")
              : [
                  [2, 3, 4],
                  [3, 5, 7],
                  [10, 13, 14],
                ][i]
                  .map((x) => btn("warm:" + x, "" + x, "gold"))
                  .join("")
          }</div>`,
      );
    }
    case "creek":
      return creek(g, voice);
    case "pip":
    case "duel":
    case "crew":
      return club(g, voice);
    case "lift":
      return rescue(
        "wheel",
        "The rescue lift",
        g.line === "liftIn"
          ? ""
          : r.lifted && !r.recruit
            ? go("pullHandle", "Pull the handle")
            : go("powerLift", "Lower the basket"),
      );
    case "meet": {
      const home = g.line === "homeGoal";
      const names =
        g.line === "crumbTeam" || home
          ? `<div class="rescueNames">${["Crumb", "Biscuit", "Scout"].map((v) => btn("nickname:" + v, v, v === r.name ? "gold" : "sub")).join("")}</div>`
          : "";
      return rescue(
        "pup",
        "Crumb",
        names + (home ? go("toBridge", "Go to the ramp") : ""),
      );
    }
    case "brack":
      return rescue(
        "ramcharge",
        "Brack's blocking the ramp!",
        go("face", "Stop Brack"),
      );
    case "victory":
      return `<div class="ending"><div class="riverView"><canvas aria-hidden="true"></canvas><div class="growthChoices" hidden></div><div class="riverCaption"><output></output>${voice}</div></div></div>`;
    case "home":
    case "lodge":
      return `<div class="atlas" style="--bg:url(${image("atlas")})"><section>
 <div class="chart"><div class="seal">${pic("badge")}<div><b>Ranger Lodge</b><small>${j.slot === "preview" ? "Preview · 0" : g.trail.xp} XP · ${friends[r.starter][0]} Lv 2 · ${r.name} Lv 1</small></div></div>
 ${lesson.regions.map((name, i) => btn("region:" + i, "<small>" + (i || "K") + "</small>" + name, "place " + (i === r.region ? "here" : ""))).join("")}
 <div class="review">${btn("catalog", "K–5 curriculum", "chip")}${btn("demo", "Demo controls", "chip")}${btn("new", "Play again", "chip")}</div></div>
 <div class="atlasNav">${pic(r.region === 1 ? "pup" : "compass")}<div aria-live="polite"><b>${r.region === 1 ? "Millbrook · Grade 1" : (r.region === 0 ? "Kindergarten" : "Grade " + r.region) + " preview"}</b><p>${regions[r.region]}</p></div>${voice}
 <div class="atlasButtons">${go("outpost", "Eastbank")}${btn("insights", "Learning report")}${btn("lodge", "Back to Lodge", "quiet")}</div></div>
 </section></div>`;
  }
}
const labels = { spring: "Springboard", mirror: "Mirror", lift: "Rescue lift" };
export function board(g: Millbrook, voice: string) {
  if (g.j.run.task?.boardLevel) return gloveBoard(g, voice);
  const t = g.j.run.task!,
    d = shape(t),
    { total, base, extra, need, left } = d;
  const done = t.stage === "done",
    small = t.stage === "small",
    guided = t.stage === "shown",
    counting = t.stage === "count";
  const filled = t.moved.length === need;
  const moved =
    (done || guided) && !filled
      ? Array.from({ length: need }, (_, i) => i)
      : t.moved;
  const m = moved.length,
    remain = extra - m;
  const phrase = lines[t.prompt as Line],
    id = t.move === "lift" ? "wheel" : t.move;
  const hp = t.step === 1 ? g.j.run.millHp : g.fight.hp;
  const warning = t.step === 1 || done ? "" : riskLine(g);
  const side =
    t.step === 2 ? "stageBoard" : t.step === 1 ? "liftBoard" : "gateBoard";
  const formula = `${t.pair[0]} + ${t.pair[1]} = ${done ? total : "?"}`;
  const dot = (i: number, cls: string, action = "", label = "") =>
    action
      ? `<button class="orb ${cls}" data-act="${action}:${i}" aria-label="${label} ${i + 1}"><span></span></button>`
      : `<i class="orb ${cls}"><span></span></i>`;
  const first = Array.from({ length: 10 }, (_, i) =>
    i < base
      ? dot(i, "fixed")
      : i < base + m
        ? dot(
            moved[i - base],
            "arrived " + (counting ? "emphasis" : ""),
            !done && !counting && !guided ? "back" : "",
            "Return spark",
          )
        : dot(i, "hole " + (t.level === 1 || t.hints.length ? "light" : "")),
  ).join("");
  const second = Array.from({ length: extra }, (_, i) =>
    moved.includes(i)
      ? dot(i, "vacant")
      : dot(
          i,
          "newSpark " +
            (counting && t.touched.includes(i)
              ? "checked"
              : counting
                ? "point"
                : ""),
          !done && !guided ? "spark" : "",
          counting ? "Count spark" : "Move spark",
        ),
  ).join("");
  if (t.digits !== undefined) {
    const lift = t.move === "lift";
    const frameTitle =
      t.reverse && !done
        ? lift
          ? "Your hand"
          : "Bell"
        : lift
          ? "Wheel"
          : "Glove";
    const caution = lift ? "" : `<small>♥ ${hp} · ${warning}</small>`;
    const last = t.responses.at(-1);
    const mistake = counting && last?.correct === false;
    const answer = done ? total : mistake ? last.answer : t.digits || "?";
    const eq = `${base} + ${extra} = ${base} + ${need} + ${left} = 10 + ${left} = ${total}`;
    const keys = `<div class="rescueKeys">
      ${[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((n) => btn("digit:" + n, String(n), "numberKey")).join("")}
      <button data-act="erase" aria-label="Erase digit" class="numberKey">⌫</button>
      ${btn("tip", "Help", "tip")}
      <button data-act="check" class="gold" ${t.digits ? "data-primary" : "disabled"}>Check</button>
    </div>`;
    const action = done
      ? `<div class="rescueSolved"><b>${eq}</b>${go("releasePower", lift ? "Turn the wheel" : "Use " + labels[t.move])}</div>`
      : counting
        ? `<b class="rescueCount">Tap each spark that's still outside.</b>`
        : keys;
    return `<section class="rescueMath"><article class="sparkCase">
      <div class="rescueHeading"><div><span>${labels[t.move]}</span>
        <b>${base} + ${extra} ${mistake ? "isn't" : "="} <output class="${mistake ? "missedTotal" : ""}">${answer}</output></b>
      </div><p aria-live="polite">${phrase}${!done && !counting ? caution : ""}</p>${voice}</div>
      <div class="toolsBoard ${lift ? "liftBoard" : "bellBoard"}">
        <div class="cluster"><b>${frameTitle}</b><div class="tenGrid" id="frame">${first}</div></div>
        <div class="transfer">${!done && !counting && !m ? btn("swap", "⇄<small>Swap</small>", "switchSide") : "<strong>+</strong>"}</div>
        <div class="cluster"><b>${done ? (lift ? "Get the handle working" : t.move === "mirror" ? "Shields" : "Hit Brack") : "Outside"}</b>
          <div class="loose">${second}</div></div>
      </div>
      ${action}
    </article></section>`;
  }
  if (t.makeTen) {
    return `<section class="mathShade"><article class="sparkCase makeTen">
      <div class="mathHead">${pic(id)}<div>${crest("Charge the " + labels[t.move].toLowerCase())}
        <h1>${base} + ${done ? m : "?"} = 10</h1></div>${voice}</div>
      <p class="mathPrompt" aria-live="polite">${phrase}</p>
      <div class="toolsBoard gateBoard">
        <div class="cluster"><b>Glove${done ? " · 10" : ""}</b><div class="tenGrid" id="frame">${first}</div></div>
        <div class="transfer">${pic("glove")}</div>
        <div class="cluster"><b>${remain} outside</b><div class="loose">${second}</div></div>
      </div>
      <div class="atRisk"><b>♥ ${hp}</b> ${warning}</div>
      <div class="payout">${btn("tip", "Help", "tip")}${go(done ? "releasePower" : "check", done ? "Use " + labels[t.move] : "Check")}</div>
    </article></section>`;
  }
  const numbers = small ? [0, 1, 2] : options(t);
  // Keep the winning button where the child saw it before the second hint.
  const space = (cls: string, text = "") =>
    `<button class="${cls}" aria-hidden="true" disabled>${text}</button>`;
  const choices = numbers.map((x) =>
    guided && x !== total
      ? space("answer")
      : btn("answer:" + x, String(x), guided ? "answer reveal" : "answer"),
  );
  // In counting mode put the instruction in the same footprint as the
  // choices, keeping both trays and the Help / Show me target in place.
  const answers = counting
    ? `<div class="countGuide">${numbers.map(() => space("answer")).join("")}<span>${t.touched.length ? "You’ve counted " + (10 + t.touched.length) + " sparks so far." : "Start at ten. Tap each spark outside."}</span></div>`
    : choices.join("");
  const tool = `<div class="toolsBoard ${side}">
 <div class="cluster"><b>${t.step === 0 ? "Glove" : t.step === 1 ? "Wheel" : "Bridge lights"} · ${base + m}</b><div class="tenGrid" id="frame">${first}</div></div>
 <div class="transfer">${t.stage === "sum" && !m ? btn("swap", "⇄<small>Switch sides</small>", "switchSide") : "<strong>+</strong>"}</div>
 <div class="cluster"><b>${remain} outside</b><div class="loose">${second}</div></div></div>`;
  const eq = done
    ? `${base} + ${need} + ${left} = 10 + ${left} = ${total}`
    : small
      ? "9 + ? = 10"
      : m
        ? `${base} + ${extra} = ${base + m} + ${remain}`
        : t.step === 2
          ? "Make a group of ten on either side. Then count all the sparks."
          : t.step === 1
            ? "Tap the blue sparks to fill the wheel."
            : "Tap the blue sparks to fill your glove first.";
  return `<section class="mathShade"><article class="sparkCase">
 <div class="mathHead">${pic(id)}<div>${crest("Charge the " + labels[t.move].toLowerCase())}<h1>${formula}</h1></div>${voice}</div>
 ${done ? "" : '<div class="atRisk"><b>♥ ' + hp + "</b> " + warning + "</div>"}
 <p class="mathPrompt" aria-live="polite">${phrase}</p>
 ${small ? '<div class="tenGrid smallGrid">' + Array.from({ length: 10 }, (_, i) => dot(i, i < 9 ? "fixed" : "hole light")).join("") + "</div>" : tool}
 <div class="equation">${eq}</div>
 ${
   done
     ? `<div class="payout">${go("releasePower", t.move === "lift" ? "Turn the wheel" : "Use " + labels[t.move])}<b>10 for power &nbsp; +${left} ${t.move === "lift" ? "lights" : t.move === "mirror" ? "shield" : "damage"}</b></div>`
     : `<div class="mathAnswers"><b>${small ? "How many more?" : "How many altogether?"}</b>
 ${answers}
 ${small ? "" : guided ? space("tip", "Help") : btn("tip", counting ? "Show me" : "Help", "tip")}</div>`
 }
 </article></section>`;
}
export function controls(g: Millbrook) {
  const j = g.j,
    r = j.run;
  return `<div class="presenter"><p>${slotNames[j.slot]} · ${volatile ? "This tab only" : "Local progress"} · Bridge challenges ${j.reportRun.rows.length}/3</p>
 ${btn("insights", "Learning report", "gold")} ${btn("catalog", "K–5 curriculum")}<h3>Explore Grade 1</h3><div class="links">${btn("rush", "Eastbank & carts", "gold")}${btn("valley", "Adventures 3–20", "gold")}${btn("allskills", "Grade 1 lessons")}</div><p>These previews use a separate save.</p>${j.title && j.available.preview ? btn("resumePreview", "Resume preview") : ""}<h3>Start or resume a profile</h3><div class="links">${(["demo", "home", "sample"] as Slot[]).map((k) => btn("profile:" + k, slotNames[k], k === j.slot ? "gold" : "sub")).join("")}</div>
 <p>Presentation uses fixed questions. Adaptive play picks new ones. Sample history uses four simulated successes from yesterday.</p>
 ${j.title ? `<div class="links">${btn("checkReady", "Warm-up " + (r.ready ? "on" : "off"))}${j.slot === "home" ? [1, 2, 3].map((i) => btn("level:" + i, "Tier " + i, r.level === i ? "gold" : "sub")).join("") : ""}</div>${go("begin", "Start fresh")}${j.available[j.slot] ? btn("resumeProfile", "Resume") : ""}` : ""}
 <h3>Preview a scene</h3><p>Jumps use a separate practice slot. Your run stays saved.</p><div class="links">${["Village", "Gate", "Split", "Creek", "Mill", "Bridge", "Boss", "Lodge"].map((n) => btn("jump:" + n.toLowerCase(), n)).join("")}</div>
 <p>Split opens the Gate question. To see what happens when you miss, enter a wrong number and tap Check. Play another turn to try a new question.</p></div>`;
}
function groupedReport(e: Evidence) {
  if (!e.grouped.length) return "The learner answered without moving any sparks.";
  if (e.grouped.length < shape(e).need)
    return "The learner answered before filling the frame.";
  const credit = e.demonstratedSkills?.length
    ? " · " + e.demonstratedSkills.join(" / ")
    : "";
  return (
    "Grouped " +
    e.grouped.length +
    " to make 10. " +
    e.outside +
    " left." +
    credit
  );
}
function poolReport(board?: PoolBoard) {
  if (!board) return "";
  const status = board.solved
    ? board.alone ? "Solved independently" : "Solved after help or another try"
    : "In progress";
  return `<details><summary>Willow Creek · 6 + ${board.solved ? "4" : "?"} = 10 · ${status}</summary>
    <p>${board.level} · Answers (${board.answers.length}) ${board.answers.map(Number).join(" → ")}</p>
    <p>Hints (${board.help.length}) ${board.help.map((id) => lines[id]).join(" ")}</p></details>`;
}
export function report(g: Millbrook) {
  const j = g.j,
    r = j.reportRun,
    h = r.history.concat(r.rows),
    n = r.rows.length,
    skill = lesson.skills.find((k) => k.id === lesson.primary)!;
  const good = r.rows.filter((e) => e.independent).length;
  const misses = r.mathAttempts?.filter((a) => a.outcome === "miss") ?? [];
  const attempts = n + misses.length;
  const rate = attempts
    ? Math.round((100 * r.rows.filter((e) => e.initial).length) / attempts) + "%"
    : "—";
  const fixed = r.rows.findIndex((e) => e.hints.length > 0);
  const double = r.rows.find((e) =>
    e.responses.some((x) => x.pattern === "Possible double count" || x.pattern === "double-count"),
  );
  const current = r.task?.stage === "done" ? undefined : r.task;
  const hints =
    r.rows.reduce((n, row) => n + row.hints.length, 0) +
    misses.reduce((n, a) => n + a.help.length, 0) +
    (current?.hints.length ?? 0);
  return `<div class="report">
 <b class="crumb">${slotNames[j.slot]} · Grade 1 · ${j.slot === "sample" ? "SIMULATED PRIOR HISTORY" : j.slot === "preview" ? "PREVIEW ONLY" : "Millbrook Valley"}</b>
 ${j.title ? g.trail.reportOverview(r).html : ""}
 ${poolReport(r.reeds?.board)}
 <h3>${skill.name}</h3><div class="statsRow">${[
   [n + "/3", "Completed"],
   [rate, "First try"],
   [good, "Independent answers"],
   [r.rows.filter((e) => e.strategy).length, "Independent splits"],
 ]
   .map(([v, k]) => `<div><strong>${v}</strong>${k}</div>`)
   .join("")}</div>
 <h3>${n ? "Practicing with the glove" : "Glove practice"} · ${n - good} assisted · ${hints} hint${hints === 1 ? "" : "s"}</h3>
 <p>${double ? "On " + double.pair.join(" + ") + ", the learner may have counted the moved sparks twice. " : ""}${fixed >= 0 && r.rows.slice(fixed + 1).some((x) => x.strategy) ? "After help, the learner split a new group and added independently. " : ""}${n ? recommend(h) : attempts || current ? "" : "Play a charge to collect evidence."}</p>
 <p>${attempts} attempt${attempts === 1 ? "" : "s"} · ${n} solved</p>
 ${misses.map((a) => `<details><summary>${a.step === 0 ? a.pair[0] + " + ? = 10" : a.pair.join(" + ") + " = ?"} · Missed · ${a.boardLevel}</summary><p>Answer · ${a.answers.join(" → ")} · ${a.mistakes.join(", ")}</p><p>Hints (${a.help.length}) ${a.help.map((key) => lines[key as Line]).join(" ")}</p></details>`).join("")}
 ${r.rows.map((x) => `<details><summary>${x.responses.some((b) => b.kind === "makeTen") ? x.pair[0] + " + " + (10 - x.pair[0]) + " = 10" : x.pair.join(" + ") + " = " + x.total} · ${x.boardLevel ? x.boardLevel + " · " : ""}${x.strategy === null ? "Strategy not observed" : x.strategy ? "Independent strategy" : x.independent ? "Answer only" : "Assisted"}${x.transfer ? " · Transfer" : ""}</summary><p>${lesson.stages[x.step]} · ${labels[x.move]} · Tier ${x.level} · ${x.mode} · ${Math.round(x.duration / 1000)}s active</p><p>${x.responses.map((b) => b.kind + " " + b.answer + " (" + (b.correct ? "correct" : b.pattern) + ")").join(" → ")}</p><p>${x.moves.join(" → ") || "No spark movements"}</p><p>${groupedReport(x)}</p><p>Hints (${x.hints.length}) ${x.hints.map((s) => lines[s as Line]).join(" ")}</p></details>`).join("")}
 ${r.task && r.task.stage !== "done" ? "<p>In progress · " + (r.task.makeTen ? r.task.pair[0] + " + ? = 10" : r.task.pair.join(" + ")) + " · " + r.task.hints.length + (r.task.hints.length === 1 ? " hint. " : " hints. ") + lines[r.task.prompt as Line] + "</p>" : ""}
 <p>${r.history.length} prior observations · ${j.slot === "home" ? "Next tier " + tier(h, r.level) : "Fixed presentation order"} · ${r.warm.length ? "Readiness " + r.warm.map((x, i) => ["Pairs", "Split", "Teens"][i] + " " + (x === [3, 3, 14][i] ? "✓" : "needs review")).join(" · ") : "No warm-up"}</p>
 <details><summary>How progress is measured</summary><p>This page shows the three glove charges. Open All six lessons for combined progress. Mastery needs six independent tasks out of seven, a transfer task, every reference verified and an independent check after 24 hours in another session. You can solve a new question on your own after a miss. A correct sum alone does not show the strategy.</p><p>${skill.standards.join(" · ")} · IXL P.11 / P.12 · Addition and Subtraction Fluency. Only the making-ten strategy was assessed. Nerdy reference ${skill.nerdySkillIds[0]}</p></details>
 </div>
 <div class="foot">${btn("beyondReport", "First six lessons")}${btn("catalog", "K–5 curriculum")}${btn("demo", "Demo controls")}${btn("close", "Back to game", "gold")}</div>`;
}
function learnLabel(rows: Parameters<typeof mastery>[0]) {
  return mastery(rows);
}

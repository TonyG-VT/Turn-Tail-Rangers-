import "./studyView.css";
import type { FieldTask, Step } from "./fieldTask";
import { image } from "./sound";

export interface View {
  task: FieldTask;
  index: number;
  seed: number;
  code: string;
  context: string;
  pet: string;
  tiles: string[];
  count: number;
  hint: string;
  showDemo: boolean;
  showExample: boolean;
  complete: boolean;
  hp?: number;
}

const esc = (s: string) =>
  s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const repeat = (n: number, make: (index: number) => string) =>
  Array.from({ length: n }, (_, i) => make(i)).join("");
const icons = {
  hear: "M3 9h4l5-4v14l-5-4H3z M16 9q3 3 0 6 M19 5q7 7 0 14",
  back: "M20 12H5m7-7-7 7 7 7",
  next: "M4 12h15m-7-7 7 7-7 7",
  check: "m4 12 5 5L20 6",
  undo: "M3 8h11a6 6 0 0 1 0 12H8M8 3 3 8l5 5",
  clear: "M4 7h16M8 7V4h8v3M6 7l1 14h10l1-14M10 11v6m4-6v6",
  bulb: "M9 17c0-4-4-4-4-9a7 7 0 0 1 14 0c0 5-4 5-4 9ZM10 21h4",
  book: "M12 7Q8 4 3 5v14q5-1 9 1 4-2 9-1V5q-5-1-9 2v13",
  eye: "M2 12Q12-3 22 12 12 27 2 12M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
  star: "M12 2l3 7 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z",
};
function icon(name: keyof typeof icons) {
  return `<svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" stroke-width="2.3" stroke="currentColor" fill="${name === "star" ? "#ffd449" : "none"}" stroke-linejoin="round" stroke-linecap="round"><path d="${icons[name]}"/></svg>`;
}
function button(
  action: string,
  body: string,
  cls: string,
  label: string,
  off = false,
) {
  return `<button type="button" data-x="${action === "read" ? "read" : "l:" + action}" class="lesson-${cls}" aria-label="${esc(label)}" ${off ? "disabled" : ""}>${body}</button>`;
}
// Do not reshuffle on a hint or a retry. Index values always refer to the source choices.
function order(v: View, n: number) {
  let h = 0x811c9dc5;
  for (const c of v.code + "/" + v.seed + "/" + v.index)
    h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  const a = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    h = Math.imul(h ^ (h >>> 16), 0x45d9f3b);
    const j = (h >>> 0) % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function choices(v: View, q: Step) {
  const art = q.options.some((t) => t.includes("<svg"));
  const short = q.options.every((t) => t.length <= 6 && !art);
  const max = Math.max(...q.options.map((t) => t.length));
  const cols =
    short || (art && q.options.length === 4)
      ? q.options.length
      : q.options.length === 2 || q.options.length === 4 || (!art && max > 24)
        ? 2
        : 3;
  const say = !short || q.options.some((w) => /[A-Za-z]/.test(w));
  return `<div class="lesson-answers ${short ? "quick" : ""} ${art ? "picture" : ""}" style="--cols:${cols}">${order(
    v,
    q.options.length,
  )
    .map((i) => {
      const raw = q.options[i],
        label = q.labels?.[i] ?? raw.replace(/<[^>]+>/g, "");
      const visible = raw.includes("<svg")
        ? raw
        : esc(raw.replaceAll("&lt;", "<").replaceAll("&gt;", ">"));
      return `<div class="lesson-card${v.showDemo && i === q.key ? " example-key" : ""}">${button("option:" + i, `<span>${visible}</span>`, "answer", label)}${say ? button("say:" + i, icon("hear"), "listen", "Listen to this choice. " + label) : ""}</div>`;
    })
    .join("")}</div>`;
}
function build(v: View, q: Step) {
  const { tiles, size } = q.build!;
  const full = v.tiles.length === size,
    words = tiles.some((t) => t.length > 3);
  const slots = repeat(
    size,
    (i) =>
      `<span class="${v.tiles[i] != null ? "filled" : i === v.tiles.length ? "active" : ""}">${esc(v.tiles[i] ?? "")}</span>`,
  );
  return `<div class="lesson-build ${words ? "words" : ""}"><div class="lesson-line"><div class="lesson-slots" aria-live="polite" aria-label="Your answer">${slots}</div>
 ${button("undo", icon("undo"), "erase", "Undo", !v.tiles.length)}
 ${button("clear", icon("clear"), "erase", "Clear", !v.tiles.length)}</div>
 <div class="lesson-line">${tiles.map((t, i) => button("tile:" + i, esc(t), "key", t, full)).join("")}
 ${button("check", icon("check") + "Check", "go", "Check my answer", !full)}</div></div>`;
}
function fill(v: View, q: Step) {
  const f = q.fill!;
  const first = f.start || 0;
  const tower = v.code === "EE.10",
    tray = v.code === "A.2";
  const shown = f.icon || (f.kind === "stars" ? icon("star") : "");
  const size = tray ? 34 : f.capacity >= 15 ? 24 : 32;
  return `<div class="lesson-count ${tower || v.code === "EE.9" ? "measured" : ""}"><div class="lesson-pieces ${tray ? "ten" : ""} ${f.kind ?? "dots"}" style="--size:${size}px">
 ${repeat(f.capacity, (i) => `<i class="${i < v.count ? "set" : ""} ${i < first ? "given" : ""}">${i < v.count ? shown : ""}</i>`)}
 </div>
 <div class="lesson-line">
 ${button("minus", "−", "key", "Take one away", v.count <= 0)}
 <strong aria-live="polite">${v.count}</strong>
 ${button("plus", "+", "key", "Add one", v.count >= f.capacity)}
 ${button("check", icon("check") + "Check", "go", "Check my answer")}
 </div></div>`;
}

export function studyView(v: View): string {
  const q = v.task.steps[v.index],
    last = v.index === v.task.steps.length - 1,
    done = v.complete,
    model = done || v.showDemo ? q.demo || q.model : q.model;
  const hint =
    done || v.showDemo ? q.worked : v.showExample ? v.task.example : v.hint;
  const msg = hint
    ? `<div class="lesson-message ${done ? "success" : ""}" aria-live="polite">${icon(done ? "star" : v.showDemo ? "eye" : v.showExample ? "book" : "bulb")}<span>${esc(hint)}</span></div>`
    : "";
  // The two measure models have one 18×18 or 37×37 target for each unit.
  // Build the learner's cubes directly in that row or stack.
  const measured = (v.code === "EE.10" || v.code === "EE.9") && !!q.fill;
  const tall = measured && v.code === "EE.10";
  const overlay =
    measured && model
      ? (tall ? model.replace("0 0 134 156", "0 -40 134 196") : model).replace(
          "</svg>",
          repeat(v.count, (i) => {
            const x = tall ? 71 : 8 + 37 * i,
              y = tall ? 129 - i * 18 : 50,
              r = tall ? 18 : 37;
            return `<rect x="${x}" y="${y}" width="${r}" height="${r}" rx="2" fill="#66dcc0" stroke="#16495a" stroke-width="2"/><path d="M${x + 3} ${y + 4}h${r - 6}" stroke="#dafff8" stroke-width="2"/>`;
          }) + "</svg>",
        )
      : model;
  const figure = model
    ? `<div class="lesson-figure" ${q.say && !v.showDemo && !done ? 'role="img" aria-label="' + esc(q.say) + '"' : ""}>${overlay}</div>`
    : "";
  // Only stack pictures when there is something to see in both states.
  // A worked diagram with no initial model belongs with the feedback.
  const separate = !done && !q.model && !!q.demo;
  const alternate = v.showDemo ? q.model : q.demo;
  const drawing =
    !done && q.model && q.demo && q.demo !== q.model
      ? `<div class="lesson-pictures">${figure}<div class="lesson-figure" aria-hidden="true">${alternate || ""}</div></div>`
      : figure;
  const next = last ? "Continue" : "Next";
  const progress = repeat(
    v.task.steps.length,
    (i) =>
      `<i aria-hidden="true" class="${i < v.index || (i === v.index && done) ? "past" : i === v.index ? "here" : ""}"></i>`,
  );
  const construction = q.build
    ? build(v, q)
    : q.fill
      ? fill(v, q)
      : choices(v, q);
  const speaker = button("read", icon("hear"), "voice", "Read aloud");

  return `<div class="lesson-mask${separate ? " with-demo" : ""}"><section class="lesson-board" role="dialog" aria-label="${esc(v.task.concept)}">
 <div class="lesson-band">${done ? "" : button("back", icon("back"), "back", "Go back")}
 <div class="lesson-place">${esc(v.context || v.task.concept)}</div>
 ${v.hp == null ? "" : `<span class="lesson-hp" aria-label="${v.hp} hearts">♥ ${v.hp}</span>`}
 ${v.task.steps.length > 1 ? `<div class="lesson-dots" role="img" aria-label="Step ${v.index + 1} of ${v.task.steps.length}">${progress}</div>` : ""}
 </div>
 <div class="lesson-paper">
 <div class="lesson-question">
 <div class="lesson-pet"><img alt="" draggable="false" src="${image(v.pet)}"></div>
 <div><h2>${esc(done ? (last ? "You did it!" : "That’s right!") : q.ask)}</h2></div>${speaker}</div>
 ${q.hear && !done ? button("hear", icon("hear") + "Hear the number", "sound", "Hear the number") : ""}
 ${separate ? "" : drawing}
 ${done ? msg + button("next", next + icon("next"), "go", next) : construction}
 </div>
 ${
   done
     ? ""
     : `<div class="lesson-help">
 ${button("hint", icon("bulb") + "Hint", "tool", "Give me a hint", v.showDemo)}
 ${button("example", icon("book") + "Example", "tool", "Show an example", v.showDemo)}
 ${v.hint && !v.showDemo ? button("show", icon("eye") + "Show me", "tool", "Show me how") : ""}
 </div>
 ${msg ? `<div class="lesson-note">${separate ? drawing : ""}${msg}</div>` : ""}`
 }
 </section></div>`;
}

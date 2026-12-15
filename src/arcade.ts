import { image, sound, preferences } from "./sound";
import { valley } from "./valley";
import "./arcade.css";

const controls: Record<string, string> = {
  catch: "Tap a path to move the basket. The arrow keys work too.",
  cross:
    "Tap a lane or press the arrows to steer. Leave a clear path for the boat.",
  jump: "Wait until the next landing is close. When the arrow lights up, tap Jump or press Space.",
  sneak: "Wait until the path ahead is clear. Tap Go or press Space to move.",
  pair: "Turn over two cards. Can you find all the pairs?",
  switch: "Watch the lights. Then tap the buttons in the same order.",
  pipe: "Tap a tile to turn it. Make a path from the star to the flag.",
};
const startLines = [
  "We caught the mail!",
  "The frog can get out now!",
  "The honey’s flowing again!",
  "We got the grain through!",
  "Each crate has a match.",
  "The ovens are off!",
  "The river’s running downhill!",
  "The ferry made it home!",
  "The gears fit!",
  "You reached the press!",
  "The engine’s running!",
  "We caught every board!",
  "The clock’s working again!",
  "The purse is safe!",
  "We matched the tracks!",
  "We made it to Orbis!",
  "We’re through the canal!",
  "The signal’s up!",
];
const html = (n: number, fn: (i: number) => string) =>
  Array.from({ length: n }, (_, i) => fn(i)).join("");
const img = (key: string) =>
  `<img alt="" draggable="false" src="${image(key)}">`;
const button = (action: string, view: string, label: string, cls = "") =>
  `<button type="button" class="${cls}" data-arc="${action}" aria-label="${label}">${view}</button>`;
const draw = (shapes: string) =>
  `<svg viewBox="0 0 100 100" aria-hidden="true" fill="#ffa730" stroke="#462819" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">${shapes}</svg>`;
const board = draw(
  '<path fill="#c56c34" d="M6 31L87 20L94 59L15 77Z"/><path fill="#ffbf65" d="M6 31L85 15L91 46L13 64Z"/><path stroke="#b56232" d="M19 43L65 34M58 43L81 39"/><circle cx="76" cy="28" r="4" fill="#d6f2ed"/>',
);
const mail = draw(
  '<path fill="#fff4c4" d="M7 20H93V80H7Z"/><path stroke="#ad7648" d="M8 79L47 44L92 79"/><path fill="#fffdf0" d="M7 20L50 59L93 20Z"/><circle cx="50" cy="55" r="11" fill="#e44830"/>',
);
const wood = draw(
  '<path fill="#9f572f" d="M16 31H85Q98 45 87 63L17 67Z"/><ellipse cx="82" cy="47" rx="13" ry="17" fill="#f9c56c"/><ellipse cx="17" cy="49" rx="14" ry="18" fill="#f9c56c"/><path d="M10 43Q24 29 24 49T11 56Q8 49 16 50M35 40L53 39M47 55L64 54" stroke="#7d3824" fill="none"/>',
);
const spark = draw(
  '<path fill="#ffdc57" d="M50 5L61 36L94 38L68 59L76 92L50 73L23 92L32 59L6 38L39 36Z"/><path fill="none" stroke="white" d="M22 44L43 42L49 22"/>',
);
const basket = draw(
  '<path fill="none" stroke-width="8" d="M16 40Q50 -7 83 40"/><path fill="#ec9841" d="M7 41H93L79 80H21Z"/><path d="M17 57H83M21 69H79M36 47L39 77M50 47V77M64 47L61 77" stroke="#8f421e"/><rect x="4" y="36" width="92" height="12" rx="6" fill="#ffe084"/>',
);
const ship = draw(
  '<path fill="#f7a044" d="M50 6Q110 44 78 93H22Q-10 44 50 6Z"/><path fill="#995138" d="M50 26Q89 49 69 80H31Q11 49 50 26Z"/><path stroke="#fbd179" d="M24 55H76M27 68H73" stroke-width="6"/>',
);
const lily = draw(
  '<path fill="#459d43" d="M5 51A45 22 0 1 0 95 51A45 22 0 1 0 5 51Z"/><path fill="#a8e553" d="M53 45L71 29A45 22 0 1 0 90 37Z"/><path d="M17 48L41 45M57 56L72 58" stroke="#61ab32"/>',
);
const flower = draw(
  html(
    6,
    (i) =>
      `<ellipse cx="50" cy="32" rx="18" ry="27" fill="#ffa0d3" transform="rotate(${i * 60},50,50)"/>`,
  ) + '<circle cx="50" cy="50" r="24" fill="#ffe082"/>',
);
const gear = draw(
  '<path fill="#8ac8e4" d="M40 4H60L65 15L82 13L93 32L84 44V56L93 68L82 87L65 85L60 96H40L35 85L18 87L7 68L16 56V44L7 32L18 13L35 15Z"/><circle cx="50" cy="50" r="24" fill="#2a6a84"/><circle cx="50" cy="50" r="12" fill="#ffe8b1"/>',
);
const fruit = draw(
  '<path d="M49 30Q-2 -3 12 57T50 89Q84 101 90 52T49 30" fill="#ed5b46"/><path d="M52 38L43 8"/><path d="M49 24Q49 5 75 7Q82 25 49 24Z" fill="#a3e45e"/><path stroke="white" stroke-width="7" fill="none" d="M29 37Q20 39 23 53"/>',
);
const tracks = draw(
  '<path fill="#763735" d="M22 72Q50 5 78 72Q87 95 50 85Q13 95 22 72Z"/>' +
    html(
      4,
      (i) =>
        `<ellipse cx="${13 + 25 * i}" cy="${i === 0 || i === 3 ? 39 : 20}" rx="10" ry="14"/>`,
    ),
);
const speaker = draw(
  '<path d="M12 39H30L56 16V84L30 61H12Z" fill="#76411d"/><path d="M66 35Q78 50 66 65M76 22Q96 50 76 78" stroke-width="7" fill="none"/>',
);
const stripes = html(3, (j) => `<i class="arc-current arc-current${j}"></i>`);
const pos = (n: number, total: number) => (100 * (n + 0.5)) / total;
const pace = () => (preferences.motion ? 1 : 0.7);

export class Arcade {
  private el = document.createElement("section");
  private stage!: HTMLElement;
  private prompt!: HTMLElement;
  private pet: string;
  private index: number;
  private zone: (typeof valley)[number];
  private mode: string;
  private guide = false;
  private slow: boolean;
  private raf = 0;
  private last = 0;
  private clock = 0;
  private started = false;
  private over = false;
  private paused = false;
  private busy = 0;
  private then?: () => void;
  private points = 0;
  private goal = 0;
  private mistakes = 0;
  private lastAdvice = "";
  private helpTarget = "";
  private oldFocus: HTMLElement | null;
  private tickGame?: (dt: number) => void;
  private act?: (key: string) => void;
  private finish: () => void;
  private back: () => void;
  private speak: (text: string) => void;
  private closed = false;
  constructor(
    host: HTMLElement,
    index: number,
    pet: string,
    slow: boolean,
    finish: () => void,
    back: () => void,
    speak: (text: string) => void,
  ) {
    this.index = index;
    this.zone = valley[index];
    this.mode = this.zone.mode;
    this.pet = pet;
    this.finish = finish;
    this.back = back;
    this.slow = slow;
    this.speak = speak;
    this.oldFocus = document.activeElement as HTMLElement | null;
    this.el.className = "arc-root arc-" + this.mode;
    this.el.setAttribute("role", "dialog");
    this.el.setAttribute("aria-modal", "true");
    this.el.setAttribute("aria-label", this.zone.mission);
    this.el.style.setProperty("--arc-color", this.zone.tint);
    this.el.style.setProperty("--arc-bg", `url("${image("land" + index)}")`);
    this.el.innerHTML = `<div class="arc-brief">
    <div class="arc-badge">${img(pet)}</div>
    <b>${this.zone.area}</b>
    <h2>${this.zone.mission}</h2><p>${controls[this.mode]}</p>
    <div class="arc-row">${button("back", "↩", "Back")}${button("read", speaker, "Read aloud", "arc-speaker")}${button("start", "Play ▶", "Play", "arc-primary")}</div>
   </div>`;
    host.appendChild(this.el);
    this.el.addEventListener("click", this.handleClick);
    window.addEventListener("keydown", this.keyDown, true);
    document.addEventListener("visibilitychange", this.visible);
    this.find("start").focus({ preventScroll: true });
  }
  private visible = () => {
    if (document.hidden && this.started && !this.paused && !this.over)
      this.pause();
  };
  destroy() {
    if (this.closed) return;
    this.closed = true;
    cancelAnimationFrame(this.raf);
    window.removeEventListener("keydown", this.keyDown, true);
    document.removeEventListener("visibilitychange", this.visible);
    this.el.removeEventListener("click", this.handleClick);
    this.el.remove();
    if (this.oldFocus?.isConnected)
      this.oldFocus.focus({ preventScroll: true });
  }
  private find(key: string) {
    return this.el.querySelector<HTMLButtonElement>(`[data-arc="${key}"]`)!;
  }
  private keyDown = (e: KeyboardEvent) => {
    if (e.altKey || e.metaKey || e.ctrlKey) return;
    const k = e.key.toLowerCase();
    const focus = document.activeElement as HTMLElement;
    e.stopPropagation();
    if (k === "tab") {
      const list = [
        ...this.el.querySelectorAll<HTMLButtonElement>("button:not(:disabled)"),
      ].filter((el) => el.getClientRects().length);
      const idx = list.indexOf(focus as HTMLButtonElement);
      if (
        idx === -1 ||
        (idx === 0 && e.shiftKey) ||
        (idx === list.length - 1 && !e.shiftKey)
      ) {
        e.preventDefault();
        list[e.shiftKey ? list.length - 1 : 0]?.focus();
      }
      return;
    }
    if (e.repeat) {
      e.preventDefault();
      return;
    }
    if (k === "escape") {
      e.preventDefault();
      this.command(this.started ? "pause" : "back");
      return;
    }
    if (k === "r") {
      this.command("read");
      return;
    }
    if (!this.started || this.paused || this.over) return;
    if (
      k === " " &&
      ["sneak", "jump"].includes(this.mode) &&
      (!focus?.matches("button") || focus.dataset.arc === "go")
    ) {
      e.preventDefault();
      this.command("go");
      return;
    }
    if (k === "enter" || k === " ") return;
    if (k === "h") {
      this.command("guide");
      return;
    }
    let key = (
      {
        a: "left",
        d: "right",
        arrowleft: "left",
        arrowright: "right",
      } as Record<string, string>
    )[k];
    if (/^[1-9]$/.test(k)) key = "tile" + (Number(k) - 1);
    if (!key) return;
    e.preventDefault();
    if (
      (key === "left" || key === "right") &&
      !["cross", "catch"].includes(this.mode)
    ) {
      const choices = [
        ...this.stage.querySelectorAll<HTMLButtonElement>(
          "button:not(:disabled)",
        ),
      ];
      if (!choices.length) return;
      const i = choices.indexOf(focus as HTMLButtonElement);
      choices[
        (Math.max(0, i) + (key === "left" ? choices.length - 1 : 1)) %
          choices.length
      ].focus();
    } else this.command(key);
  };
  private handleClick = (e: Event) => {
    e.stopPropagation();
    const target = (e.target as HTMLElement)?.closest<HTMLElement>("[data-arc]")
      ?.dataset.arc;
    if (target) this.command(target);
  };
  private command(key: string) {
    if (this.closed || this.over) return;
    if (key === "back") {
      this.back();
      return;
    }
    if (key === "read") {
      this.speak(
        this.zone.mission +
          " " +
          controls[this.mode] +
          (this.lastAdvice ? " " + this.lastAdvice : ""),
      );
      return;
    }
    if (key === "start") {
      if (!this.started) this.start();
      return;
    }
    if (!this.started) return;
    if (key === "pause") {
      this.pause();
      return;
    }
    if (this.paused) return;
    if (key === "guide") {
      this.guide = !this.guide;
      this.find("guide").setAttribute("aria-pressed", String(this.guide));
      this.showTarget(this.helpTarget);
      return;
    }
    if (key === "slow") {
      this.slow = !this.slow;
      this.find("slow").setAttribute("aria-pressed", String(this.slow));
      return;
    }
    if (this.busy <= 0) this.act?.(key);
  }
  private showTarget(key = "") {
    this.helpTarget = key;
    const old = this.el.querySelector<HTMLElement>("[data-arc-next]");
    const next = key && this.guide ? this.find(key) : null;
    if (next === old) return;
    old?.removeAttribute("data-arc-next");
    next?.setAttribute("data-arc-next", "");
  }
  private pause() {
    this.paused = !this.paused;
    this.el.classList.toggle("arc-paused", this.paused);
    this.el.querySelector(".arc-game")?.toggleAttribute("inert", this.paused);
    this.el.querySelector<HTMLElement>(".arc-rest")!.hidden = !this.paused;
    if (this.paused)
      this.el
        .querySelector<HTMLButtonElement>(".arc-rest button:last-child")!
        .focus();
    else this.stage.focus();
  }
  private cue(text: string) {
    if (this.lastAdvice === text) return;
    this.prompt.textContent = this.lastAdvice = text;
  }
  private later(delay: number, fn: () => void) {
    this.showTarget();
    this.busy = delay;
    this.then = fn;
  }
  private frame = (ms: number) => {
    const dt = Math.min(0.055, Math.max(0, (ms - this.last) / 1000));
    this.last = ms;
    if (!this.paused && !document.hidden) {
      if (this.busy > 0) {
        this.busy -= dt;
        if (this.busy <= 0) {
          const job = this.then;
          this.then = undefined;
          job?.();
        }
      } else if (!this.over) {
        const delta = dt * pace() * (this.slow ? 0.67 : 1);
        this.clock += delta;
        this.tickGame?.(delta);
      }
    }
    if (!this.closed) this.raf = requestAnimationFrame(this.frame);
  };
  private progress(n: number) {
    this.points = n;
    this.el.querySelector(".arc-count")!.textContent = `${n} / ${this.goal}`;
    this.el.querySelector<HTMLElement>(".arc-fill")!.style.width =
      (n * 100) / this.goal + "%";
  }
  private checkpoint(onMore: () => void) {
    this.progress(this.points + 1);
    if (this.points >= this.goal) {
      this.over = true;
      this.el.classList.add("arc-won");
      this.cue(startLines[this.index]);
      this.el
        .querySelector(".arc-stage")!
        .insertAdjacentHTML(
          "beforeend",
          `<div class="arc-success">${spark}<strong>${startLines[this.index]}</strong></div>`,
        );
      sound.fx("equip");
      this.later(1.25, () => this.finish());
    } else {
      sound.fx("found");
      onMore();
    }
  }
  private retry(text: string) {
    this.mistakes++;
    this.cue(text);
    if (this.mistakes === 2 && !this.guide) this.command("guide");
    if (this.mistakes === 3 && !this.slow) this.command("slow");
    sound.fx("guard");
  }
  private start() {
    this.started = true;
    this.el.innerHTML = `<div class="arc-game"><div class="arc-head">${button("pause", "Ⅱ", "Pause")}
   <div class="arc-progress"><b>${this.zone.area}</b><div><i class="arc-fill"></i></div></div><b class="arc-count"></b>
   ${button("read", speaker, "Read aloud", "arc-speaker")}</div>
   <div class="arc-stage" tabindex="-1"></div>
   <footer><div class="arc-cue" role="status"></div><div class="arc-row">${button("slow", "Slow", "Slow down")}${button("guide", "Show me", "Show me the next move")}</div></footer></div>
   <div class="arc-rest" hidden><div class="arc-brief"><h2>${this.zone.mission}</h2><p>${controls[this.mode]}</p><div class="arc-row">${button("back", "Leave", "Leave")}${button("pause", "Keep playing", "Keep playing", "arc-primary")}</div></div></div>`;
    this.stage = this.el.querySelector(".arc-stage")!;
    this.prompt = this.el.querySelector(".arc-cue")!;
    this.stage.focus({ preventScroll: true });
    this.cue(controls[this.mode]);
    this.find("slow").setAttribute("aria-pressed", String(this.slow));
    if (this.mode === "pipe") this.find("slow").hidden = true;
    this.find("guide").setAttribute("aria-pressed", "false");
    if (this.mode === "catch" || this.mode === "cross") this.lanes();
    if (this.mode === "jump" || this.mode === "sneak") this.hop();
    if (this.mode === "pipe") this.pipes();
    if (this.mode === "pair") this.pairs();
    if (this.mode === "switch") this.chimes();
    if (this.mode !== "pipe") this.progress(0);
    this.raf = requestAnimationFrame(this.frame);
  }

  private lanes() {
    const cross = this.mode === "cross",
      logs = cross ? (this.index === 7 ? 1 : 2) : 0,
      N = cross ? 3 : 4;
    this.goal = cross ? 7 : 5;
    const what = cross ? "logs" : this.index === 0 ? "letters" : "boards";
    this.stage.innerHTML = `<div class="arc-lanes ${cross ? "arc-water" : ""}">
   ${cross ? stripes : ""}${html(N, (i) => button("tile" + i, `<span>${i + 1}</span>`, "Move to lane " + (i + 1), "arc-lane"))}
   <div class="arc-skip"></div>
   <div class="arc-traveler">${cross ? ship : basket}${img(this.pet)}</div>
   </div><div class="arc-row arc-steer">${button("left", "◀", "Go left")}${button("right", "▶", "Go right")}</div>`;
    const holder = this.el.querySelector<HTMLElement>(".arc-skip")!,
      avatar = this.el.querySelector<HTMLElement>(".arc-traveler")!;
    let lane = 1,
      current = lane,
      previous = -1,
      fallen = 0,
      occupied: number[] = [];
    const refresh = () => {
      const right = (i: number) =>
        cross ? !occupied.includes(i) : occupied.includes(i);
      const next = Array.from({ length: N }, (_, i) => i)
        .filter(right)
        .sort((a, b) => Math.abs(a - lane) - Math.abs(b - lane))[0];
      this.showTarget(right(lane) ? "" : "tile" + next);
      for (let i = 0; i < N; i++)
        this.find("tile" + i).setAttribute("aria-pressed", String(i === lane));
    };
    const spawn = () => {
      fallen = 0;
      const lane1 =
        cross && this.points % 3 === 0
          ? lane
          : (previous + 1 + Math.floor(Math.random() * (N - 1))) % N;
      previous = lane1;
      occupied = [lane1];
      if (logs > 1) occupied.push((lane1 + (this.points % 2 ? 1 : 2)) % N);
      holder.innerHTML = occupied
        .map(
          (i) =>
            `<div class="arc-drop" data-lane="${i}" style="left:${pos(i, N)}%">${cross ? wood : this.index === 0 ? mail : board}</div>`,
        )
        .join("");
      holder.style.top = "7%";
      refresh();
    };
    spawn();
    this.cue(
      cross
        ? "Find a lane with no logs."
        : `Move the basket under the ${what}.`,
    );
    this.act = (key) => {
      const next =
        key === "left"
          ? lane - 1
          : key === "right"
            ? lane + 1
            : key.startsWith("tile")
              ? +key.slice(4)
              : -1;
      if (next >= 0 && next < N && lane !== next) {
        lane = next;
        refresh();
        sound.fx("move");
      }
    };
    this.tickGame = (dt) => {
      current += (lane - current) * Math.min(1, dt * 18);
      avatar.style.left = pos(current, N) + "%";
      fallen += (dt / (cross ? 2.1 : 2.35)) * (1 + 0.045 * this.points);
      holder.style.top = 7 + fallen * 70 + "%";
      if (fallen >= 1) {
        const close = occupied.some((i) => Math.abs(current - i) < 0.58);
        if (close !== cross) {
          holder.innerHTML = "";
          this.cue(
            cross
              ? "That’s clear. Keep steering!"
              : this.points === 0
                ? "You’ve got one!"
                : "Watch for the next one.",
          );
          this.checkpoint(() => this.later(0.25, spawn));
        } else {
          avatar.classList.add("arc-shake");
          this.retry(
            cross
              ? "The log bumped the boat. Try an open lane."
              : "It slipped by. Here comes another one!",
          );
          this.later(0.82, () => {
            avatar.classList.remove("arc-shake");
            spawn();
          });
        }
      }
    };
  }
  private hop() {
    const jump = this.mode === "jump",
      pond = this.index === 1,
      sky = this.index === 15;
    const end = pond
      ? "f18"
      : sky
        ? "f22"
        : jump
          ? "gear"
          : this.index === 3
            ? "yard"
            : "shop";
    this.goal = jump ? 5 : 4;
    const surface = pond ? lily : sky ? flower : jump ? gear : "";
    this.stage.innerHTML = `<div class="arc-leap ${pond ? "arc-water" : sky ? "arc-sky" : jump ? "arc-press" : "arc-field"}">
  ${pond ? stripes : ""}<div class="arc-deck"></div>
  <div class="arc-runner">${img(this.pet)}</div></div>
  <div class="arc-row arc-steer">${button("go", jump ? "Jump" : "Go", jump ? "Jump" : "Go", "arc-primary")}</div>`;
    const deck = this.el.querySelector<HTMLElement>(".arc-deck")!,
      avatar = this.el.querySelector<HTMLElement>(".arc-runner")!;
    const distance = 80 / this.goal;
    // Each successful landing is a checkpoint. Arrived supports stop moving.
    const left = (i: number) => 10 + distance * i;

    let arrival = 0,
      from = 0,
      now = 0,
      advancing = false,
      ready = false;
    const arrange = () => {
      deck.innerHTML = html(this.goal + 1, (i) => {
        const goal = i === this.goal;
        const target = goal && jump;
        const obj = jump ? surface : "<i></i>";
        return (
          `<div class="arc-pad" style="left:${left(i)}%;top:65%">${obj}${target ? (end === "gear" ? spark : img(end)) : ""}</div>` +
          (!jump && i > 0
            ? `<div class="arc-sentry" style="left:${left(i) - distance * 0.5}%">${img("f" + this.index)}</div>`
            : "")
        );
      });
      avatar.style.left = left(this.points) + "%";
    };
    const offset = (i: number) =>
      Math.sin(this.clock * (this.index === 9 ? 1.75 : 1.32) + i * 2.18) *
      (jump ? 27 : 40);
    const set = (value: boolean) => {
      ready = value;
      this.find("go").classList.toggle("arc-ready", value);
      this.find("go").innerHTML = (value ? "➜ " : "") + (jump ? "Jump" : "Go");
      this.showTarget(value ? "go" : "");
    };
    arrange();
    const pads = this.el.querySelectorAll<HTMLElement>(".arc-pad"),
      watch = this.el.querySelectorAll<HTMLElement>(".arc-sentry");
    const reset = () => {
      const next = this.points + 1;
      for (let i = 0; i < pads.length; i++) {
        pads[i].style.top =
          jump && i > this.points ? 65 + offset(i) + "%" : "65%";
        pads[i].classList.toggle("arc-current-pad", i === next);
        if (i < watch.length) {
          watch[i].style.top = 52 + offset(i + 1) + "%";
          watch[i].hidden = i < this.points;
        }
      }
      const can = jump
        ? Math.abs(offset(next)) < 11
        : Math.abs(52 + offset(next) - 60) > 23;
      if (can !== ready || this.lastAdvice === controls[this.mode]) {
        set(can);
        this.cue(
          can
            ? jump
              ? "Jump now!"
              : "The path is clear. Go!"
            : jump
              ? "Wait until it gets closer."
              : "Wait until the guard moves away.",
        );
      }
    };
    reset();
    this.act = (key) => {
      if (key !== "go" || advancing) return;
      if (ready) {
        from = left(this.points);
        now = 0;
        advancing = true;
        arrival = jump ? offset(this.points + 1) : 0;
        set(false);
        sound.fx(jump ? "leap" : "move");
      } else {
        this.retry(
          jump
            ? "Too far! Watch for the arrow on Jump."
            : "The guard spotted you. Wait for the arrow on Go.",
        );
        avatar.classList.add("arc-shake");
        this.later(0.9, () => {
          avatar.classList.remove("arc-shake");
          this.lastAdvice = controls[this.mode];
          reset();
        });
      }
    };
    this.tickGame = (dt) => {
      if (!advancing) {
        reset();
        return;
      }
      // Freeze the arrangement at takeoff. Timing is judged on the single press.
      now = Math.min(1, now + dt * 2.65);
      const arc = preferences.motion && jump ? 32 * Math.sin(now * Math.PI) : 0;
      avatar.style.left = from + distance * now + "%";
      avatar.style.top = 60 - arc + arrival * now + "%";
      if (now >= 1) {
        advancing = false;
        avatar.style.top = "60%";
        pads[this.points + 1].style.top = "65%";
        this.cue("Safe!");
        this.checkpoint(() => {
          this.lastAdvice = controls[this.mode];
          reset();
        });
      }
    };
  }
  private pipes() {
    const honey = this.index === 2,
      wire = this.index === 10;
    // Directions are N, E, S, W. A stream advances only across matching edges.
    const path = honey
      ? [0, 1, 4, 7, 8]
      : wire
        ? [0, 3, 6, 7, 4, 1, 2, 5, 8]
        : [0, 1, 2, 5, 4, 3, 6, 7, 8];
    const tint = honey ? "#ffb327" : wire ? "#9dff8e" : "#75e4ff";
    const side = (i: number, j: number) =>
      j - i === 1 ? 1 : j - i === -1 ? 3 : j - i === 3 ? 2 : 0;
    const correct = Array.from({ length: 9 }, (_, i) => {
      const at = path.indexOf(i);
      return at < 0
        ? [1, 2]
        : [
            at ? side(i, path[at - 1]) : 3,
            at === path.length - 1 ? 1 : side(i, path[at + 1]),
          ];
    });
    const rotation = correct.map((_, i) =>
      i % 3 === 0 && path.length > 6 ? 0 : 1 + Math.floor(Math.random() * 3),
    );
    rotation[0] = 1;
    const dirs = (i: number) => correct[i].map((n) => (n + rotation[i]) % 4);
    const names = ["up", "right", "down", "left"];
    const route = (i: number) => {
      const ds = dirs(i),
        ends = ["50 0", "100 50", "50 100", "0 50"];
      return `M${ends[ds[0]]} L50 50 L${ends[ds[1]]}`;
    };
    this.stage.innerHTML = `<div class="arc-install"><span>★</span><div class="arc-grid">${html(9, (i) => button("tile" + i, "", "Tile " + (i + 1), "arc-pipe"))}</div><span>⚑</span></div>`;
    this.goal = path.length;
    const update = () => {
      const lit = new Set<number>();
      let i = 0,
        entry = 3,
        reached = false;
      while (i >= 0 && i < 9 && !lit.has(i) && dirs(i).includes(entry)) {
        lit.add(i);
        const exit = dirs(i).find((n) => n !== entry)!;
        if (exit === 1 && i === 8) {
          reached = true;
          break;
        }
        if ((exit === 1 && i % 3 === 2) || (exit === 3 && i % 3 === 0)) break;
        i += [-3, 1, 3, -1][exit];
        entry = (exit + 2) % 4;
      }
      for (let n = 0; n < 9; n++) {
        const b = this.find("tile" + n);
        const line = route(n);
        b.innerHTML = draw(
          `<g fill="none" stroke-linecap="butt"><path d="${line}" stroke="#352b29" stroke-width="37"/><path d="${line}" stroke="${lit.has(n) ? tint : "#dac598"}" stroke-width="24"/><path d="${line}" stroke="white" stroke-width="5" opacity=".65" /></g>` +
            (lit.has(n)
              ? '<circle cx="50" cy="50" r="7" fill="white" stroke-width="2"/>'
              : ""),
        );
        b.classList.toggle("arc-lit", lit.has(n));
        b.setAttribute(
          "aria-label",
          `Tile ${n + 1}, ${dirs(n)
            .map((d) => names[d])
            .join(" and ")}${lit.has(n) ? ", connected" : ""}`,
        );
      }
      // Present progress as a single route, including valid shortcuts.
      this.progress(
        reached ? this.goal - 1 : Math.min(this.goal - 1, lit.size),
      );
      if (reached) {
        this.checkpoint(() => {});
        return;
      }
      const goal = path.find(
        (n) => !correct[n].every((side) => dirs(n).includes(side)),
      );
      this.showTarget(goal === undefined ? "" : "tile" + goal);
    };
    this.act = (key) => {
      if (!key.startsWith("tile")) return;
      const i = +key.slice(4);
      rotation[i] = (rotation[i] + 1) % 4;
      sound.fx("tap");
      update();
    };
    update();
  }

  private pairs() {
    const orchard = this.index === 4,
      gate = this.index === 8;
    const icons = orchard
      ? [fruit, img("berry"), flower, mail]
      : gate
        ? [spark, img("bell"), img("glove"), lily].map(
            (icon) => gear + "<span>" + icon + "</span>",
          )
        : ["pup", "fox", "bird", "bun"].map(
            (p) => img(p) + "<span>" + tracks + "</span>",
          );
    const names = orchard
      ? ["apple", "berry", "flower", "letter"]
      : gate
        ? ["star gear", "bell gear", "glove gear", "leaf gear"]
        : ["dog track", "fox track", "bird track", "rabbit track"];
    this.goal = orchard ? 3 : 4;
    const deck = Array.from({ length: 2 * this.goal }, (_, i) => i % this.goal);
    for (let n = deck.length - 1; n > 0; n--) {
      const swap = Math.floor(Math.random() * (n + 1));
      [deck[swap], deck[n]] = [deck[n], deck[swap]];
    }
    const back = orchard ? basket : gate ? gear : tracks;
    this.stage.innerHTML = `<div class="arc-cards" style="--arc-cols:${this.goal}">${html(deck.length, (i) => button("tile" + i, "", "Card " + (i + 1), "arc-card"))}</div>`;
    const face = (i: number, up: boolean) => {
      const b = this.find("tile" + i);
      b.classList.toggle("arc-face", up);
      b.innerHTML = up ? icons[deck[i]] : back;
      b.setAttribute(
        "aria-label",
        `Card ${i + 1}${up ? ", " + names[deck[i]] : ", face down"}`,
      );
    };
    const done = new Set<number>();
    let first = -1;
    const target = () =>
      this.showTarget(
        "tile" +
          deck.findIndex(
            (symbol, i) =>
              !done.has(i) &&
              i !== first &&
              (first < 0 || symbol === deck[first]),
          ),
      );
    const hide = () => {
      deck.forEach((_, i) => face(i, done.has(i)));
      this.cue("Turn over two cards to find a pair.");
      target();
    };
    const peek = () => {
      first = -1;
      this.cue("Take a good look. Can you remember where the pairs are?");
      deck.forEach((_, i) => face(i, true));
      this.later(this.slow ? 3.7 : 2.5, hide);
    };
    peek();
    this.act = (key) => {
      if (!key.startsWith("tile")) return;
      const i = +key.slice(4);
      if (i === first || done.has(i) || i >= deck.length) return;
      face(i, true);
      sound.fx("tap");
      if (first === -1) {
        first = i;
        this.cue(`Find the other ${names[deck[i]]}.`);
        target();
      } else if (deck[i] === deck[first]) {
        done.add(first);
        done.add(i);
        for (const j of [first, i]) {
          const b = this.find("tile" + j);
          b.classList.add("arc-checked");
          b.disabled = true;
        }
        first = -1;
        this.cue("Those match. Find the next pair!");
        this.checkpoint(target);
      } else {
        const a = first;
        first = -1;
        this.retry("Take another look. Those two are different.");
        this.later(this.slow ? 2.5 : 1.25, () => {
          face(a, false);
          face(i, false);
          if (this.mistakes === 3) peek();
          else {
            this.cue("Try another pair.");
            target();
          }
        });
      }
    };
  }
  private chimes() {
    const oven = this.index === 5,
      hall = this.index === 17,
      N = hall ? 4 : 3;
    const labels = ["star", "leaf", "apple", "flower"],
      sounds = [60, 64, 67, 72],
      colors = ["#ffb927", "#85cc86", "#ff9276", "#d38adb"];
    const symbols = [spark, lily, fruit, flower];
    this.goal = 3;
    let cursor = 0;
    const motif = [Math.floor(Math.random() * N)];
    for (let j = 1; j < 4; j++)
      motif.push((motif[j - 1] + 1 + Math.floor(Math.random() * (N - 1))) % N);
    this.stage.innerHTML = `<div class="arc-concert"><div class="arc-notes"></div>
   <div class="arc-row arc-pads">${html(N, (i) => button("tile" + i, symbols[i] + `<b>${i + 1}</b>`, labels[i], "arc-note"))}</div>
   ${button("repeat", "↻   Play it again", "Play the same pattern again")}</div>`;
    const notes = this.el.querySelector<HTMLElement>(".arc-notes")!;
    const lights = (i: number) => {
      for (let j = 0; j < N; j++) {
        const b = this.find("tile" + j);
        b.style.setProperty("--arc-gem", colors[j]);
        b.classList.toggle("arc-light", j === i);
      }
      if (i >= 0 && preferences.effects)
        sound.tone(sounds[i], 0.44, 0.136, 0, oven ? "triangle" : "sine");
    };
    const drawNotes = (k: number) => {
      notes.innerHTML = html(this.points + 2, (j) =>
        j < k ? symbols[motif[j]] : "<i></i>",
      );
    };
    const target = () => {
      this.showTarget("tile" + motif[cursor]);
    };
    const speed = () => (this.slow ? 0.79 : 0.48);
    const play = () => {
      cursor = 0;
      lights(-1);
      drawNotes(0);
      this.cue(oven ? "Watch the oven lights." : "Watch and listen.");
      this.find("repeat").disabled = true;
      this.stage.classList.add("arc-listen");
      const show = () => {
        if (cursor >= this.points + 2) {
          cursor = 0;
          drawNotes(0);
          this.cue("Your turn! Tap them in the same order.");
          this.find("repeat").disabled = false;
          this.stage.classList.remove("arc-listen");
          target();
          return;
        }
        lights(motif[cursor++]);
        drawNotes(cursor);
        this.later(speed(), () => {
          lights(-1);
          this.later(0.22, show);
        });
      };
      this.later(0.62, show);
    };
    play();
    this.act = (key) => {
      if (key === "repeat") {
        play();
        return;
      }
      if (!key.startsWith("tile")) return;
      const i = +key.slice(4);
      if (i >= N) return;
      lights(i);
      if (i !== motif[cursor]) {
        this.retry("That one was different. Let’s listen again.");
        this.later(0.9, play);
        return;
      }
      drawNotes(++cursor);
      this.later(0.22, () => {
        lights(-1);
        if (cursor >= this.points + 2) {
          this.cue("You got it! Watch for a longer pattern.");
          this.checkpoint(() => this.later(0.76, play));
        } else target();
      });
    };
  }
}

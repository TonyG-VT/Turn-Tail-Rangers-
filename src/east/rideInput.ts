import {
  ArrowBigLeft,
  ArrowBigRight,
  ChevronsDown,
  ChevronsUp,
  GitFork,
  KeyRound,
  Pause,
  Play,
  Turtle,
  Volume2,
  Check,
  RotateCcw,
  createElement,
  type IconNode,
} from "lucide";
import { goodSide, pathLength, routes, secretSide } from "../rail";
import type { RideControl } from "./contract";
import { hasGate, steeringCues, type Ride } from "./ride";
import "./ride.css";

export { rideInput } from "./ride";

type Action = RideControl["control"];
const keys: Record<string, Action> = {
  ArrowLeft: "left",
  KeyA: "left",
  ArrowRight: "right",
  KeyD: "right",
  ArrowDown: "brake",
  KeyS: "brake",
  ArrowUp: "boost",
  KeyW: "boost",
  Space: "glove",
};
const hold = (a: string) => a === "boost" || a === "brake";
const icon = (node: IconNode) =>
  createElement(node, { "aria-hidden": "true" }).outerHTML;
const button = (id: string, art: string, label: string) =>
  `<button type="button" data-x="${id}" aria-label="${label}">${art}<span>${label}</span></button>`;

// Pass the same image resolver as drawRide so the packed game can use data URLs.
// A owns the clock and accepted state. This layer sends intents and paints snapshots.
export function mountRideControls(
  el: HTMLElement,
  art: (key: string) => HTMLImageElement,
  send: (control: RideControl) => void,
  listen: (ids?: string[]) => void,
) {
  const pic = (key: string) =>
    `<img alt="" draggable="false" src="${art(key).src}">`;
  const crystal = pic("crystal");
  const arrow = [icon(ArrowBigLeft), icon(ArrowBigRight)];
  const signs = arrow
    .map(
      (a, i) => `<div class="er-sign" data-side="${i}">
      ${a}<i></i></div>`,
    )
    .join("");
  el.classList.add("east-ride");
  el.innerHTML = `
    <div class="er-head">
      <div class="er-route"><b></b><progress></progress></div>
      <div class="er-haul"><i>${icon(KeyRound)}</i>${crystal}<strong></strong></div>
      ${button("listen", icon(Volume2), "Listen")}
      ${button("pause", icon(Pause), "Pause")}
    </div>
    <div class="er-signs" aria-hidden="true">${signs}</div>
    <div class="er-steer">
      ${button("left", arrow[0], "Left")}${button("right", arrow[1], "Right")}
    </div>
    <div class="er-speed">
      ${button("brake", icon(ChevronsDown), "Brake")}
      ${button("glove", pic("glove"), "Lift gate")}
      ${button("boost", icon(ChevronsUp), "Boost")}
    </div>
    <div class="er-menu" role="dialog" aria-modal="true" aria-label="Pause" hidden>
      <div>
        ${button("help", icon(GitFork) + icon(Check), "Steering help")}
        ${button("slow", icon(Turtle) + icon(Check), "Go slower")}
        ${button("resume", icon(Play), "Keep riding")}
      </div>
    </div>`;
  const find = (s: string) => el.querySelector<HTMLElement>(s)!;
  const menu = find(".er-menu");
  const progress = el.querySelector("progress")!;
  const lantern = `<svg viewBox="0 0 32 32" aria-hidden="true">
      <path d="M9 9h14l2 3H7z" fill="#7c4724" stroke="#3c2014" stroke-width="1.6" stroke-linejoin="round"/>
      <rect x="8" y="12" width="16" height="14" rx="2" fill="#ffe66d" stroke="#5a3218" stroke-width="2"/>
      <rect x="11" y="14" width="10" height="10" rx="1" fill="#fff9c4"/>
      <path d="M16 12v14M8 19h16" stroke="#c8832c" stroke-width="1.4"/>
      <path d="M7 26h18v3H7z" fill="#7c4724" stroke="#3c2014" stroke-width="1.5" stroke-linejoin="round"/>
      <path d="M16 3v4M5 17H2M30 17h-3M6 10l2 2M26 10l-2 2" stroke="#ffe77a" stroke-width="2" stroke-linecap="round"/>
    </svg>`;
  const gateBar = `<svg viewBox="0 0 36 28" aria-hidden="true">
      <rect x="4" y="6" width="4" height="20" rx="1" fill="#7c4724" stroke="#3c2014" stroke-width="1.4"/>
      <rect x="28" y="6" width="4" height="20" rx="1" fill="#7c4724" stroke="#3c2014" stroke-width="1.4"/>
      <rect x="2" y="9" width="32" height="9" rx="2" fill="#d93b32" stroke="#451916" stroke-width="1.8"/>
      <path d="M7 18l5-9h4l-5 9zm10 0l5-9h4l-5 9zm10 0l4-7v5l-1 2z" fill="#fff1c4"/>
    </svg>`;
  const marks = {
    gate: gateBar,
    lantern,
    "lantern-crystal": lantern + crystal,
    retry: icon(RotateCcw),
    open: icon(Check),
    crystal,
    empty: "",
  };
  const signsBySide = [find('[data-side="0"]'), find('[data-side="1"]')];
  const buttons = new Map(
    [...el.querySelectorAll("button")].map((b) => [b.dataset.x!, b]),
  );
  const action = (id: string) => buttons.get(id)!;
  const key = find(".er-haul i");
  const count = find(".er-haul strong");
  let paused = false;
  let help = true;
  const abort = new AbortController();
  const opts = { signal: abort.signal };
  const emit = (control: Action, down = true, pointer?: number) =>
    send({ control, down, pointer });

  for (const [id, b] of buttons) {
    const pointers = new Set<number>();
    function activate(pointer?: number) {
      if (id === "listen") listen();
      else emit(id as Action, true, pointer);
    }
    b.addEventListener(
      "pointerdown",
      (e) => {
        if (e.button !== 0) return;
        e.preventDefault();
        if (hold(id)) {
          pointers.add(e.pointerId);
          b.setPointerCapture(e.pointerId);
        }
        activate(e.pointerId);
      },
      opts,
    );
    for (const type of [
      "pointerup",
      "pointercancel",
      "lostpointercapture",
    ] as const) {
      b.addEventListener(
        type,
        (e) => {
          if (pointers.delete(e.pointerId))
            emit(id as Action, false, e.pointerId);
        },
        opts,
      );
    }
    // Keyboard activation and assistive technology synthesize clicks without a pointer.
    b.addEventListener(
      "click",
      (e) => {
        if (!e.detail && !hold(id)) activate();
      },
      opts,
    );
  }

  el.addEventListener(
    "pointerdown",
    (e) => {
      if (
        paused ||
        e.button !== 0 ||
        (e.target as Element).closest("button,.er-head,.er-menu")
      )
        return;
      const box = el.getBoundingClientRect();
      emit(
        e.clientX < box.left + box.width / 2 ? "left" : "right",
        true,
        e.pointerId,
      );
    },
    opts,
  );
  el.addEventListener("contextmenu", (e) => e.preventDefault(), opts);

  const heldKeys = new Map<string, Action>();
  window.addEventListener(
    "keydown",
    (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.defaultPrevented) return;
      const target = e.target;
      if (
        target instanceof HTMLElement &&
        target.matches("input, textarea, select, [contenteditable=true]")
      )
        return;
      if (e.code === "Escape" || e.code === "KeyR") {
        e.preventDefault();
        if (e.repeat) return;
        if (e.code === "Escape") emit(paused ? "resume" : "pause");
        else listen(paused ? steeringCues(help) : undefined);
        return;
      }
      if (paused) return;
      let id = keys[e.code];
      if (
        (e.code === "Space" || e.code === "Enter") &&
        target instanceof HTMLButtonElement
      ) {
        if (!el.contains(target) || !hold(target.dataset.x ?? "")) return;
        id = target.dataset.x as Action;
      }
      if (!id) return;
      e.preventDefault();
      if (e.repeat) return;
      if (hold(id)) heldKeys.set(e.code, id);
      emit(id);
    },
    opts,
  );
  window.addEventListener(
    "keyup",
    (e) => {
      const id = heldKeys.get(e.code);
      heldKeys.delete(e.code);
      if (id && ![...heldKeys.values()].includes(id)) emit(id, false);
    },
    opts,
  );

  function clear() {
    heldKeys.clear();
    emit("clear");
  }
  window.addEventListener("blur", clear, opts);
  window.addEventListener("orientationchange", clear, opts);
  screen.orientation?.addEventListener("change", clear, opts);
  window.addEventListener("resize", clear, opts);
  document.addEventListener(
    "visibilitychange",
    () => {
      if (document.hidden) emit("pause");
    },
    opts,
  );

  function paint(ride: Ride) {
    const { rail: r, holds } = ride.detail;
    const route = routes[r.id];
    help = ride.help;
    if (paused !== ride.detail.paused) {
      paused = ride.detail.paused;
      heldKeys.clear();
      menu.hidden = !paused;
      for (const child of el.children)
        if (child !== menu) (child as HTMLElement).inert = paused;
      if (paused) action("resume").focus();
      else action("resume").blur();
    }
    if (find(".er-route b").textContent !== route.name) {
      find(".er-route b").textContent = route.name;
      progress.max = route.sections.length * pathLength;
      progress.setAttribute("aria-label", route.name);
    }
    progress.value = r.section * pathLength + r.pos;
    if (count.textContent !== String(r.gems))
      count.textContent = String(r.gems);
    key.hidden = !(r.id === 4 && (r.vault || r.bonus));
    action("glove").hidden = !hasGate(r);
    action("glove").disabled = !!r.retryTicks || r.gate || r.pos >= 1220;
    el.classList.toggle(
      "er-danger",
      hasGate(r) && !r.gate && r.dir === -goodSide(r),
    );
    const pressed = {
      help,
      slow: ride.slow,
      brake: holds.brake !== undefined,
      boost: holds.boost !== undefined,
      glove: r.gate,
      left: (r.turn || r.dir) < 0,
      right: (r.turn || r.dir) > 0,
    };
    for (const [id, on] of Object.entries(pressed)) {
      const b = action(id);
      if (b.getAttribute("aria-pressed") !== String(on))
        b.setAttribute("aria-pressed", String(on));
    }
    const side = secretSide(r);
    const choice = r.dir || (help ? goodSide(r) : 0);
    for (const [index, dir] of [-1, 1].entries()) {
      const sign = signsBySide[index];
      const mark =
        dir === side && dir === goodSide(r)
          ? "lantern-crystal"
          : dir === side
            ? "lantern"
            : dir === goodSide(r)
              ? "crystal"
              : !hasGate(r)
                ? "empty"
                : r.gate
                  ? "open"
                  : ride.collision
                    ? "retry"
                    : "gate";
      if (sign.dataset.mark !== mark) {
        sign.dataset.mark = mark;
        sign.querySelector("i")!.innerHTML = marks[mark];
      }
      sign.classList.toggle("er-lantern", dir === side);
      sign.classList.toggle("er-chosen", dir === choice);
    }
  }

  return {
    paint,
    destroy() {
      abort.abort();
      el.replaceChildren();
      el.classList.remove("east-ride", "er-danger");
    },
  };
}

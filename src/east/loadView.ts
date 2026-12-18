import {
  loadEquality,
  loadItem,
  readyToCheck,
  type LoadItem,
  type LoadJob,
} from "./loads.ts";
import type { LoadResult } from "./contract";

export type LoadViewOptions = {
  art?: (name: string) => string;
  caption?: (cueId: string) => string;
  reducedMotion?: boolean;
};

const defaultArt = (name: string) => `./${name}.webp`;

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

const repeat = (n: number, fn: (i: number) => string) =>
  Array.from({ length: Math.max(0, n) }, (_, i) => fn(i)).join("");

const speakerSvg = `<svg width="24" height="24" viewBox="0 0 24 24" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" fill="none" stroke-width="2.2" aria-hidden="true"><path d="M3 9h4l5-4v14l-5-4H3Z M16 9q3 3 0 6 M19 5q7 7 0 14"/></svg>`;

function pieceKind(p: LoadItem): "crystal" | "stone" | "block" {
  if (p.form === "rods") return "block";
  return p.q.what === "stones" ? "stone" : "crystal";
}

function looseLabel(p: LoadItem): string {
  return p.q.what === "stones" ? "Loose stones" : "Loose crystals";
}

function pieceHtml(kind: "crystal" | "stone" | "block", art: (name: string) => string, extraCls = ""): string {
  if (kind === "block") {
    return `<span class="load-cube ${extraCls}" aria-hidden="true"></span>`;
  }
  const src = escapeHtml(art(kind === "stone" ? "token16" : "crystal"));
  return `<img class="load-gem-img ${kind} ${extraCls}" src="${src}" alt="" draggable="false">`;
}

function cartImg(art: (name: string) => string): string {
  return `<img class="load-cart-img" src="${escapeHtml(art("cart"))}" alt="" draggable="false">`;
}

function rodHtml(): string {
  return `<span class="load-rod" aria-hidden="true">${repeat(10, () => "<i></i>")}</span>`;
}

function tenFrame(kind: "crystal" | "stone" | "block", art: (name: string) => string): string {
  return `<div class="load-tenframe" aria-hidden="true">${repeat(
    10,
    () => `<span class="load-slot">${pieceHtml(kind, art)}</span>`,
  )}</div>`;
}

function referenceGuide(kind: "crystal" | "stone" | "block", art: (name: string) => string): string {
  return `<div class="load-guide">
    <div class="load-guide-cart">${cartImg(art)}<span class="load-ten-pill">10</span></div>
    <span class="load-eq-mark" aria-hidden="true">=</span>
    ${tenFrame(kind, art)}
  </div>`;
}

function fieldLabels(p: LoadItem): string[] {
  if (p.form === "read" || p.form === "rods") return ["Total"];
  if (p.form === "tens") return ["Full carts"];
  if (p.form === "digits") return ["Tens", "Ones"];
  return ["Full carts", looseLabel(p)];
}

function targetBadge(job: LoadJob, p: LoadItem, art: (name: string) => string): string {
  const kind = pieceKind(p);
  const done = job.outcome === "accepted";
  if (p.form === "read" || p.form === "rods") {
    return `<div class="load-target" data-hidden="${done ? "false" : "true"}">
      ${pieceHtml(kind, art)}
      <strong>${done ? p.total : "?"}</strong>
    </div>`;
  }
  if (p.form === "digits" && job.draft.picture === "plain") {
    return `<div class="load-target load-target-numeral"><strong>${p.total}</strong></div>`;
  }
  return `<div class="load-target">
    ${pieceHtml(kind, art)}
    <strong>${p.total}</strong>
  </div>`;
}

function renderWorkedExample(job: LoadJob, art: (name: string) => string): string {
  const step = job.draft.exampleStep;
  const body =
    step === 1
      ? `<div class="load-example-stage">
          ${tenFrame("crystal", art)}
          <div class="load-cart-card load-cart-empty">${cartImg(art)}</div>
        </div>`
      : step === 2
        ? `<div class="load-example-stage">
            <div class="load-cart-card load-cart-packed">
              ${cartImg(art)}
              <span class="load-ten-pill">10</span>
              ${tenFrame("crystal", art)}
            </div>
          </div>`
        : `<div class="load-example-stage">
            <div class="load-cart-card load-cart-packed">
              ${cartImg(art)}
              <span class="load-ten-pill">10</span>
            </div>
            <div class="load-equality">10 = 10 + 0</div>
          </div>`;
  return `<div class="load-stage load-example" data-example-step="${step}">
    ${body}
    <div class="load-example-actions">
      <button type="button" class="load-btn" data-x="back">Back</button>
      ${step < 3 ? `<button type="button" class="load-btn load-primary" data-x="next">Go</button>` : ""}
    </div>
  </div>`;
}

function renderPackOrTensStage(job: LoadJob, p: LoadItem, art: (name: string) => string): string {
  const { picture, fields } = job.draft;
  const kind = pieceKind(p);
  const done = job.outcome === "accepted";
  const editing = job.outcome === "editing";
  const isTensOnly = p.form === "tens";

  if (picture === "plain" && !done) {
    return `<div class="load-stage load-stage-plain">
      <div class="load-numeral-card">
        ${pieceHtml(kind, art, "load-numeral-icon")}
        <strong>${p.total}</strong>
      </div>
    </div>`;
  }

  const shownCarts = done ? (job.submission?.values[0] ?? p.tens) : (fields[0] ?? 0);
  const shownLoose = isTensOnly
    ? 0
    : done
      ? (job.submission?.values[1] ?? p.ones)
      : (fields[1] ?? 0);
  const showBadges = picture === "full" || done;
  const visibleCarts = Math.min(12, shownCarts);
  const extraCarts = Math.max(0, shownCarts - visibleCarts);
  const visibleLoose = Math.min(20, shownLoose);
  const extraLoose = Math.max(0, shownLoose - visibleLoose);
  const looseName = looseLabel(p);

  const cartsTrack = `<div class="load-zone load-carts-zone ${showBadges ? "is-framed" : "is-reduced"}">
    <div class="load-zone-head">
      <span class="load-zone-label">Full carts</span>
      ${
        editing
          ? `<span class="load-steppers">
              <button type="button" class="load-step-btn" data-x="sub:0" aria-label="Full carts −" ${shownCarts <= 0 ? "disabled" : ""}>−</button>
              <button type="button" class="load-step-btn" data-x="add:0" aria-label="Full carts +">+</button>
            </span>`
          : ""
      }
    </div>
    <div class="load-rail-items">
      ${repeat(
        visibleCarts,
        () =>
          `<div class="load-cart-chip">${cartImg(art)}${showBadges ? `<span class="load-ten-pill">10</span>` : ""}</div>`,
      )}
      ${extraCarts ? `<span class="load-overflow">+${extraCarts}</span>` : ""}
    </div>
  </div>`;

  const looseZone = isTensOnly
    ? ""
    : `<div class="load-zone load-loose-zone ${showBadges ? "is-framed" : "is-reduced"}">
        <div class="load-zone-head">
          <span class="load-zone-label">${looseName}</span>
          ${
            editing
              ? `<span class="load-steppers">
                  <button type="button" class="load-step-btn" data-x="sub:1" aria-label="${looseName} −" ${shownLoose <= 0 ? "disabled" : ""}>−</button>
                  <button type="button" class="load-step-btn" data-x="add:1" aria-label="${looseName} +">+</button>
                </span>`
              : ""
          }
        </div>
        <div class="load-loose-items">
          ${repeat(visibleLoose, () => `<span class="load-loose-piece">${pieceHtml(kind, art)}</span>`)}
          ${extraLoose ? `<span class="load-overflow">+${extraLoose}</span>` : ""}
        </div>
      </div>`;

  return `<div class="load-stage load-stage-pack ${showBadges ? "is-full" : "is-reduced"}">
    ${picture === "full" && !done ? referenceGuide(kind, art) : ""}
    <div class="load-cargo-bench">${cartsTrack}${looseZone}</div>
  </div>`;
}

function renderReadOrRodsStage(job: LoadJob, p: LoadItem, art: (name: string) => string): string {
  const { picture, touched, opened } = job.draft;
  const kind = pieceKind(p);
  const isRods = p.form === "rods";
  const editing = job.outcome === "editing";
  const showBadges = picture === "full";
  const tens = p.tens;
  const ones = p.ones;

  const groupsHtml = repeat(tens, (idx) => {
    const marked = touched.includes(idx);
    const isOpen = opened === idx;
    const body = isRods ? rodHtml() : cartImg(art);
    const groupAria = isRods ? "Tens" : "Full carts";
    return `<div class="load-group-wrap ${isOpen ? "is-opened" : ""}">
      <button type="button" class="load-model-btn load-group-btn ${marked ? "is-counted" : ""}" data-x="touch:${idx}" aria-label="${groupAria}" aria-pressed="${marked}" ${editing ? "" : "disabled"}>
        ${body}
        ${showBadges ? `<span class="load-ten-pill">10</span>` : ""}
      </button>
      ${
        editing && !isRods
          ? `<button type="button" class="load-open-mini ${isOpen ? "is-active" : ""}" data-x="open:${idx}" aria-label="Open cart" aria-pressed="${isOpen}">Open cart</button>`
          : ""
      }
    </div>`;
  });

  const singlesAria = isRods ? "Ones" : looseLabel(p);
  const singlesHtml = repeat(ones, (u) => {
    const idx = tens + u;
    const marked = touched.includes(idx);
    return `<button type="button" class="load-model-btn load-unit-btn ${marked ? "is-counted" : ""}" data-x="touch:${idx}" aria-label="${singlesAria}" aria-pressed="${marked}" ${editing ? "" : "disabled"}>
      ${pieceHtml(kind, art)}
    </button>`;
  });

  const openedDrawer =
    opened !== null
      ? `<div class="load-opened-tray" data-opened="${opened}">
          <span class="load-ten-pill">10</span>
          ${tenFrame(kind, art)}
        </div>`
      : "";

  return `<div class="load-stage load-stage-read ${showBadges ? "is-full" : "is-reduced"}" data-kind="${kind}">
    <div class="load-model-row">
      <div class="load-rail-items ${showBadges ? "is-framed" : "is-reduced"}">${groupsHtml}</div>
      ${ones > 0 ? `<div class="load-loose-items ${showBadges ? "is-framed" : "is-reduced"}">${singlesHtml}</div>` : ""}
    </div>
    ${openedDrawer}
  </div>`;
}

// Deterministic organic loose-pile coordinates (no even rows of 10 or 11,
// guaranteed clearance in both wide 1280x800 and upright 768x1024).
function pilePositions(total: number): Array<{ x: number; y: number; rot: number }> {
  let seed = total * 2654435761 + 1013904223;
  const rand = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const wideW = 720;
  const wideH = total > 45 ? 252 : 210;
  const tallW = 580;
  const tallH = total > 45 ? 304 : 254;
  // Seed points inside a soft mound silhouette using golden-angle spiral + jitter.
  const pts = Array.from({ length: total }, (_, i) => {
    const t = (i + 0.5) / total;
    const angle = i * 2.399963229728653;
    const r = Math.sqrt(t);
    const x = 0.5 + Math.cos(angle) * r * 0.44 + (rand() - 0.5) * 0.04;
    // Slightly fuller toward the base like a real loose pile of crystals.
    const y = 0.53 + Math.sin(angle) * r * 0.39 + (rand() - 0.5) * 0.04;
    const rot = Math.round((rand() - 0.5) * 24);
    return {
      x: Math.max(0.05, Math.min(0.95, x)),
      y: Math.max(0.11, Math.min(0.89, y)),
      rot,
    };
  });
  // Gentle repulsion so no two crystals overlap in either wide or upright view.
  for (let pass = 0; pass < 36; pass++) {
    for (let i = 0; i < pts.length; i++) {
      for (let j = i + 1; j < pts.length; j++) {
        const a = pts[i];
        const b = pts[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dw = Math.hypot(dx * wideW, dy * wideH);
        const dt = Math.hypot(dx * tallW, dy * tallH);
        const minW = 42;
        const minT = 43;
        if (dw < minW || dt < minT) {
          const pushW = dw < minW ? (minW - dw) / Math.max(dw, 1) : 0;
          const pushT = dt < minT ? (minT - dt) / Math.max(dt, 1) : 0;
          const push = Math.max(pushW, pushT) * 0.52;
          const nx = dw < 0.5 ? (rand() - 0.5) * 0.04 : dx * push;
          const ny = dw < 0.5 ? (rand() - 0.5) * 0.04 : dy * push;
          a.x -= nx;
          a.y -= ny;
          b.x += nx;
          b.y += ny;
        }
      }
    }
    for (const p of pts) {
      // Keep an organic rounded pile footprint rather than flat horizontal edges.
      const edgeLift = Math.pow(Math.abs(p.x - 0.5) * 2, 2) * 0.08;
      p.x = Math.max(0.045, Math.min(0.955, p.x));
      p.y = Math.max(0.1 + edgeLift, Math.min(0.9, p.y));
    }
  }
  return pts;
}

function renderSplitStage(job: LoadJob, p: LoadItem, art: (name: string) => string): string {
  const { picture, touched, bundles } = job.draft;
  const editing = job.outcome === "editing";
  const showGuides = picture === "full";
  const bundled = new Set(bundles.flat());
  const readyPack = touched.length >= 10;
  const spots = pilePositions(p.total);

  const railHtml = `<div class="load-split-rail ${showGuides ? "is-framed" : "is-reduced"}">
    <div class="load-split-controls">
      <button type="button" class="load-btn load-pack-btn ${readyPack ? "load-primary" : ""}" data-x="pack" ${editing && readyPack ? "" : "disabled"}>
        Pack <span class="load-meter">${touched.length}/10</span>
      </button>
      ${
        bundles.length > 0 && editing
          ? `<button type="button" class="load-step-btn" data-x="unpack" aria-label="Back">−</button>`
          : ""
      }
    </div>
    <div class="load-rail-items">
      ${repeat(
        bundles.length,
        () =>
          `<div class="load-cart-chip">${cartImg(art)}${showGuides ? `<span class="load-ten-pill">10</span>` : ""}</div>`,
      )}
    </div>
  </div>`;

  // Loose organic pile with no even rows so rows never suggest groups of 10.
  const looseChips = repeat(p.total, (idx) => {
    if (bundled.has(idx)) return "";
    const selected = touched.includes(idx);
    const spot = spots[idx];
    const style = `left:${(spot.x * 100).toFixed(2)}%;top:${(spot.y * 100).toFixed(2)}%;--rot:${spot.rot}deg`;
    return `<button type="button" class="load-split-gem ${selected ? "is-selected" : ""}" style="${style}" data-x="touch:${idx}" aria-label="Loose crystals" aria-pressed="${selected}" ${editing ? "" : "disabled"}>
      ${pieceHtml("crystal", art)}
    </button>`;
  });

  const tallPile = p.total > 45 ? " is-dense" : "";
  return `<div class="load-stage load-stage-split ${showGuides ? "is-full" : "is-reduced"}">
    <div class="load-split-top">
      ${showGuides && editing ? referenceGuide("crystal", art) : ""}
      ${railHtml}
    </div>
    <div class="load-split-pool${tallPile} ${showGuides ? "is-framed" : "is-reduced"}">${looseChips}</div>
  </div>`;
}

function renderDigitsStage(job: LoadJob, p: LoadItem, art: (name: string) => string): string {
  const { picture } = job.draft;
  const done = job.outcome === "accepted";
  if (!done) {
    // LEAD-NOTES #16: Help on a tens-and-ones board shows the single-cart reference
    // guide (10 crystals = 1 cart) while keeping the numeral on the card, never
    // drawing all tens and ones to count.
    if (picture === "plain") {
      return `<div class="load-stage load-stage-digits load-stage-plain">
        <div class="load-numeral-card load-digits-only"><strong>${p.total}</strong></div>
      </div>`;
    }
    return `<div class="load-stage load-stage-digits is-full">
      ${referenceGuide("crystal", art)}
      <div class="load-numeral-card load-digits-only"><strong>${p.total}</strong></div>
    </div>`;
  }
  const tens = Math.floor(p.total / 10);
  const ones = p.total % 10;
  return `<div class="load-stage load-stage-digits is-full">
    <div class="load-model-row">
      <div class="load-rail-items is-framed">
        ${repeat(
          tens,
          () => `<div class="load-cart-chip">${cartImg(art)}<span class="load-ten-pill">10</span></div>`,
        )}
      </div>
      ${
        ones > 0
          ? `<div class="load-loose-items is-framed">
              ${repeat(ones, () => `<span class="load-loose-piece">${pieceHtml("crystal", art)}</span>`)}
            </div>`
          : ""
      }
    </div>
  </div>`;
}

function renderOpenStage(job: LoadJob, p: LoadItem, art: (name: string) => string): string {
  const { picture, opened, movedOpen, touched } = job.draft;
  const editing = job.outcome === "editing";
  const showBadges = picture === "full";
  const startT = Math.floor(p.total / 10);
  const startU = p.total % 10;
  const showTenInside = opened !== null && (showBadges || job.help.length > 0 || movedOpen);

  const cartsHtml = repeat(startT, (idx) => {
    const isOpen = opened === idx;
    const emptied = isOpen && movedOpen;
    return `<button type="button" class="load-model-btn load-open-cart ${isOpen ? "is-opened" : ""} ${emptied ? "is-emptied" : ""}" data-x="open:${idx}" aria-label="Open cart" aria-pressed="${isOpen}" ${editing ? "" : "disabled"}>
      ${cartImg(art)}
      ${showBadges && !emptied ? `<span class="load-ten-pill">10</span>` : ""}
    </button>`;
  });

  const looseOriginal = repeat(startU, (u) => {
    const idx = startT + u;
    const marked = touched.includes(idx);
    return `<button type="button" class="load-model-btn load-unit-btn ${marked ? "is-counted" : ""}" data-x="touch:${idx}" aria-label="Loose crystals" aria-pressed="${marked}" ${editing ? "" : "disabled"}>
      ${pieceHtml("crystal", art)}
    </button>`;
  });

  const loosePoured = movedOpen
    ? `<div class="load-poured-group" aria-hidden="true">${repeat(
        10,
        () => `<span class="load-loose-piece is-poured">${pieceHtml("crystal", art)}</span>`,
      )}</div>`
    : "";

  const showTrayContent = (showTenInside && !movedOpen) || editing;
  const drawer =
    opened !== null && showTrayContent
      ? `<div class="load-opened-tray" data-opened="${opened}" data-moved="${movedOpen}">
          ${showTenInside && !movedOpen ? tenFrame("crystal", art) : ""}
          ${
            editing
              ? `<button type="button" class="load-btn load-pour-btn ${movedOpen ? "is-active" : ""}" data-x="pour">
                  ${movedOpen ? "Back" : "Loose crystals"}
                </button>`
              : ""
          }
        </div>`
      : "";

  return `<div class="load-stage load-stage-open ${showBadges ? "is-full" : "is-reduced"}">
    <div class="load-model-row">
      <div class="load-zone load-open-zone ${showBadges ? "is-framed" : "is-reduced"}">
        <span class="load-zone-label">Open cart</span>
        <div class="load-rail-items">${cartsHtml}</div>
      </div>
      <div class="load-zone load-loose-zone ${showBadges ? "is-framed" : "is-reduced"}">
        <span class="load-zone-label">Loose crystals</span>
        <div class="load-loose-items">${looseOriginal}${loosePoured}</div>
      </div>
    </div>
    ${drawer}
  </div>`;
}

function renderStage(job: LoadJob, p: LoadItem, art: (name: string) => string): string {
  if (job.draft.exampleStep) return renderWorkedExample(job, art);
  switch (p.form) {
    case "pack":
    case "tens":
      return renderPackOrTensStage(job, p, art);
    case "read":
    case "rods":
      return renderReadOrRodsStage(job, p, art);
    case "split":
      return renderSplitStage(job, p, art);
    case "digits":
      return renderDigitsStage(job, p, art);
    case "open":
      return renderOpenStage(job, p, art);
  }
}

function renderFields(job: LoadJob, p: LoadItem): string {
  const labels = fieldLabels(p);
  const { fields, selected } = job.draft;
  const editing = job.outcome === "editing" && !job.draft.exampleStep;
  const lastMiss = job.outcome === "editing" && !job.draft.dirty && job.submission?.error != null;

  return `<div class="load-fields" data-count="${labels.length}">
    ${labels
      .map((label, idx) => {
        const val = fields[idx];
        const empty = val === null;
        const active = editing && selected === idx;
        return `<button type="button" class="load-field ${active ? "is-selected" : ""} ${lastMiss ? "is-missed" : ""}" data-x="field:${idx}" data-empty="${empty}" ${empty ? "" : `data-value="${val}"`} aria-pressed="${active}" ${editing ? "" : "disabled"}>
          <span class="load-field-label">${label}</span>
          <output class="load-field-val">${empty ? "" : val}</output>
        </button>`;
      })
      .join("")}
  </div>`;
}

function renderKeypad(job: LoadJob): string {
  if (job.outcome !== "editing" || job.draft.exampleStep) return "";
  const digits = [1, 2, 3, 4, 5, 6, 7, 8, 9, 0];
  return `<div class="load-keypad" role="group" aria-label="Load">
    ${digits
      .map((n) => `<button type="button" class="load-key" data-x="digit:${n}">${n}</button>`)
      .join("")}
  </div>`;
}

function renderActions(job: LoadJob, p: LoadItem): string {
  if (job.draft.exampleStep) return "";
  const eq = loadEquality(job);
  if (eq) {
    return `<div class="load-accepted-bar"><strong class="load-equality">${eq}</strong></div>`;
  }
  if (job.outcome === "missed") {
    return "";
  }
  const canCheck = readyToCheck(job);
  const canErase = job.draft.fields[job.draft.selected] !== null;
  const showExample = job.source !== "combat" && p.q.what !== "stones";
  const showTogether = job.help.length > 0 || job.draft.attempts.length > 0;

  return `<div class="load-actions">
    <div class="load-actions-left">
      <button type="button" class="load-btn load-clear-btn" data-x="erase" aria-label="Clear" ${canErase ? "" : "disabled"}>⌫ Clear</button>
      <button type="button" class="load-btn" data-x="reset">Start over</button>
      <button type="button" class="load-btn load-help-btn" data-x="help">Help</button>
      ${showTogether ? `<button type="button" class="load-btn load-help-btn" data-x="together">Try together</button>` : ""}
      ${showExample ? `<button type="button" class="load-btn" data-x="show">Show me</button>` : ""}
    </div>
    <button type="button" class="load-btn load-primary load-check-btn" data-x="check" ${canCheck ? "" : "disabled"}>Check</button>
  </div>`;
}

export function loadKeyAction(job: LoadResult, key: string): string | null {
  const current = job as LoadJob;
  if (!current.parked || current.outcome !== "editing") return null;
  if (key === "r" || key === "R") return "listen";
  if (current.draft.exampleStep) {
    if (key === "Escape") return "back";
    if (key === "Enter" || key === "ArrowRight") {
      return current.draft.exampleStep < 3 ? "next" : "back";
    }
    return null;
  }
  if (/^[0-9]$/.test(key)) return "digit:" + key;
  if (key === "Backspace" || key === "Delete") return "erase";
  if (key === "Tab" && current.draft.fields.length > 1) {
    return "field:" + ((current.draft.selected + 1) % current.draft.fields.length);
  }
  if (key === "Enter" && readyToCheck(current)) return "check";
  return null;
}

export function loadView(input: LoadResult, options: LoadViewOptions = {}): string {
  const job = input as LoadJob;
  const p = loadItem(job.item);
  const art = options.art ?? defaultArt;
  const captionFn = options.caption;
  const cues = job.draft.cue;
  const captionText = captionFn
    ? cues
        .map((id) => captionFn(id))
        .filter(Boolean)
        .join(" ")
    : "";
  const motionCls = options.reducedMotion ? " is-reduced-motion" : "";
  const combatRisk =
    job.source === "combat" && job.outcome === "editing"
      ? `<div class="load-risk" data-cost="${job.warnedCost}">
          <span class="load-heart" aria-hidden="true">♥</span>
          <strong>${job.warnedCost > 0 ? `−${job.warnedCost}` : "0"}</strong>
        </div>`
      : "";

  return `<section class="east-load${motionCls}" role="region" aria-label="Load"
    data-item="${p.item}" data-ref="${p.q.ref}" data-form="${p.form}"
    data-source="${job.source}" data-picture="${job.draft.picture}"
    data-outcome="${job.outcome}" data-stop="${job.stop}" data-attempt="${job.attempt}">
    <article class="load-card">
      <header class="load-header">
        ${targetBadge(job, p, art)}
        <p class="load-caption" data-cue="${escapeHtml(cues.join(" "))}" aria-live="polite">${escapeHtml(captionText)}</p>
        ${combatRisk}
        <button type="button" class="load-circle" data-x="listen" aria-label="Listen">${speakerSvg}</button>
      </header>
      ${renderStage(job, p, art)}
      ${job.draft.exampleStep ? "" : renderFields(job, p)}
      ${renderKeypad(job)}
      ${renderActions(job, p)}
    </article>
  </section>`;
}

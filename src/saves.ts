import { validEast } from "./east/restore";
import { places, stops } from "./expedition";
import { routes } from "./rail";
import { mates } from "./mining";
import { lessons } from "./academy";
import { keys as skills, groups } from "./fieldBook";
import { crew } from "./valley";
function validCampaign(c: any) {
  if (
    !c ||
    !Number.isInteger(c.index) ||
    c.index < 0 ||
    c.index >= 18 ||
    ![c.x, c.y, c.order, c.focus].every(Number.isFinite) ||
    !c.sites ||
    !c.bonds ||
    !Array.isArray(c.trail) ||
    !c.trail.every((k: string) => Object.hasOwn(skills, k)) ||
    !c.drafts ||
    !c.book ||
    ![c.team, c.evolved, c.gear, c.badges].every(Array.isArray) ||
    !Object.hasOwn(crew, c.pet) ||
    !c.team.every((id: string) => Object.hasOwn(crew, id)) ||
    (c.route && !Object.hasOwn(groups, c.route)) ||
    (["detail", "orderDone", "worked"].includes(c.view) &&
      !Object.hasOwn(skills, c.highlight))
  )
    return false;
  for (const [code, sc] of Object.entries<any>(c.book)) {
    if (
      !Object.hasOwn(skills, code) ||
      !Array.isArray(sc?.rows) ||
      ![sc.total, sc.alone, sc.seen, sc.next].every(Number.isFinite) ||
      !sc.rows.every(
        (r: any) =>
          Number.isInteger(r.seed) &&
          typeof r.form === "string" &&
          Array.isArray(r.attempts),
      )
    )
      return false;
  }
  for (const m of Object.values<any>(c.sites)) {
    if (
      !Array.isArray(m.items) ||
      !["intro", "search", "flip", "game", "duel", "open"].includes(m.phase) ||
      (m.phase === "search" && m.items.length >= 3)
    )
      return false;
  }
  for (const s of [
    ...Object.values<any>(c.drafts),
    ...(c.pending ? [c.pending] : []),
  ]) {
    if (
      !s ||
      !Object.hasOwn(skills, s.code) ||
      !c.book[s.code] ||
      !Number.isInteger(s.seed) ||
      !Number.isInteger(s.index) ||
      s.index < 0 ||
      !Array.isArray(s.attempts) ||
      !Array.isArray(s.tiles) ||
      !Array.isArray(s.tips)
    )
      return false;
  }
  return true;
}
function soundCheckpoint(s: any) {
  if (s === undefined) return true;
  if (
    !s ||
    s.version !== 1 ||
    (s.east !== undefined && !validEast(s.east)) ||
    !Object.hasOwn(places, s.map) ||
    !Object.hasOwn(mates, s.pet) ||
    ![
      "",
      "world",
      "school",
      "battle",
      "dialog",
      "ride",
      "lost",
      "range",
    ].includes(s.view) ||
    ![s.x, s.y, s.coins, s.xp, s.gems].every(Number.isFinite) ||
    !Number.isInteger(s.step) ||
    s.step < 0 ||
    s.step > stops.length
  )
    return false;
  if (
    ![
      s.book,
      s.earned,
      s.side,
      s.accepted,
      s.cursor,
      s.review,
      s.reviewAt,
      s.badges,
    ].every(Array.isArray) ||
    s.cursor.length !== lessons.length ||
    !s.cursor.every((v: number) => Number.isInteger(v) && v >= 0)
  )
    return false;
  if (
    s.view === "ride" &&
    (!s.ride ||
      !routes[s.ride.id] ||
      s.ride.section < 0 ||
      s.ride.section >= routes[s.ride.id].sections.length ||
      !Number.isFinite(s.ride.pos))
  )
    return false;
  if ((s.view === "range" || s.campaign) && !validCampaign(s.campaign))
    return false;
  if (s.view === "dialog" && typeof s.dialog?.words !== "string") return false;
  if (
    s.view === "school" &&
    (!s.work || !lessons[s.work.q?.lesson] || !Array.isArray(s.work.counts))
  )
    return false;
  if (
    (s.view === "battle" || s.view === "lost" || s.work?.source === "combat") &&
    (!s.clash || !Object.hasOwn(mates, s.clash.mate))
  )
    return false;
  return true;
}
// Save only plain objects. Each profile has its own slot, and writes are serialized.
const memory = new Map<string, string>();
let db: Promise<IDBDatabase> | undefined;
let queue = Promise.resolve();
export let volatile = false;
function store() {
  return (db ??= new Promise((ok, fail) => {
    const op = indexedDB.open("ranger-beyond-3", 1);
    op.onupgradeneeded = () => op.result.createObjectStore("slots");
    op.onsuccess = () => ok(op.result);
    op.onerror = op.onblocked = fail;
  }));
}
function parseSlot(id: string, value?: string) {
    try {
      const v = JSON.parse(value || "null"),
        d = v?.data,
        r = v?.run,
        t = r?.task;
      if (
        ![2, 3].includes(v?.schema) ||
        v.id !== id ||
        !d?.fight ||
        !Number.isFinite(d.avatar?.x) ||
        !Number.isFinite(d.avatar?.z) ||
        !Number.isFinite(d.pet?.x) ||
        !Number.isFinite(d.pet?.z)
      )
        return;
      if (
        !r?.session ||
        !soundCheckpoint(r.expedition) ||
        ![0, 1, 2].includes(r.skin) ||
        !["bat", "fox", "turtle"].includes(r.starter) ||
        !["Crumb", "Biscuit", "Pip", "Scout"].includes(r.name)
      )
        return;
      if (![v.seen, r.rows, r.warm, r.history, r.heard].every(Array.isArray))
        return;
      if (
        d.mode === "math" &&
        (!t ||
          !Array.isArray(t.pair) ||
          ![t.moved, t.moves, t.touched, t.responses, t.hints].every(
            Array.isArray,
          ))
      )
        return;
      if (
        !["village", "mill", "bridge", "lodge"].includes(d.area) ||
        !["bat", "fox", "turtle", "pup"].includes(d.fight.friend)
      )
        return;
      return v;
    } catch {}
  }

function newer(a: any, b: any) {
  if (!a || !b) return a ?? b;
  if (a.run.session === b.run.session) {
    const left = a.run.expedition?.east?.lastActionId ?? -1;
    const right = b.run.expedition?.east?.lastActionId ?? -1;
    if (left !== right) return right > left ? b : a;
  }
  return b.time > a.time ? b : a;
}

// A newer format is read-only even if another store still has an older copy.
const protectedSlots = new Set<string>();
function guarded(id: string, raw: string | null | undefined) {
  try {
    const v = JSON.parse(raw || "null");
    if (v?.id === id && (v.schema > 3 || v.run?.expedition?.version > 1 ||
        v.run?.expedition?.east?.version > 1)) protectedSlots.add(id);
  } catch {}
  return protectedSlots.has(id);
}
function stale(id: string, raw: string | null | undefined, next: any) {
  if (guarded(id, raw)) return true;
  const prev = parseSlot(id, raw ?? undefined);
  if (!prev?.run.expedition?.east || !next?.run) return false;
  return newer(next, prev) === prev;
}
export function save(id: string, snapshot: unknown) {
  const json = JSON.stringify(snapshot);
  const next = JSON.parse(json);
  let old: string | null = null;
  try { old = localStorage.getItem("beyond:" + id); } catch {}
  if (stale(id, old, next) || stale(id, memory.get(id), next)) return false;
  if (next?.run?.expedition?.east && !parseSlot(id, json)) return false;
  memory.set(id, json);
  if (old && next?.run?.expedition?.east && parseSlot(id, old)) {
    try { localStorage.setItem("beyond:good:" + id, old); } catch {}
  }
  let persisted = false;
  try {
    localStorage.setItem("beyond:" + id, json);
    persisted = true;
  } catch {}
  queue = queue
    .then(async () => {
      const d = await store();
      await new Promise<void>((ok, fail) => {
        const tx = d.transaction("slots", "readwrite");
        tx.oncomplete = () => ok();
        tx.onerror = tx.onabort = fail;
        const slots = tx.objectStore("slots");
        const read = slots.get(id);
        read.onsuccess = () => {
          if (!stale(id, read.result, next)) slots.put(json, id);
        };
      });
    })
    .catch(() => {
      volatile = !persisted;
    });
  return true;
}
export async function load(id: string) {
  let candidate = memory.get(id);
  try {
    candidate ??= localStorage.getItem("beyond:" + id) ?? undefined;
  } catch {}
  const parse = (value?: string) => guarded(id, value) ? undefined : parseSlot(id, value);
  const candidates = [candidate];
  try {
    candidates.push(localStorage.getItem("beyond:" + id) ?? undefined,
      localStorage.getItem("beyond:good:" + id) ?? undefined);
  } catch {}
  const backup = candidates.map(parse).reduce(newer, undefined);

  async function migrate() {
    let previous;
    try {
      previous = parse(localStorage.getItem("rangers:" + id) || undefined);
    } catch {}
    try {
      if (
        !indexedDB.databases ||
        !(await indexedDB.databases()).some(
          (x) => x.name === "ranger-millbrook-2",
        )
      )
        return previous;
      const old = await new Promise<any>((ok, fail) => {
        const q = indexedDB.open("ranger-millbrook-2");
        q.onerror = fail;
        q.onsuccess = () => {
          const d = q.result;
          if (!d.objectStoreNames.contains("slots")) {
            d.close();
            ok(undefined);
            return;
          }
          const v = d.transaction("slots").objectStore("slots").get(id);
          v.onerror = fail;
          v.onsuccess = () => {
            ok(parse(v.result));
            d.close();
          };
        };
      });
      if (old && (!previous || old.time > previous.time)) return old;
    } catch {}
    return previous;
  }
  try {
    const d = await store();
    const primary = parse(
      await new Promise<string>((ok, fail) => {
        const r = d.transaction("slots").objectStore("slots").get(id);
        r.onsuccess = () => ok(r.result);
        r.onerror = fail;
      }),
    );
    if (protectedSlots.has(id)) return;
    return newer(backup, primary) || (await migrate());
  } catch {
    if (protectedSlots.has(id)) return;
    volatile = !backup;
    return backup || (await migrate());
  }
}

// node tools/opening-poses.mjs OUT [per-pose-visibility.json]
// Compare raw actor pixels with the camera locked. No scenery, postprocessing,
// browser video encoder or compression noise can make a held drawing move.
import assert from "node:assert/strict";
import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createHash } from "node:crypto";
import { chromium } from "@playwright/test";
import ts from "typescript";
import { quiet } from "./quiet.mjs";

const [, , output, labels] = process.argv;
assert(output);
const visibility = labels ? JSON.parse(readFileSync(labels, "utf8")) : {};
const save = (name, data) => writeFileSync(join(output, name), data);
const json = (name, value) => save(name, JSON.stringify(value, null, 2) + "\n");
const shots = {
  Crumb: [
    0,
    0.31,
    1.3,
    1.7,
    ...Array.from({ length: 8 }, (_, i) => 2.4 + i / 16),
    4.9,
    5.35,
    5.68,
    6.24,
    6.6,
    7.2,
    7.5,
    8,
    8.58,
    9.2,
    9.26,
    9.38,
    9.53,
    9.57,
    9.65,
    9.82,
    9.96,
    10,
    10.07,
    10.28,
    10.5,
    10.9,
    11.25,
    11.6,
    12.2,
    13.5,
    14.6,
    15.6,
    16.35,
    16.55,
    16.85,
    17.25,
    17.95,
    18.02,
    18.25,
    19.0,
  ],
  Mom: [2.4, 3.3, 3.8, 6.3, 6.5, 6.9, 7.4, 8.65, 9.3, 10.05, 13.1, 14.5, 15.8],
  Brack: [
    4.25, 4.5, 4.6, 4.7, 4.8, 4.91, 5.05, 5.15, 5.34, 5.54, 5.72, 5.95, 6.1,
    6.14, 6.2, 6.27, 6.4, 6.47, 6.64, 6.88, 7.2, 7.84, 8.34, 8.52, 8.83, 9.2,
    10, 13.1, 13.77, 14.6, 15.6,
  ],
};
const sizes = ["1280x800", "2560x1080", "768x1024"];
const modules = {},
  assets = {},
  hashes = {};
function read(path) {
  const data = readFileSync(path);
  hashes[path] = createHash("sha256").update(data).digest("hex");
  return data;
}
for (const id of ["opening", "openingBrack", "openingDogs"]) {
  let source = read("src/" + id + ".ts").toString();
  // Expose only the ram on the test page, with the same drawing code. This
  // excludes the lever, linkage and impact flash from the comparison.
  if (id === "openingBrack") source += "\nexport {drawRam};";
  // Count the actual four limb calls, and trace the four terminal drawings
  // separately. For each pose also render once without each paw or hoof.
  // That tells a buried far paw from an absent one.
  if (id !== "opening") {
    const ram = id === "openingBrack";
    const piece = ram ? "piece" : "part";
    const isFoot = ram
      ? "args[5] === 507 && args[6] === 465"
      : "args[2] === paw";
    source += `
      const originalLeg = leg, originalPart = ${piece};
      leg = (...args) => {
        const [front,near] = args.slice(${ram ? 3 : 4});
        trace.current = (near ? 'near ' : 'far ') + (front ? 'front' : 'hind');
        trace.legs.push(trace.current);

        originalLeg(...args);
        trace.current = undefined;
      };
      ${piece} = (...args) => {
        if (${isFoot}) {
          const which = trace.current;
          trace.feet.push(which);
          if (which === trace.omit) return;
        }
        originalPart(...args);
      };`;
  }
  modules["./" + id] = ts.transpileModule(source, {
    compilerOptions: {
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.CommonJS,
      esModuleInterop: true,
    },
  }).outputText;
}
for (const id of ["pupRig", "turn", "familyRig", "gallop", "drive", "strike"]) {
  const key = "opening/" + id;
  assets[key] = read("public/" + key + ".webp").toString("base64");
}
mkdirSync(join(output, "poses"), { recursive: true });
const browser = await chromium.launch({
  headless: true,
  args: ["--mute-audio", "--disable-background-networking"],
});
try {
  const page = await browser.newPage({ offline: true });
  await quiet(page);
  await page.addInitScript(() => {
    speechSynthesis.speak = () => {};
  });
  await page.goto("about:blank");
  const report = await page.evaluate(
    async ({ assets, modules, sizes }) => {
      const trace = { legs: [], feet: [] };
      const four = ["far front", "far hind", "near front", "near hind"];
      const exports = { "./lines.json": { story: "" } };
      for (const [id, js] of Object.entries(modules)) {
        new Function("exports", "require", "trace", js)(
          (exports[id] = {}),
          (key) => {
            if (!(key in exports)) throw Error("Unresolved " + key);
            return exports[key];
          },
          trace,
        );
      }
      const { openingFrame, stageView, end, fadeStart } = exports["./opening"];
      const { drawPup, drawMom } = exports["./openingDogs"];
      const { drawRam } = exports["./openingBrack"];
      const images = {};
      for (const [key, data] of Object.entries(assets)) {
        const im = (images[key] = new Image());
        im.src = "data:image/webp;base64," + data;
        await im.decode();
      }
      const used = new Set();
      const art = (key) => {
        if (!images[key]) throw Error("Missing art " + key);
        used.add(key.split("/").at(-1) + ".webp");
        return images[key];
      };
      const actors = {
        Crumb: (c, f) => drawPup(c, art, f),
        Mom: (c, f) => drawMom(c, art, f.t),
        Brack: (c, f) => drawRam(c, art, f.t, f.lever),
      };
      const world = {
        Crumb: [520, 100, 850, 680],
        Mom: [1230, 305, 350, 310],
        Brack: [-400, 115, 1435, 435],
      };
      const scratch = document.createElement("canvas");
      const c = scratch.getContext("2d", { willReadFrequently: true });
      function measure(actor, t, omit) {
        const f = openingFrame(t),
          [x, y, w, h] = world[actor];
        if (scratch.width !== w || scratch.height !== h) {
          scratch.width = w;
          scratch.height = h;
        }
        c.resetTransform();
        c.clearRect(0, 0, w, h);
        c.save();
        c.translate(-x, -y);
        used.clear();
        trace.legs.length = trace.feet.length = 0;
        trace.omit = omit;
        actors[actor](c, f);
        c.restore();
        for (const limb of [trace.legs, trace.feet])
          if (limb.sort().join() !== four.join())
            throw Error("Count " + JSON.stringify({ actor, t, trace }));
        const rgba = c.getImageData(0, 0, w, h).data;
        let left = w,
          top = h,
          right = -1,
          bottom = -1;
        for (let i = 3; i < rgba.length; i += 4) {
          if (rgba[i] < 144) continue;
          const row = Math.floor((i >> 2) / w),
            col = (i >> 2) % w;
          left = Math.min(left, col);
          right = Math.max(right, col);
          top = Math.min(top, row);
          bottom = Math.max(bottom, row);
        }
        if (
          left <= 0 ||
          top <= 0 ||
          right >= w - 1 ||
          bottom >= h - 1 ||
          right < 0
        )
          throw Error(
            "Check actor bounds " +
              JSON.stringify({ actor, t, left, right, top, bottom }),
          );
        return {
          f,
          box: [x + left, y + top, right - left + 1, bottom - top + 1],
          pixels: new Uint32Array(rgba.buffer),
        };
      }
      const positions = Object.fromEntries(
        sizes.map((s) => [
          s,
          Array.from({ length: Math.round(end * 30) }, () => ({})),
        ]),
      );
      const motion = {};
      for (const actor in actors) {
        let previous,
          run = 0,
          longest = 0,
          peakStart = 0;
        const duplicates = [],
          changes = [];
        for (let i = 0; i < end * 30; i++) {
          const t = i / 30,
            { shot } = openingFrame(t);
          if (
            actor !== "Crumb" &&
            ([0, 5, 7].includes(shot) || (actor === "Brack" && t < 3.45))
          ) {
            previous = undefined;
            continue;
          }
          const { f, box, pixels } = measure(actor, t);
          let changed = 0;
          if (previous)
            for (let k = 0; k < pixels.length; k++)
              if (previous[k] !== pixels[k]) changed++;
          if (previous && changed === 0) {
            run++;
            duplicates.push(i);
          } else run = 1;
          if (run > longest) {
            longest = run;
            peakStart = i - run + 1;
          }
          if (previous) changes.push([i, changed]);
          previous = pixels;
          for (const size of sizes) {
            const [w, h] = size.split("x").map(Number);
            const view = stageView(f, w / h);
            const scale = w / view.width;
            const [x, y, width, height] = box;
            const rect = [
              (x - view.x) * scale,
              (y - view.y) * scale,
              width * scale,
              height * scale,
            ];
            if (
              rect[0] >= w ||
              rect[1] >= h ||
              rect[0] + rect[2] <= 0 ||
              rect[1] + rect[3] <= 0
            )
              continue;
            positions[size][i][actor] = rect.map(
              (n) => Math.round(n * 100) / 100,
            );
          }
        }
        changes.sort((a, b) => a[1] - b[1]);
        motion[actor] = {
          longest,
          peakStart,
          duplicates,
          comparisons: changes.length,
          smallest: changes.slice(0, 6),
          largest: changes.slice(-6),
        };
      }
      function contribution(base, other) {
        // Ignore alpha fringes and texture roundoff behind nearly opaque fur.
        const a = new Uint8Array(base.buffer);
        const b = new Uint8Array(other.buffer);
        let area = 0;
        for (let k = 0; k < base.length; k++) {
          if (base[k] === other[k]) continue;
          const i = 4 * k,
            aa = a[i + 3],
            ba = b[i + 3];
          if (
            Math.abs(aa - ba) > 8 ||
            Math.abs(a[i] * aa - b[i] * ba) > 8 * 255 ||
            Math.abs(a[i + 1] * aa - b[i + 1] * ba) > 8 * 255 ||
            Math.abs(a[i + 2] * aa - b[i + 2] * ba) > 8 * 255
          )
            area++;
        }
        return area;
      }
      window.renderPose = (actor, t) => {
        const {
          f,
          pixels,
          box: [x, y, w, h],
        } = measure(actor, t);
        const legs = trace.legs.length,
          front = trace.feet.filter((id) => id.endsWith("front")).length,
          hind = trace.feet.filter((id) => id.endsWith("hind")).length;
        const visiblePixels = {};
        for (const id of four) {
          const trial = measure(actor, t, id).pixels;
          visiblePixels[id] = contribution(pixels, trial);
        }
        trace.omit = undefined;
        const canvas = document.createElement("canvas");
        canvas.width = 1056;
        canvas.height = 740;
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "#eee6d0";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        const scale = Math.min(920 / w, 620 / h);
        ctx.translate(528, 370);
        ctx.scale(scale, scale);
        ctx.translate(-x - w / 2, -y - h / 2);
        actors[actor](ctx, f);
        return {
          url: canvas.toDataURL("image/jpeg", 0.97),
          sources: [...used],
          count: { legs, front, hind },
          visiblePixels,
        };
      };
      // Match the seated puppy painting. The far hind toes are tucked
      // behind the haunch. Both front feet and the near heel must read.
      const plea = [];
      for (let frame = 16 * 30; frame <= Math.ceil(fadeStart * 30); frame++) {
        const t = frame / 30;
        const base = measure("Crumb", t).pixels;
        const visible = four.map((id) =>
          contribution(base, measure("Crumb", t, id).pixels),
        );
        if (visible[1] > 5 || Math.min(visible[0], visible[2], visible[3]) < 25)
          throw Error("Seated paw visibility at " + t + " " + visible);
        plea.push({ frame, visible });
      }
      return { positions, motion, plea: { order: four, samples: plea } };
    },
    { modules, assets, sizes },
  );
  json("actor-motion.json", { hashes, motion: report.motion });
  json("plea-paws.json", report.plea);
  console.log(report.motion);
  for (const [size, boxes] of Object.entries(report.positions))
    json("positions-" + size + ".json", boxes);
  const poses = [];
  const jpeg = (url) => Buffer.from(url.split(",")[1], "base64");
  for (const [actor, times] of Object.entries(shots)) {
    for (const [i, t] of times.entries()) {
      const id = actor + "-" + String(i + 1).padStart(2, "0");
      const file = id + "-" + t.toFixed(4) + "s.jpg";
      const { url, sources, count, visiblePixels } = await page.evaluate(
        ([actor, t]) => window.renderPose(actor, t),
        [actor, t],
      );
      save("poses/" + file, jpeg(url));
      // Mark a partial view below roughly half an exposed paw's painted
      // area at that actor's scale. Keep every raw value for inspection.
      const partial = { Crumb: 80, Mom: 130, Brack: 270 }[actor];
      const overlaps = Object.entries(visiblePixels)
        .filter(([, area]) => area < partial)
        .map(([side, area]) => side + (area ? " overlaps" : " hidden"))
        .join(", ");
      poses.push({
        actor,
        file,
        sources,
        t,
        count,
        visiblePixels,
        visibility: visibility[id] ?? overlaps,
        url,
      });
    }
  }
  json(
    "poses/index.json",
    poses.map(({ url, ...rest }) => rest),
  );
  async function sheet(items, filename) {
    const data = await page.evaluate(async (items) => {
      const canvas = document.createElement("canvas"),
        width = 460,
        height = 398;
      canvas.width = 4 * width;
      canvas.height = Math.ceil(items.length / 4) * height;
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "#103539";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      for (const [index, p] of items.entries()) {
        const x = (index % 4) * width,
          y = Math.floor(index / 4) * height;
        const im = new Image();
        im.src = p.url;
        await im.decode();
        ctx.drawImage(im, x + 6, y + 6, width - 12, 310);
        ctx.fillStyle = "#fff9e7";
        ctx.font = "bold 20px system-ui";
        ctx.fillText(p.file, x + 15, y + 339);
        ctx.font = "16px system-ui";
        ctx.fillText(p.sources.join(" + "), x + 15, y + 361, width - 30);
        const { legs, front, hind } = p.count;
        const count =
          legs +
          " legs · " +
          front +
          " front + " +
          hind +
          " hind " +
          (p.actor === "Brack" ? "hooves" : "paws");
        ctx.fillStyle = "#ffd37c";
        ctx.font = "bold 17px system-ui";
        ctx.fillText(
          count + (p.visibility ? " · " + p.visibility : ""),
          x + 15,
          y + 384,
          width - 30,
        );
      }
      return canvas.toDataURL("image/jpeg", 0.95);
    }, items);
    save(filename, jpeg(data));
  }
  await sheet(poses, "pose-contact.jpg");
  for (let i = 0; i < poses.length; i += 12)
    await sheet(poses.slice(i, i + 12), "poses/page-" + (1 + i / 12) + ".jpg");
  console.log(
    poses.length,
    "full-resolution drawings, contact sheet and numbered pages",
  );
} finally {
  await browser.close();
}

import { quiet } from "./quiet.mjs";
import { chromium } from "@playwright/test";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
for (const mode of ["webgl", "canvas"]) {
  const browser = await chromium.launch({
    args: ["--enable-unsafe-swiftshader", "--mute-audio"],
  });
  const p = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  const t = Date.now();
  await quiet(p);
  await p.goto(
    pathToFileURL(
      resolve(process.env.RANGER_BUILD || "release/Turntail Rangers.html"),
    ).href +
      "?" +
      mode,
  );
  await p.waitForSelector('[data-act="begin"]');
  const load = Date.now() - t;
  for (const id of ["begin", "nextScene", "skin:0", "startTeam"])
    await p.locator('[data-act="' + id + '"]').click();
  await p.waitForSelector(".quest");
  await p.keyboard.down("d");
  await p.waitForTimeout(600);
  await p.keyboard.up("d");
  const data = await p.evaluate(async () => {
    const c = document.querySelector("canvas"),
      gl = c.getContext("webgl2") || c.getContext("webgl");
    const gpu = gl?.getExtension("WEBGL_debug_renderer_info");
    const renderer = gpu
      ? gl.getParameter(gpu.UNMASKED_RENDERER_WEBGL)
      : gl
        ? "WebGL"
        : "2D";
    let frames = [],
      t = performance.now(),
      start = t;
    await new Promise((resolve) => {
      function frame(now) {
        frames.push(now - t);
        t = now;
        if (now - start < 4000) requestAnimationFrame(frame);
        else resolve();
      }
      requestAnimationFrame(frame);
    });
    return {
      renderer,
      fps: Math.round((frames.length * 1000) / (t - start)),
      p95: Math.ceil(
        frames.sort((a, b) => a - b)[Math.floor(frames.length * 0.95)],
      ),
    };
  });
  const inputs = [];
  for (let i = 0; i < 8; i++) {
    const lag = await p.evaluate(
      () =>
        new Promise((r) => {
          const t = performance.now();
          document.querySelector("canvas").dispatchEvent(
            new PointerEvent("pointerdown", {
              clientX: 630 + 160 * Math.random(),
              clientY: 520,
              button: 0,
            }),
          );
          requestAnimationFrame(() => r(Math.round(performance.now() - t)));
        }),
    );
    inputs.push(lag);
  }
  console.log({ mode, load, ...data, inputs });
  await browser.close();
}

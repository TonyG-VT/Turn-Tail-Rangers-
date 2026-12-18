import type { Millbrook } from "./main";
import { cueFor, growFromPack, growthSeconds, packAction } from "./longway";
import { growth } from "./longwayStage";
import { growthBonus, growthName } from "./growth";
import { rescueMarks } from "./rescue";
import { preferences, sound } from "./sound";
import lines from "./longwayLines.json";
import labels from "./longwayScreen.json";

export function starterCard(g: Millbrook) {
  const run = g.j.run;
  const action = packAction(run, g.jacket, g.inFight);
  const count = run.expedition?.east?.marks[run.starter] ?? rescueMarks(run, g.jacket).starter;
  const help =
    action === "job"
      ? labels.lastMark
      : action === "grow" || growthBonus(run.starter, run)
        ? labels.grownMove
        : "";
  return {
    name: growthName(run.starter, run),
    detail: count + "/10 " + labels.marks + (help ? " · " + help : ""),
    action,
    label: action === "job" ? labels.packJob : labels.packGrow,
  };
}

// Keep the current Pack underneath the same transformation used at the creek.
// Save the choice first, even if the player quits mid-animation.
export function playPackGrowth(g: Millbrook, committed = false) {
  const run = g.j.run;
  if (run.starter === "pup" || (!committed && !growFromPack(run, g.jacket, g.inFight)))
    return false;
  const starter = run.starter;
  g.j.save();
  const panel = document.createElement("dialog");
  panel.className = "packGrowth";
  panel.innerHTML =
    '<div class="riverView"><canvas aria-hidden="true"></canvas><div class="riverCaption"><output></output><button class="round voice" aria-label="Read aloud">▶</button></div></div>';
  const canvas = panel.querySelector("canvas")!;
  const c = canvas.getContext("2d")!;
  const button = panel.querySelector("button")!;
  const caption = panel.querySelector("output")!;
  const id = cueFor("grew", starter)!;
  const line = lines[id];
  const art = (key: string) =>
    g.textures.get(key).getSourceImage() as HTMLImageElement;
  let last = performance.now(),
    elapsed = 0;
  const read = () => {
    if (!sound.speaking) elapsed = growthSeconds;
    sound.readAloud(`longway/${id}`, button);
  };
  button.onclick = read;
  panel.oncancel = (e) => e.preventDefault();
  document.body.append(panel);
  panel.showModal();
  sound.hush();
  sound.fx(starter + "Call");
  function paint(now: number) {
    elapsed += Math.min(0.1, (now - last) / 1000);
    last = now;
    const beat = elapsed < growthSeconds ? "grow" : "grew";
    if (beat === "grew" && !caption.textContent) {
      caption.textContent = line.text;
      if (preferences.voice) read();
    }
    const time = beat === "grow" ? elapsed : elapsed - growthSeconds;
    if (beat === "grew" && time >= line.ms / 1000 + 0.25 && !sound.speaking) {
      panel.close();
      panel.remove();
      return;
    }
    canvas.dataset.shot = beat;
    const ratio = Math.min(
      devicePixelRatio,
      2,
      2048 / Math.max(canvas.clientWidth, canvas.clientHeight),
    );
    const w = Math.round(canvas.clientWidth * ratio),
      h = Math.round(canvas.clientHeight * ratio);
    if (canvas.width !== w) canvas.width = w;
    if (canvas.height !== h) canvas.height = h;
    growth(
      c,
      art,
      { run, starter, marks: 10, beat },
      time,
      preferences.motion ? elapsed : 0,
    );
    requestAnimationFrame(paint);
  }
  paint(last);
  return true;
}

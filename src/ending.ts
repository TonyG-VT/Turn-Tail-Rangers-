import { ease, progress } from "./opening";

// Seconds from the final hit, excluding the playable detour. The long way
// returns to the fully lit bakery. These are also the existing save points.
export const cliffUntil = 14.33;
export const bakeryCut = cliffUntil + 0.2;
export const bakeryVisible = bakeryCut + 0.2;
export const fenceAt = bakeryVisible + 4.5;
export const latchAt = fenceAt + 1.6;
export const liftAt = latchAt + 1.4;
export const gateAt = latchAt + 2.14;
// Wait for visible movement before announcing what Crumb did.
const gateCaptionAt = gateAt + 0.3;
export const stationAt = gateCaptionAt + 4.08;
export const trainAt = stationAt + 1.32;
export const arrival = trainAt + 6.88;

// Leave a breath in the audio, but replace Nell's first caption directly
// with the second. A blank card between them flashes during the hold.
const hallAt = 9.9;
export const endingLines = [
  { id: "wonBoss", at: 0.6, until: 2.47 },
  { id: "nellCliff", at: 5.15, until: hallAt },
  { id: "nellHall", at: hallAt, until: cliffUntil },
  // Distinguish the new speaker from the previous card, and let the
  // clear picture settle between a caption disappearing and a fade.
  { id: "nellLongWay", at: bakeryVisible + 0.3, until: fenceAt - 0.3 },
  { id: "gateOpen", at: gateCaptionAt, until: stationAt - 0.52 },
  { id: "trainLeaves", at: trainAt + 0.93, until: arrival - 0.6 },
] as const;

export const endingBeats = [
  { shot: "retreat", at: 0, still: 0.59 },
  { shot: "ramp", at: 1.6, still: 2.91 },
  { shot: "road", at: 3.18, still: 4.84 },
  { shot: "cliff", at: endingLines[1].at, still: 6 },
  { shot: "longWay", at: bakeryCut, still: bakeryVisible + 0.5 },
  { shot: "fence", at: fenceAt, still: fenceAt + 0.85 },
  { shot: "latch", at: latchAt, still: liftAt + 0.36 },
  { shot: "gate", at: gateAt, still: gateAt + 1.45 },
  { shot: "mom", at: stationAt, still: stationAt + 0.7 },
  { shot: "train", at: trainAt, still: trainAt + 1.38 },
] as const;

export function endingFrame(seconds: number, motion = true) {
  const beat = endingBeats.reduce((current, b) =>
    b.at <= seconds ? b : current,
  );
  const t = motion ? seconds : beat.still;
  return {
    t,
    shot: beat.shot,
    line: endingLines.find((b) => seconds >= b.at && seconds < b.until),
    retreat: progress(t, 0, 1.37),
    ramp: ease(t, 1.91, 2.86),
    road: ease(t, 3.74, 4.72),
    lift: ease(t, liftAt, liftAt + 0.35),
    gate: ease(t, gateAt, gateAt + 0.88),
    travel: 735 * progress(t, trainAt, arrival - 0.24) ** 1.8,
    eastbank: seconds >= arrival,
  };
}
export type EndingFrame = ReturnType<typeof endingFrame>;

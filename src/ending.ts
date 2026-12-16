import { ease, progress } from "./opening";

// Seconds from the last hit. The captions share the same clock as the stage.
// Keep a whole sentence visible through its recording, even on a narrow screen.
export const endingLines = [
  { id: "wonBoss", at: 0.6, until: 2.68 },
  { id: "nellCliff", at: 5.15, until: 9.31 },
  { id: "nellHall", at: 9.31, until: 13.12 },
  { id: "nellLongWay", at: 13.62, until: 17.05 },
] as const;
// Only stretch the cliff shot. The long way, gate and train keep their
// original time codes. 4.56 s and 4.08 s of speech fit with a breath.
export const cliffRate = 0.82;
export const bakeryCut = 13.32;
export const bakeryVisible = 13.52;
export const fenceAt = 17.3;
export const latchAt = 18.9;
export const stationAt = 22.25;
export const trainAt = 23.57;
export const arrival = 27.1;
export const endingBeats = [
  { shot: "retreat", at: 0, still: 0.59 },
  { shot: "ramp", at: 1.6, still: 2.91 },
  { shot: "road", at: 3.18, still: 4.84 },
  { shot: "cliff", at: endingLines[1].at, still: 6 },
  { shot: "longWay", at: bakeryCut, still: 14 },
  { shot: "fence", at: fenceAt, still: 18.15 },
  { shot: "latch", at: latchAt, still: 20.65 },
  { shot: "gate", at: 21.04, still: 21.97 },
  { shot: "mom", at: stationAt, still: 22.95 },
  { shot: "train", at: trainAt, still: 24.95 },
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
    lift: ease(t, 20.3, 20.65),
    gate: ease(t, 21.04, 21.92),
    travel: 1020 * progress(t, trainAt, 27.06) ** 2,
    eastbank: seconds >= arrival,
  };
}
export type EndingFrame = ReturnType<typeof endingFrame>;

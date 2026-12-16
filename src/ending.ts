import { ease, progress } from "./opening";

// Seconds from the last hit. The captions share the same clock as the stage.
// Keep a whole sentence visible through its recording, even on a narrow screen.
export const endingLines = [
  { id: "wonBoss", at: 1, until: 3.12 },
  { id: "nellCliff", at: 5.15, until: 13.12 },
  { id: "nellLongWay", at: 13.32, until: 16.95 },
] as const;
export const endingBeats = [
  { shot: "retreat", at: 0, still: 0.59 },
  { shot: "ramp", at: 1.6, still: 2.91 },
  { shot: "road", at: 3.18, still: 4.84 },
  { shot: "cliff", at: endingLines[1].at, still: 6 },
  { shot: "longWay", at: endingLines[2].at, still: 14 },
  { shot: "fence", at: 17, still: 17.85 },
  { shot: "latch", at: 18.6, still: 20.45 },
  { shot: "gate", at: 20.74, still: 21.67 },
  { shot: "mom", at: 21.95, still: 22.65 },
  { shot: "train", at: 23.27, still: 24.65 },
] as const;
export const arrival = 26.8;

export function endingFrame(seconds: number, motion = true) {
  const beat = endingBeats.reduce((current, b) =>
    b.at <= seconds ? b : current,
  );
  const t = motion ? seconds : beat.still;
  return {
    t,
    shot: beat.shot,
    line: endingLines.find((b) => seconds >= b.at && seconds < b.until),
    retreat: progress(t, 0.05, 1.37),
    ramp: ease(t, 1.91, 2.86),
    road: ease(t, 3.74, 4.72),
    lift: ease(t, 19.83, 20.35),
    gate: ease(t, 20.74, 21.62),
    travel: 1020 * progress(t, 23.27, 26.76) ** 2,
    eastbank: seconds >= arrival,
  };
}
export type EndingFrame = ReturnType<typeof endingFrame>;

import type { Line } from "./sound";
import type { Run } from "./journey";

// Each milestone pays once, even when the fight or save is replayed.
// Older saves can have the jacket or the pup without a learning record.
export function rescueMarks(run: Run, jacket: boolean) {
  const earned = (step: number) => run.rows.some((row) => row.step === step);
  const gate = jacket ? 4 : Number(earned(0));
  const lift = Number(run.lifted || run.recruit || earned(1));
  const ramp = run.safe ? 4 : Number(earned(2));
  // Either repair the pool or finish a delivery for Nell after the train.
  // The saved work record survives reloads and repeated orders pay no extra marks.
  const helped = run.reeds?.mark === run.starter ||
    (run.done && run.expedition?.book.some(row => row.source === "delivery" && row.lesson === 1));
  return {
    starter: gate + Number(!!helped) + lift + ramp,
    pup: ramp,
  };
}

// These are successive captions on the same scene. Only liftIn leads
// to a new board. Its question comes from the saved task, if any.
const followUp: Partial<Record<Line, Line>> = {
  liftIn: "liftSparks",
  meet: "momBark",
  momBark: "crumbTeam",
  crumbTeam: "homeGoal",
  rampGoal: "brack",
  bell: "bellPounce",
  bellSpill: "chooseBoss",
};
export const rescueNext = (line: Line) => followUp[line];

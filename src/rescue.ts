import type { Line } from "./sound";
import type { Run } from "./journey";
import type { Work } from "./academy";

const bakeryMark = "longway:bakery";

// Each milestone pays once, even when the fight or save is replayed.
// Older saves can have the jacket or the pup without a learning record.
export function rescueMarks(run: Run, jacket: boolean) {
  const earned = (step: number) => run.rows.some((row) => row.step === step);
  const gate = jacket ? 4 : Number(earned(0));
  const lift = Number(run.lifted || run.recruit || earned(1));
  const ramp = run.safe ? 4 : Number(earned(2));
  // Either repair the pool or finish a delivery for Nell after the train.
  const helped = run.reeds?.mark === run.starter ||
    run.expedition?.earned.includes(bakeryMark);
  return {
    starter: gate + Number(!!helped) + lift + ramp,
    pup: ramp,
  };
}

// The learning book follows a player into a new game. Use this adventure's
// reward list instead, and pay only on collecting the completed order.
export function collectBakeryMark(run: Run, jacket: boolean, work: Work) {
  if (!run.done || !run.expedition || !work.done || work.source !== "delivery" ||
      work.q.lesson !== 1 || rescueMarks(run, jacket).starter !== 9) return false;
  run.expedition.earned.push(bakeryMark);
  return true;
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

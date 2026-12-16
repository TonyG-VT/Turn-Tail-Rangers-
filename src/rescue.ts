import type { Run } from "./journey";

// Each milestone pays once, even when the fight or save is replayed.
// Older saves can have the jacket or the pup without a learning record.
export function rescueMarks(run: Run, jacket: boolean) {
  const earned = (step: number) => run.rows.some((row) => row.step === step);
  const gate = jacket ? 4 : Number(earned(0));
  const lift = Number(run.lifted || run.recruit || earned(1));
  const ramp = run.safe ? 4 : Number(earned(2));
  return {
    starter: gate + Number(run.reeds?.mark === run.starter) + lift + ramp,
    pup: ramp,
  };
}

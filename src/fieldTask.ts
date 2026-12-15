// Standalone, deterministic and portable. Markup is generated locally. All text is child facing.
export interface Step {
  accept?: string[]; // alternative correct constructed answers
  ask: string; // spoken question, plain text
  model?: string; // generated HTML or inline SVG. Only trusted literals, escape < as &lt;
  say?: string; // spoken description of visual when needed; on request
  options: string[]; // 2–5 distinct choices, may be visual html. Use simple numbers (strings) for pin pad answers too
  key: number; // index into options. Shell shuffles. May be zero.
  labels?: string[]; // plain text accessible names if visual options
  coach: string; // strategy cue, not answer
  worked: string; // complete explanation for this step with answer for assisted mode
  slips?: Record<number, string>; // keyed by wrong option index -> misconception-specific coaching
  demo?: string; // optional visual for guided demonstration after misses
  hear?: string; // B.1 number to play in words. shell adds hear button
  // Optional construction (also works via keyboard). Correct option must be a string of element labels joined by spaces.
  build?: { tiles: string[]; size: number }; // can reuse tiles, e.g. construct an equation or order numbers
  // Optional counter builder. Answer is a number as a plain string. Given total slots we show filled counters one at a time.
  fill?: {
    capacity: number;
    icon?: string;
    start?: number;
    kind?: "dots" | "blocks" | "coins" | "stars";
  };
}
export interface FieldTask {
  concept: string; // short heading naming strategy or action
  example: string; // worked example for a DIFFERENT instance, read aloud if requested
  steps: Step[]; // 1-3 connected steps, including the target skill. Don't pre-solve the later steps
  form: string; // representation label for reporting
}
export type Maker = (code: string, seed: number) => FieldTask; // sequential integer seed >=0. Same seed must reproduce same steps
// use export const make:Maker in own file. Inline styles or CSS classes prefixed by your file name.
// model panel ~500x160 at desktop. options 2 or 3 columns (~180x64 each, can grow) on ivory paper dark text.
// validation: test all your refs across seeds 0..119 inclusive, varied practice. Existing 12 are excluded.

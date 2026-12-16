import type { Line } from "./sound";

export const nellLines = [
  "nell",
  "nellBasket",
  "nellGate",
  "nellGlove",
] as const;

// A new game carries forward the learning history, but the child still
// needs to hear the instructions again. Leave the prologue and later
// chapters' speech history alone.
export const startCues = new Set<string>([
  "starter",
  "fox",
  "turtle",
  "bat",
  "start",
  "meetNell",
  ...nellLines,
  "gloveSparks",
  "field",
  "path",
  "chest",
  "ready",
  "aimBeetle",
  "intro",
  "newplan",
  "charmCrack",
  "pair",
  "gateCheck",
  "gateExtra",
  "mirrorLock",
  "spring",
  "gateRush",
  "won",
  "jacket",
] satisfies Line[]);

// Only these cues lead directly to another line. Taking an item always
// waits for the player.
const followUp: Partial<Record<Line, Line>> = {
  start: "meetNell",
  nell: "nellBasket",
  nellBasket: "nellGate",
  nellGate: "nellGlove",
  gloveSparks: "field",
  won: "jacket",
};
export const nextCue = (line: Line) => followUp[line];

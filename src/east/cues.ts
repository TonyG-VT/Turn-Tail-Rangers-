import lines from "../lines.json";
import { sound, preferences } from "../sound";
import { eastEffects, eastMusic } from "../music";
import type { Cue, EastCommand, EastState, Stamp } from "./contract";

type EastLine = Extract<keyof typeof lines, `east${string}`>;
type Speaker = "Narrator" | "Mara" | "Tess" | "Otto";

function line(key: EastLine, speaker: Speaker) {
  return { key, speaker, caption: lines[key], file: `snd/${key}.mp3` };
}

// The same words can belong to different beats. Always look up the ID.
export const eastCues = {
  "row33.1": line("eastRiver", "Otto"),
  "row33.2": line("eastBrake", "Otto"),
  "row34.1": line("eastEmptyCarts", "Otto"),
  "row34.2": line("eastBramblewood", "Otto"),
  "row34.3": line("eastDad", "Tess"),
  "row34.4": line("eastMiners", "Tess"),
  "row34.4b": line("eastHelpMiners", "Tess"),
  "row35.1": line("eastBorrowCart", "Otto"),
  "row35.2": line("eastFuel", "Otto"),
  "row35.3": line("eastFullCart", "Otto"),
  "row35.3b": line("eastPlatform", "Otto"),
  "row35.4": line("eastPackEleven", "Narrator"),
  "row36.1": line("eastRolling", "Otto"),
  "row36.2": line("eastArrows", "Narrator"),
  "row36.3": line("eastSlow", "Narrator"),
  "row37.1": line("eastNextRide", "Tess"),
  "row37.2": line("eastCountLoad", "Narrator"),
  "row37.3": line("eastStolenWheel", "Tess"),
  "row37.4": line("eastFollowCrab", "Tess"),
  "row38.1": line("eastCopperclaw", "Narrator"),
  "row38.1b": line("eastFamily", "Narrator"),
  "row38.2": line("eastGatePower", "Narrator"),
  "row38.3": line("eastPackTwenty", "Narrator"),
  "row38.4": line("eastWheelBack", "Narrator"),
  "row38.5": line("eastNewFriend", "Narrator"),
  "row39.0": line("eastWorkshop", "Narrator"),
  "row39.1": line("eastMagnet", "Mara"),
  "row39.2": line("eastSwitch", "Mara"),
  "row39.2b": line("eastLineUp", "Mara"),
  "row40.1": line("eastGates", "Narrator"),
  "row40.1b": line("eastRaiseGates", "Narrator"),
  "row40.2": line("eastClatter", "Narrator"),
  "row40.3": line("eastNeedCart", "Narrator"),
  "row41.1": line("eastChase", "Narrator"),
  "row42.1": line("eastSendCart", "Narrator"),
  "row42.2": line("eastPackThirtyFour", "Narrator"),
  "row42.3": line("eastBeatClatter", "Narrator"),
  "row42.4": line("eastLining", "Narrator"),
  "row42.5": line("eastLiningHearts", "Narrator"),
  "row43.1": line("eastExpress", "Narrator"),
  "row43.2": line("eastPackFortyThree", "Narrator"),
  "row43.3": line("eastLooseFortyThree", "Narrator"),
  "row45.1": line("eastSeeDad", "Tess"),
  "row45.2": line("eastLiftPower", "Tess"),
  "row45.3": line("eastLiftCount", "Narrator"),
  "row45.4": line("eastLiftHandle", "Narrator"),
  "row46.1": line("eastOrder", "Tess"),
  "row46.2": line("eastGetInside", "Tess"),
  "row46.3": line("eastOrderTens", "Narrator"),
  "row47.1": line("eastForeman", "Narrator"),
  "row47.2": line("eastLeftArm", "Narrator"),
  "row47.3": line("eastRightArm", "Narrator"),
  "row47.4": line("eastLoadedCart", "Narrator"),
  "row47.5": line("eastOpenCart", "Narrator"),
  "row47.5s": line("eastOpenShort", "Narrator"),
  "row47.5b": line("eastCountAgain", "Narrator"),
  "row48.1": line("eastOncoming", "Narrator"),
  "row48.2": line("eastBeatForeman", "Narrator"),
  "row49.1": line("eastShutoff", "Narrator"),
  "row49.2": line("eastClear", "Narrator"),
  "row49.3": line("eastHome", "Tess"),
  "row49.4": line("eastPass", "Tess"),
  "row49.4b": line("eastReturnTrain", "Tess"),
  "row49.5": line("eastCrumbCloser", "Narrator"),
  "row49.5b": line("eastCloser", "Narrator"),
  "row49.6": line("eastWhistle", "Tess"),
  "row49.6b": line("eastGuide", "Tess"),
  "row59.1": line("eastCrystalTrail", "Narrator"),
  "row59.2": line("eastAutoSteer", "Narrator"),
  "row59.3": line("eastChooseTrack", "Narrator"),
  "row59.4": line("eastSlowRide", "Narrator"),
  "row60.1": line("eastGlove", "Narrator"),
  "row60.2": line("eastGateRetry", "Narrator"),
  "row60.2b": line("eastRetryTurn", "Narrator"),
  "row61.1": line("eastShortcut", "Narrator"),
  "row61.2": line("eastThirdTurn", "Narrator"),
  "row61.3": line("eastKey", "Narrator"),
  "row61.4": line("eastReplayExpress", "Narrator"),
  "row61.5": line("eastTrim", "Narrator"),
  "row61.6": line("eastVaultCoins", "Narrator"),
  "row62.1": line("eastSiding", "Narrator"),
  "row62.2": line("eastRoll", "Narrator"),
  "row62.3": line("eastEscapeDots", "Narrator"),
  "row62.4": line("eastEscaped", "Narrator"),
  "row62.5": line("eastCaught", "Narrator"),
  "row62.6": line("eastWildCart", "Narrator"),
  "row63.1": line("eastMissing", "Tess"),
  "row63.1b": line("eastCheckMissing", "Tess"),
  "row63.2": line("eastFound", "Tess"),
  "row64.1": line("eastWrongPlatform", "Mara"),
  "row64.2": line("eastCountCarts", "Mara"),
  "row64.3": line("eastDeliveries", "Mara"),
  "row66.1": line("eastCapacity", "Narrator"),
  "row66.2": line("eastRefund", "Narrator"),
  "row67.1": line("eastShell", "Narrator"),
  "row67.2": line("eastShellWear", "Narrator"),
  "row67.3": line("eastShellOne", "Narrator"),
  "row67.4": line("eastShellTwo", "Narrator"),
  "row68.1": line("eastGrewPebble", "Narrator"),
  "row68.2": line("eastGrewSizzle", "Narrator"),
  "row68.3": line("eastGrewWhisk", "Narrator"),
  "row69.1": line("eastBounce", "Narrator"),
  "row69.2": line("eastPullPlate", "Narrator"),
  "row69.3": line("eastLiftRail", "Narrator"),
  "row69.4": line("eastArmor", "Narrator"),
  "row69.5": line("eastArmFirst", "Narrator"),
  "row69.6": line("eastCore", "Narrator"),
  "row70.1": line("eastRush", "Narrator"),
  "row70.2": line("eastReverse", "Narrator"),
  "row70.3": line("eastBlock", "Narrator"),
  "row71.1": line("eastMiss", "Narrator"),
  "row71.1b": line("eastNewLoad", "Narrator"),
  "row72.1": line("eastRetry", "Narrator"),
  "row72.1b": line("eastTryAgain", "Narrator"),
  "row72.2": line("eastShowBlock", "Narrator"),
  "row72.3": line("eastShowMove", "Narrator"),
  "row73.1": line("eastCountTens", "Narrator"),
  "row73.2": line("eastCountLoose", "Narrator"),
  "row73.3": line("eastShowTens", "Narrator"),
  "row73.4": line("eastOpenedCart", "Narrator"),
  "row73.5": line("eastCheckLoad", "Narrator"),
  "row73.6": line("eastCountBlocks", "Narrator"),
  "row73.6b": line("eastSmallBlocks", "Narrator"),
  "row74.1": line("eastExampleTen", "Narrator"),
  "row74.2": line("eastExampleCart", "Narrator"),
  "row74.3": line("eastExampleNone", "Narrator"),
  "row91.1": line("eastBlockValue", "Narrator"),
  "row91.1b": line("eastSmallBlock", "Narrator"),
  "row91.2": line("eastBlockNumber", "Narrator"),
  "row93.1": line("eastStones", "Narrator"),
  "row93.1b": line("eastExtraStones", "Narrator"),
  "row98.1": line("eastPackTen", "Narrator"),
  "row102.1": line("eastPackSixteen", "Narrator"),
  "row104.1": line("eastPackSeventeen", "Narrator"),
  "row106.1": line("eastPackEighteen", "Narrator"),
  "row108.1": line("eastPackFifteen", "Narrator"),
  "row110.1": line("eastPackThirty", "Narrator"),
  "row113.1": line("eastPackSixty", "Narrator"),
  "row114.1": line("eastPackSeventy", "Narrator"),
  "row117.1": line("eastTensForty", "Narrator"),
  "row119.1": line("eastPackTwentyFour", "Narrator"),
  "row123.1": line("eastPackFortySix", "Narrator"),
  "row125.1": line("eastPackFiftySeven", "Narrator"),
  "row125.2": line("eastLooseFiftySeven", "Narrator"),
  "row126.1": line("eastPackSixtyThree", "Narrator"),
  "row126.2": line("eastLooseSixtyThree", "Narrator"),
  "row127.1": line("eastPackSeventyOne", "Narrator"),
  "row131.1": line("eastTensThirtyFive", "Narrator"),
  "row133.1": line("eastPackFiftyThree", "Narrator"),
  "row136.1": line("eastStonesSixtyOne", "Narrator"),
  "row137.1": line("eastTensFortyEight", "Narrator"),
  "row139.1": line("eastPackFifty", "Narrator"),
  "row140.1": line("eastTensThirtyFour", "Narrator"),
} as const;

export type EastCueId = keyof typeof eastCues;

function isLine(id: string): id is EastCueId {
  return Object.hasOwn(eastCues, id);
}

// Expand a plan ID once when queuing the scene. Each part has its own
// caption and Listen button. Two b takes are alternatives, not next lines.
export function cueSequence(
  id: string,
  { pupName = "Crumb", reopening = false } = {},
): EastCueId[] {
  if (!isLine(id)) return [];
  if (id === "row49.5")
    return [pupName === "Crumb" ? id : "row49.5b"];
  if (id === "row71.1") return [reopening ? "row71.1b" : id];
  const second = id + "b";
  return isLine(second) ? [id, second] : [id];
}

export function caption(id: string) {
  return isLine(id) ? eastCues[id].caption : "";
}

// One delivery per accepted cue. Replaying a line should never replay an
// impact, spend an item or advance the route.
export function sayCue(cue: Cue, control?: HTMLButtonElement): void {
  if (!isLine(cue.id) || !preferences.voice) return;
  if (!control) sound.hush();
  sound.readAloud(eastCues[cue.id].key, control);
}

// F owns the picture. For a movement, call at contact with the effect name
// as id. Never time e.g. a brake to the instruction that precedes the pull.
export function present(state: EastState, cue: Cue) {
  const track = eastMusic(state, cue);
  sound.step(track, track === "depths-2" ? 0.65 : 1);
  if (Object.hasOwn(eastEffects, cue.id)) {
    sound.eastFx(cue.id as keyof typeof eastEffects);
    return;
  }
  const [id] = cueSequence(cue.id, { pupName: state.crumb.name });
  if (!id) return;
  sayCue({ ...cue, id });
  return eastCues[id];
}

export function finished(stamp: Stamp, cueId: string): EastCommand {
  return { ...stamp, type: "finished", cueId };
}

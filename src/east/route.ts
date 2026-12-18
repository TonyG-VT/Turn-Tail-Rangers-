import type { EastCommand, EastState, Stamp } from "./contract";

export function snapshot(state: EastState): EastState {
  return structuredClone(state);
}

export function stamp(state: EastState): Stamp {
  return { phase: state.phase, id: state.lastActionId + 1 };
}

// A rejected result returns the identical state, without consuming an ID.
export function dispatch(state: EastState, command: EastCommand): EastState {
  if (command.phase !== state.phase || command.id !== state.lastActionId + 1)
    return state;
  const next = snapshot(state);
  switch (command.type) {
    case "ride":
      if (state.phase !== "ride" || state.ride?.route !== command.result.route) return state;
      next.ride = structuredClone(command.result);
      break;
    case "load":
      if (state.phase !== "load" || state.job?.item !== command.result.item) return state;
      next.job = structuredClone(command.result);
      break;
    case "fight":
      if (state.phase !== "fight" || state.fight?.encounter !== command.result.encounter) return state;
      next.fight = structuredClone(command.result);
      break;
    case "finished":
      if (state.phase !== "cue" || state.cue?.id !== command.cueId) return state;
      delete next.cue;
      next.phase = "walk";
      break;
  }
  next.lastActionId = command.id;
  return next;
}

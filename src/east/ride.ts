import type { RideControl, RideResult, RideStart } from "./contract";
import {
  newRide,
  railStep,
  routes,
  secretSide,
  setDirection,
  type Rail,
} from "../rail";

type Holds = Partial<Record<"brake" | "boost", number>>;
export type Ride = RideResult & {
  detail: {
    rail: Rail;
    holds: Holds;
    paused: boolean;
    /** Edge events for E. Consume once on the accepted command. */
    cues: string[];
  };
};

function result(start: RideStart, detail: Ride["detail"]): Ride {
  const r = detail.rail;
  return {
    route: r.id,
    replay: r.replay,
    help: r.assist,
    slow: r.slow,
    magnet: start.magnet,
    position: r.pos,
    fork: r.section,
    bank: r.bank,
    gate: r.gate,
    collision: !!r.retryTicks,
    secret: r.vault,
    arrival: r.cleared,
    detail,
  };
}

export function startRide(start: RideStart): Ride {
  if (!Number.isInteger(start.route) || !routes[start.route])
    throw new RangeError("Unknown ride");
  const rail = newRide(start.route, start.replay, start.help ?? true);
  rail.slow = start.slow;
  rail.retryTicks = 0;
  return result(start, { rail, holds: {}, paused: false, cues: [] });
}

// A passes back the entire JSON continuation. Copy before using the mutable
// B10 stepper so the presented snapshot stays valid until dispatch accepts it.
function next(ride: RideResult): Ride["detail"] {
  const d = ride.detail as Ride["detail"];
  return {
    rail: { ...d.rail },
    holds: { ...d.holds },
    paused: d.paused,
    cues: [],
  };
}

export function hasGate(r: Rail) {
  return r.id >= 2 && !secretSide(r) && !r.cleared;
}

export function steeringCues(help: boolean) {
  return ["row59.1", help ? "row59.2" : "row59.3"];
}

export function rideInput(ride: RideResult, input: RideControl): Ride {
  const d = next(ride);
  const r = d.rail;
  const { control, down, pointer = -1 } = input;
  if (control === "clear" || (control === "pause" && down)) {
    d.holds = {};
    if (control === "pause" && !r.cleared) d.paused = true;
  } else if (down && control === "resume") {
    d.paused = false;
  } else if (!r.cleared && down && control === "help") {
    r.assist = !r.assist;
    d.cues = steeringCues(r.assist);
  } else if (!r.cleared && down && control === "slow") {
    r.slow = !r.slow;
    if (r.slow) d.cues.push("row59.4");
  } else if (!r.cleared && !d.paused) {
    if (control === "brake" || control === "boost") {
      if (down) d.holds[control] ??= pointer;
      else if (d.holds[control] === pointer) delete d.holds[control];
    } else if (down && !r.retryTicks) {
      if (control === "left" || control === "right")
        setDirection(r, control === "left" ? -1 : 1);
      if (control === "glove" && hasGate(r) && !r.gate && r.pos < 1220) {
        r.gate = true;
        r.gateAt = r.time;
      }
    }
  }
  return result(ride, d);
}

// Restore the position, pending turn, settings and retry timer, never a finger.
export function restoreRide(saved: RideResult): Ride {
  return rideInput(saved, { control: "clear", down: true });
}

export function advanceRide(ride: RideResult, ticks: number): Ride {
  if (!Number.isSafeInteger(ticks) || ticks < 0)
    throw new RangeError("Expected whole ride ticks");
  const d = next(ride);
  const r = d.rail;
  for (let i = 0; !d.paused && !r.cleared && i < ticks; i++) {
    const was = r.pos;
    const bonus = r.bonus;
    const mistakes = r.mistakes;
    railStep(
      r,
      1 / 60,
      d.holds.brake !== undefined,
      d.holds.boost !== undefined,
      ride.magnet,
    );
    if (was < 420 && r.pos >= 420 && hasGate(r) && !r.gate)
      d.cues.push("row60.1");
    if (r.mistakes > mistakes) d.cues.push("row60.2");
    if (!bonus && r.bonus && r.id === 1) d.cues.push("row61.1");
  }
  if (r.cleared) d.holds = {};
  return result(ride, d);
}

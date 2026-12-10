import { buildBoardingQueue } from "./boardingQueue";
import { A320, type Cabin } from "./cabin";
import { NOT_BOARDED_ROW } from "./passenger";
import { DEFAULT_GROUP_MIX, type GroupMix, Plane } from "./plane";
import { createRng } from "./rng";

export interface RunOptions {
  strategyId: number;
  seed: number;
  /** Travel-group mix; defaults to the 2013 baseline. */
  groupMix?: GroupMix;
  /** Set false to board a plane with no carry-on bags. */
  bags?: boolean;
  /** Board passengers without bags first. */
  noBagsFirst?: boolean;
  /** The plane to board; defaults to the 2013 model's A320. */
  cabin?: Cabin;
}

/** A stuck plane means a bug; the 2013 loop had no cap and could hang forever. */
const MAX_TICKS = 200_000;

/** Builds a plane ready for its first tick, in the same order the 2013 tests did. */
export function createPlane(options: RunOptions): Plane {
  const rng = createRng(options.seed);
  const cabin = options.cabin ?? A320;
  const plane = new Plane(buildBoardingQueue(options.strategyId, rng, cabin), rng, cabin);
  plane.arrangeGroups(options.groupMix ?? DEFAULT_GROUP_MIX);
  if (options.bags ?? true) plane.getBags();
  if (options.noBagsFirst) plane.pullNoBagsUp();
  return plane;
}

/** Ticks until every passenger is seated. */
export function runOnce(options: RunOptions): number {
  const plane = createPlane(options);
  let ticks = 0;
  while (!plane.isBoarded()) {
    plane.iterate();
    ticks++;
    if (ticks >= MAX_TICKS) throw new Error(`plane not boarded after ${MAX_TICKS} ticks`);
  }
  return ticks;
}

export type PassengerState = "walking" | "stepping-out" | "seated";

export interface PassengerView {
  row: number;
  col: number;
  state: PassengerState;
  hasBag: boolean;
}

export interface PlaneSnapshot {
  time: number;
  boarded: number;
  seated: number;
  passengers: PassengerView[];
}

/** Plain-data view of a plane for drawing; passengers still in the queue are left out. */
export function snapshot(plane: Plane): PlaneSnapshot {
  const passengers: PassengerView[] = [];
  for (const p of plane.passengers) {
    if (p.row === NOT_BOARDED_ROW) continue;
    passengers.push({
      row: p.row,
      col: p.col,
      state: p.isSeated() ? "seated" : p.movingOut ? "stepping-out" : "walking",
      hasBag: p.bag,
    });
  }
  return { time: plane.time, boarded: plane.numBoarded, seated: plane.numSeated, passengers };
}

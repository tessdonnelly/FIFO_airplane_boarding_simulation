import type { Passenger } from "./passenger";

/**
 * One grid cell. The aisle cell can also hold up to two passengers waiting in
 * `second` and `third` while they step out of a row to let someone reach a seat.
 */
export class Position {
  p: Passenger | null = null;
  second: Passenger | null = null;
  third: Passenger | null = null;
  occupied = false;
}

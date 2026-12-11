import { A320, type Cabin, firstClassSeats, NUM_COLS, seatCount, SEATS_PER_ROW } from "./cabin";
import { AISLE_COL, Passenger } from "./passenger";
import { Position } from "./position";
import type { Rng } from "./rng";
import { at } from "./util";

/** Cumulative thresholds out of 1000 for travel-group sizes 1 to 6. */
export type GroupMix = readonly number[];
/** Group sizes are rolled from 0 up to, but not including, this. */
const GROUP_ROLL_SIDES = 1000;
export const DEFAULT_GROUP_MIX: GroupMix = [810, 931, 952, 979, 989, 1000];
export const BUSINESS_GROUP_MIX: GroupMix = [950, 960, 970, 980, 990, 1000];
export const FAMILY_GROUP_MIX: GroupMix = [300, 500, 700, 800, 900, 1000];

/** Per group size: [bags carried, cumulative threshold out of 100], checked in order. */
const BAGS_BY_GROUP_SIZE: Readonly<Record<number, readonly (readonly [number, number])[]>> = {
  1: [[0, 20], [1, 100]],
  2: [[0, 17], [1, 64], [2, 100]],
  3: [[0, 13], [1, 59], [2, 93], [3, 100]],
  4: [[0, 7], [1, 38], [2, 79], [3, 94], [4, 100]],
  5: [[0, 5], [1, 23], [2, 50], [3, 77], [4, 95], [5, 100]],
  6: [[1, 25], [2, 50], [3, 75], [4, 100]],
};

const MOVE_DELAY = { mean: 2.04, sd: 1.04 };
const BAG_STOW_DELAY = { mean: 11.67, sd: 13.23 };

/** One boarding of a full plane, advanced a tick at a time with iterate(). */
export class Plane {
  /** Boarding queue, front first. */
  passengers: Passenger[];
  readonly positions: Position[][];
  numBoarded = 0;
  /** Ticks elapsed. */
  time = 0;

  private boarded = false;
  private numBagsTotal = 0;
  private seatedCount = 0;
  private readonly rng: Rng;
  private readonly cabin: Cabin;
  private readonly numSeats: number;
  private readonly numFirstClass: number;

  constructor(passengers: Passenger[], rng: Rng, cabin: Cabin = A320) {
    this.passengers = passengers;
    this.rng = rng;
    this.cabin = cabin;
    this.numSeats = seatCount(cabin);
    this.numFirstClass = firstClassSeats(cabin);
    // Array.from builds a distinct Position per cell; new Array(n).fill(new Position())
    // would put the same object in every slot.
    this.positions = Array.from({ length: cabin.rows }, () =>
      Array.from({ length: NUM_COLS }, () => new Position()),
    );
  }

  get numSeated(): number {
    return this.seatedCount;
  }

  /** Recounts seated passengers from scratch; the tests check it against the running count. */
  countSeatedByScan(): number {
    return this.passengers.filter((p) => p.isSeated()).length;
  }

  isBoarded(): boolean {
    this.boarded = this.seatedCount === this.passengers.length;
    return this.boarded;
  }

  // ---- setup: travel groups, bags -------------------------------------------------------------

  /** Seats travel groups together and reorders the queue so each group boards as one block. */
  arrangeGroups(mix: GroupMix = DEFAULT_GROUP_MIX): void {
    const { numSeats, numFirstClass } = this;
    const economyCount = numSeats - numFirstClass;

    // Economy passengers laid out in seat order, with the aisle column removed.
    const seatGrid: (Passenger | null)[][] = Array.from({ length: this.cabin.rows }, () =>
      Array<Passenger | null>(SEATS_PER_ROW).fill(null),
    );
    for (let i = numFirstClass; i < numSeats; i++) {
      const pass = at(this.passengers, i);
      const col = pass.seatCol > AISLE_COL ? pass.seatCol - 1 : pass.seatCol;
      at(seatGrid, pass.seatRow)[col] = pass;
    }
    const bySeat: Passenger[] = [];
    for (let row = this.cabin.firstClassRows; row < this.cabin.rows; row++) {
      for (let col = 0; col < SEATS_PER_ROW; col++) {
        const pass = at(at(seatGrid, row), col);
        if (pass === null) throw new Error(`no passenger for economy seat ${row},${col}`);
        bySeat.push(pass);
      }
    }

    // Cut the seat-ordered line into consecutive travel groups. A group that does not fit is redrawn
    // (as in 2013), so a mix that can never fit the seats left must be rejected or the loop never ends.
    if (groupSizeFor(GROUP_ROLL_SIDES - 1, mix) === 0) {
      throw new RangeError(`group mix must cover every roll below ${GROUP_ROLL_SIDES}`);
    }
    const smallestGroup = groupSizeFor(0, mix);
    for (let next = 0; next < economyCount; ) {
      const seatsLeft = economyCount - next;
      if (seatsLeft < smallestGroup) {
        throw new RangeError(
          `group mix cannot fill the last ${seatsLeft} economy seats: its smallest group is ${smallestGroup}`,
        );
      }
      const groupSize = groupSizeFor(this.rng.nextInt(GROUP_ROLL_SIDES), mix);
      if (groupSize + next <= economyCount) {
        const members = bySeat.slice(next, next + groupSize);
        for (const member of members) {
          member.groupSize = groupSize;
          member.group = members;
        }
        next += groupSize;
      }
    }

    // A group boards at the queue position of whichever member comes first.
    const queue: Passenger[] = [];
    for (let i = 0; i < numFirstClass; i++) {
      const pass = at(this.passengers, i);
      pass.groupSize = 1;
      queue.push(pass);
    }
    for (let i = numFirstClass; queue.length < numSeats; i++) {
      const current = at(this.passengers, i);
      if (!current.grouped && current.group !== null) {
        for (const member of current.group) {
          queue.push(member);
          member.grouped = true;
        }
      }
    }
    this.passengers = queue;
  }

  /** Hands out carry-on bags per travel group, then removes a few at the gate. Needs arrangeGroups first. */
  getBags(): void {
    for (let i = 0; i < this.passengers.length; ) {
      const groupSize = at(this.passengers, i).groupSize;
      if (groupSize < 1) throw new Error("call arrangeGroups() before getBags()");
      const roll = this.rng.nextInt(100);
      let numBags = 0;
      for (const [bags, below] of BAGS_BY_GROUP_SIZE[groupSize] ?? []) {
        if (roll < below) {
          numBags = bags;
          break;
        }
      }
      for (let j = 0; j < numBags; j++) {
        const member = at(this.passengers, i + j);
        member.bag = true;
        member.bagWait = this.stowTime();
      }
      i += groupSize;
    }

    // Pre-boarding gate check: 4 to 10 random passengers lose their carry-on.
    const checked = this.rng.nextInt(7) + 3;
    for (let y = 0; y <= checked; y++) {
      const pass = at(this.passengers, this.rng.nextInt(this.numSeats));
      pass.bag = false;
      pass.bagWait = 0;
    }
  }

  /** Moves passengers without a bag to the front, keeping each side's order. */
  pullNoBagsUp(): void {
    const noBag = this.passengers.filter((p) => !p.bag);
    const withBag = this.passengers.filter((p) => p.bag);
    this.passengers = [...noBag, ...withBag];
  }

  // ---- one tick -------------------------------------------------------------------------------

  /** Advances the plane one tick. Rows update back to front, in place, so a cell freed this tick can be used this tick. */
  iterate(): void {
    if (!this.boarded) {
      for (let row = this.cabin.rows - 1; row >= 0; row--) {
        // Passengers already shuffling into a seat row.
        for (let col = 1; col < AISLE_COL; col++) this.stepRowWalker(row, col);
        for (let col = 5; col > AISLE_COL; col--) this.stepRowWalker(row, col);

        // The passenger standing in the aisle.
        const aisleCell = this.pos(row, AISLE_COL);
        if (aisleCell.occupied) {
          const pass = this.occupant(row, AISLE_COL);
          if (pass.seatRow === row) {
            this.handleAisleAtOwnRow(row, pass);
          } else if (!this.pos(row + 1, AISLE_COL).occupied) {
            this.passMovesAisle(row);
          }
        }
      }
      if (!this.pos(0, AISLE_COL).occupied) this.boardNew();
    }
    this.time++;
  }

  private stepRowWalker(row: number, col: number): void {
    if (this.pos(row, col).occupied && this.occupant(row, col).movingIn) {
      this.passMovesRowIn(row, col);
    }
  }

  private handleAisleAtOwnRow(row: number, pass: Passenger): void {
    if (pass.bag) {
      if (pass.bagWait === 0) pass.bag = false;
      else pass.bagWait--;
    } else if (this.isRowEmpty(row, pass)) {
      this.passMovesRowIn(row, AISLE_COL);
    } else if (pass.seatCol === 2) {
      this.passMovesRowIn(row, AISLE_COL);
    } else if (pass.seatCol === 1 && !this.pos(row, 2).occupied) {
      this.passMovesRowIn(row, AISLE_COL);
    } else if (pass.seatCol === 4) {
      this.passMovesRowIn(row, AISLE_COL);
    } else if (pass.seatCol === 5 && !this.pos(row, 4).occupied) {
      this.passMovesRowIn(row, AISLE_COL);
    } else if (pass.left) {
      // Seat interference: the people already in the row step out into the aisle.
      this.passMovesRowOut(row, 2);
      this.passMovesRowOut(row, 1);
    } else {
      this.passMovesRowOut(row, 4);
      this.passMovesRowOut(row, 5);
    }
  }

  private passMovesRowIn(row: number, col: number): void {
    const pass = this.occupant(row, col);
    if (pass.wait === 0) {
      const wasSeated = pass.isSeated();
      pass.moveRowIn();
      this.countSeatedChange(pass, wasSeated);

      // faithful to 2013: the coordinates above already moved; the target cell is only filled if free,
      // but the cell being left is always cleared.
      if (pass.left && !this.pos(row, col - 1).occupied) {
        this.place(pass, row, col - 1);
      } else if (pass.right && !this.pos(row, col + 1).occupied) {
        this.place(pass, row, col + 1);
      }
      const here = this.pos(row, col);
      here.p = null;
      here.occupied = false;

      // Someone waiting in the aisle's overflow slots steps up.
      if (col === AISLE_COL && here.second !== null) {
        here.p = here.second;
        here.second = here.third;
        here.third = null;
        here.occupied = true;
      }

      if (pass.col === pass.seatCol) pass.sit();
      else pass.wait = this.moveTime();
    } else if (pass.wait > 0) {
      pass.wait--;
    }
  }

  private passMovesRowOut(row: number, col: number): void {
    if (!this.pos(row, col).occupied) return;
    const pass = this.occupant(row, col);
    if (pass.wait === 0) {
      const wasSeated = pass.isSeated();
      pass.moveRowOut();
      this.countSeatedChange(pass, wasSeated);
      pass.movingOut = true;

      if (pass.left) {
        const toward = this.pos(row, col + 1);
        if (toward.occupied && col + 1 === AISLE_COL) {
          // Step into the aisle's overflow slots behind whoever is standing there.
          if (toward.second === null) toward.second = pass;
          else toward.third = pass;
          this.clear(row, col);
        } else if (!this.pos(row, col - 1).occupied) {
          // faithful to 2013: tests the cell on the window side (col - 1) but moves to the aisle side (col + 1).
          this.place(pass, row, col + 1);
          this.clear(row, col);
        } else if (toward.occupied) {
          if (pass.wait > 0) pass.wait--;
        }
      } else {
        const toward = this.pos(row, col - 1);
        if (toward.occupied && col - 1 === AISLE_COL) {
          if (toward.second === null) toward.second = pass;
          else toward.third = pass;
          this.clear(row, col);
        } else if (!toward.occupied) {
          this.place(pass, row, col - 1);
          this.clear(row, col);
        } else if (toward.occupied) {
          if (pass.wait > 0) pass.wait--;
        }
      }
      // faithful to 2013: the coordinates moved even when neither branch above could place the passenger.
      pass.wait = this.moveTime();
    } else if (pass.wait > 0) {
      pass.wait--;
    }
  }

  private passMovesAisle(row: number): void {
    const pass = this.occupant(row, AISLE_COL);
    if (pass.wait === 0) {
      pass.moveAisle();
      this.place(pass, row + 1, AISLE_COL);
      this.clear(row, AISLE_COL);
      pass.wait = this.moveTime();
    } else if (pass.wait > 0) {
      pass.wait--;
    }
  }

  /** Lets the next passenger in the queue onto the plane when the door cell is free. */
  private boardNew(): void {
    if (this.numBoarded >= this.passengers.length) return;
    const pass = at(this.passengers, this.numBoarded);
    // faithful to 2013: counts a bag every time a bag carrier is looked at, including while blocked by full bins.
    if (pass.bag) this.numBagsTotal++;
    if (this.numBagsTotal < this.cabin.bagCapacity || !pass.bag) {
      this.numBoarded++;
      pass.board();
      this.place(pass, 0, AISLE_COL);
    } else if (pass.bagWait === 0) {
      pass.bag = false;
    } else {
      pass.bagWait--;
    }

    // Overhead bins fill up: stowing gets slower part way (50 bags on the A320) and eases just before they are full.
    // faithful to 2013: runs on every call, so each adjustment can apply many times while the count stays put.
    if (this.numBagsTotal === this.cabin.bagsSlowerAt) {
      for (let x = this.numBoarded; x < this.numSeats; x++) at(this.passengers, x).bagWait += 5;
    }
    if (this.numBagsTotal === this.cabin.bagCapacity - 1) {
      for (let x = this.numBoarded; x < this.numSeats; x++) {
        const waiting = at(this.passengers, x);
        waiting.bagWait = Math.max(0, waiting.bagWait - 5);
      }
    }
  }

  /** True when nobody is already sitting between the passenger and their own seat's side of the row. */
  private isRowEmpty(row: number, pass: Passenger): boolean {
    const [from, to] = pass.left ? [0, AISLE_COL] : [AISLE_COL + 1, NUM_COLS];
    for (let col = from; col < to; col++) {
      if (this.pos(row, col).occupied) return false;
    }
    return true;
  }

  // ---- helpers --------------------------------------------------------------------------------

  private pos(row: number, col: number): Position {
    const cell = this.positions[row]?.[col];
    if (cell === undefined) throw new RangeError(`no cell at row ${row}, col ${col}`);
    return cell;
  }

  private occupant(row: number, col: number): Passenger {
    const pass = this.pos(row, col).p;
    if (pass === null) throw new Error(`cell ${row},${col} has no passenger`);
    return pass;
  }

  private place(pass: Passenger, row: number, col: number): void {
    const cell = this.pos(row, col);
    cell.p = pass;
    cell.occupied = true;
  }

  private clear(row: number, col: number): void {
    const cell = this.pos(row, col);
    cell.p = null;
    cell.occupied = false;
  }

  private countSeatedChange(pass: Passenger, wasSeated: boolean): void {
    const isSeated = pass.isSeated();
    if (isSeated !== wasSeated) this.seatedCount += isSeated ? 1 : -1;
  }

  private moveTime(): number {
    return sampleDelay(this.rng, MOVE_DELAY);
  }

  private stowTime(): number {
    return sampleDelay(this.rng, BAG_STOW_DELAY);
  }
}

/** Whole ticks drawn from a normal distribution, never below zero. */
function sampleDelay(rng: Rng, { mean, sd }: { mean: number; sd: number }): number {
  return Math.max(0, Math.round(rng.nextGaussian() * sd + mean));
}

function groupSizeFor(roll: number, mix: GroupMix): number {
  const index = mix.findIndex((threshold) => roll < threshold);
  return index + 1;
}

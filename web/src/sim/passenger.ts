/** The column of the aisle in the 7-column grid; seats are columns 0-2 (A-C) and 4-6 (D-F). */
export const AISLE_COL = 3;

/** A passenger's row until they board. */
export const NOT_BOARDED_ROW = 100;

export class Passenger {
  readonly seatRow: number;
  readonly seatCol: number;
  /** Seated left of the aisle, so walks toward lower columns to reach the seat. */
  readonly left: boolean;
  readonly right: boolean;

  /** Current grid cell. */
  row = NOT_BOARDED_ROW;
  col = 0;

  movingIn = false;
  movingOut = false;
  boarded = false;
  bag = false;

  /** Ticks until the next move is allowed. */
  wait = 0;
  /** Ticks left to stow the bag while standing at the seat's row. */
  bagWait = 0;

  /** Travel group (set by Plane.arrangeGroups); members board together. */
  groupSize = 0;
  group: Passenger[] | null = null;
  grouped = false;

  constructor(seatRow: number, seatCol: number) {
    this.seatRow = seatRow;
    this.seatCol = seatCol;
    this.left = seatCol < AISLE_COL;
    this.right = seatCol > AISLE_COL;
  }

  isSeated(): boolean {
    return this.row === this.seatRow && this.col === this.seatCol;
  }

  board(): void {
    this.row = 0;
    this.col = AISLE_COL;
    this.boarded = true;
  }

  moveAisle(): void {
    this.row++;
  }

  moveRowIn(): void {
    this.movingOut = false;
    this.movingIn = true;
    this.col += this.left ? -1 : 1;
  }

  moveRowOut(): void {
    this.movingIn = false;
    this.movingOut = true;
    this.col += this.left ? 1 : -1;
  }

  sit(): void {
    this.movingIn = false;
    this.wait = 0;
  }
}

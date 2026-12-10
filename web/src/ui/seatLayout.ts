import { AISLE_COL } from "../sim/passenger";
import { FIRST_ECONOMY_ROW, NUM_COLS, NUM_ROWS } from "../sim/plane";

export const CELL_W = 32;
export const CELL_H = 22;
const LEFT = 34;
const TOP = 26;
const COLUMN_LETTERS = ["A", "B", "C", "", "D", "E", "F"];

export const PLANE_WIDTH = LEFT + NUM_COLS * CELL_W + 8;
export const PLANE_HEIGHT = TOP + NUM_ROWS * CELL_H + 8;

export const EMPTY_SEAT = "#dee2e6";
/** Matches --muted in styles.css; a canvas cannot read the CSS variable, so the two must change together. */
const LABEL_COLOR = "#626b73";

/** First class has no window seats, so rows 0-2 skip columns A and F. */
export function hasSeat(row: number, col: number): boolean {
  if (col === AISLE_COL) return false;
  return row >= FIRST_ECONOMY_ROW || (col !== 0 && col !== NUM_COLS - 1);
}

export function cellCenter(row: number, col: number): [number, number] {
  return [LEFT + col * CELL_W + CELL_W / 2, TOP + row * CELL_H + CELL_H / 2];
}

/** Draws the empty plane: column letters, aisle, row numbers, and each seat in the color `seatFill` gives it. */
export function drawPlaneFrame(
  ctx: CanvasRenderingContext2D,
  seatFill: (row: number, col: number) => string,
): void {
  ctx.clearRect(0, 0, PLANE_WIDTH, PLANE_HEIGHT);

  ctx.font = "11px system-ui, sans-serif";
  ctx.textBaseline = "middle";
  ctx.fillStyle = LABEL_COLOR;
  ctx.textAlign = "center";
  COLUMN_LETTERS.forEach((letter, col) => ctx.fillText(letter, cellCenter(0, col)[0], TOP / 2));

  ctx.fillStyle = "#f1f3f5";
  ctx.fillRect(LEFT + AISLE_COL * CELL_W, TOP, CELL_W, NUM_ROWS * CELL_H);

  for (let row = 0; row < NUM_ROWS; row++) {
    ctx.fillStyle = LABEL_COLOR;
    ctx.textAlign = "right";
    ctx.fillText(String(row + 1), LEFT - 8, cellCenter(row, 0)[1]);
    for (let col = 0; col < NUM_COLS; col++) {
      if (!hasSeat(row, col)) continue;
      ctx.fillStyle = seatFill(row, col);
      ctx.fillRect(LEFT + col * CELL_W + 4, TOP + row * CELL_H + 3, CELL_W - 8, CELL_H - 6);
    }
  }
}

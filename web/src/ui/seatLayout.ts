import { type Cabin, NUM_COLS } from "../sim/cabin";
import { AISLE_COL } from "../sim/passenger";
import type { CanvasPalette } from "./era";

export const CELL_W = 32;
export const CELL_H = 22;
const LEFT = 34;
const TOP = 26;
const COLUMN_LETTERS = ["A", "B", "C", "", "D", "E", "F"];

export const PLANE_WIDTH = LEFT + NUM_COLS * CELL_W + 8;

/** Drawn height of a cabin: one cell per row. 606px for the 2013 A320. */
export function planeHeight(cabin: Cabin): number {
  return TOP + cabin.rows * CELL_H + 8;
}

/** First class has no window seats, so its rows skip columns A and F. */
export function hasSeat(cabin: Cabin, row: number, col: number): boolean {
  if (col === AISLE_COL) return false;
  return row >= cabin.firstClassRows || (col !== 0 && col !== NUM_COLS - 1);
}

export function cellCenter(row: number, col: number): [number, number] {
  return [LEFT + col * CELL_W + CELL_W / 2, TOP + row * CELL_H + CELL_H / 2];
}

/** Draws the empty plane: column letters, aisle, row numbers, and each seat in the color `seatFill` gives it. */
export function drawPlaneFrame(
  ctx: CanvasRenderingContext2D,
  cabin: Cabin,
  seatFill: (row: number, col: number) => string,
  palette: CanvasPalette,
): void {
  ctx.clearRect(0, 0, PLANE_WIDTH, planeHeight(cabin));

  ctx.font = "11px system-ui, sans-serif";
  ctx.textBaseline = "middle";
  ctx.fillStyle = palette.label;
  ctx.textAlign = "center";
  COLUMN_LETTERS.forEach((letter, col) => ctx.fillText(letter, cellCenter(0, col)[0], TOP / 2));

  ctx.fillStyle = palette.aisle;
  ctx.fillRect(LEFT + AISLE_COL * CELL_W, TOP, CELL_W, cabin.rows * CELL_H);

  for (let row = 0; row < cabin.rows; row++) {
    ctx.fillStyle = palette.label;
    ctx.textAlign = "right";
    ctx.fillText(String(row + 1), LEFT - 8, cellCenter(row, 0)[1]);
    for (let col = 0; col < NUM_COLS; col++) {
      if (!hasSeat(cabin, row, col)) continue;
      ctx.fillStyle = seatFill(row, col);
      ctx.beginPath();
      ctx.roundRect(LEFT + col * CELL_W + 4, TOP + row * CELL_H + 3, CELL_W - 8, CELL_H - 6, palette.seatCornerRadius);
      ctx.fill();
    }
  }
}

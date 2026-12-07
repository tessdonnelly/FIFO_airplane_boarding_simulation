import { useEffect, useRef } from "react";
import { AISLE_COL } from "../sim/passenger";
import { FIRST_ECONOMY_ROW, NUM_COLS, NUM_ROWS } from "../sim/plane";
import type { PassengerState, PlaneSnapshot } from "../sim/run";

const CELL_W = 32;
const CELL_H = 22;
const LEFT = 34;
const TOP = 26;
const RADIUS = 8;
const COLUMN_LETTERS = ["A", "B", "C", "", "D", "E", "F"];

// The colors the 2013 animation used.
const PASSENGER_COLOR: Record<PassengerState, string> = {
  walking: "#111111",
  "stepping-out": "#e03131",
  seated: "#2b8a3e",
};

export const SEAT_MAP_WIDTH = LEFT + NUM_COLS * CELL_W + 8;
export const SEAT_MAP_HEIGHT = TOP + NUM_ROWS * CELL_H + 8;

/** First class has no window seats, so rows 0-2 skip columns A and F. */
function hasSeat(row: number, col: number): boolean {
  if (col === AISLE_COL) return false;
  return row >= FIRST_ECONOMY_ROW || (col !== 0 && col !== NUM_COLS - 1);
}

function cellCenter(row: number, col: number): [number, number] {
  return [LEFT + col * CELL_W + CELL_W / 2, TOP + row * CELL_H + CELL_H / 2];
}

function draw(ctx: CanvasRenderingContext2D, snapshot: PlaneSnapshot): void {
  ctx.clearRect(0, 0, SEAT_MAP_WIDTH, SEAT_MAP_HEIGHT);

  ctx.font = "11px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#868e96";
  COLUMN_LETTERS.forEach((letter, col) => ctx.fillText(letter, cellCenter(0, col)[0], TOP / 2));

  // Aisle strip, then the seats and row numbers.
  ctx.fillStyle = "#f1f3f5";
  ctx.fillRect(LEFT + AISLE_COL * CELL_W, TOP, CELL_W, NUM_ROWS * CELL_H);
  for (let row = 0; row < NUM_ROWS; row++) {
    ctx.fillStyle = "#868e96";
    ctx.textAlign = "right";
    ctx.fillText(String(row + 1), LEFT - 8, cellCenter(row, 0)[1]);
    for (let col = 0; col < NUM_COLS; col++) {
      if (!hasSeat(row, col)) continue;
      ctx.fillStyle = "#dee2e6";
      ctx.fillRect(LEFT + col * CELL_W + 4, TOP + row * CELL_H + 3, CELL_W - 8, CELL_H - 6);
    }
  }

  for (const passenger of snapshot.passengers) {
    const [x, y] = cellCenter(passenger.row, passenger.col);
    ctx.fillStyle = PASSENGER_COLOR[passenger.state];
    ctx.beginPath();
    ctx.arc(x, y, RADIUS, 0, Math.PI * 2);
    ctx.fill();
    if (passenger.hasBag) {
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(x, y, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/** The plane from above, nose at the top, with each boarded passenger drawn in their current cell. */
export function SeatMap({ snapshot }: { snapshot: PlaneSnapshot }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    // Back the canvas with real device pixels so it stays sharp on high-density screens.
    const scale = window.devicePixelRatio || 1;
    canvas.width = SEAT_MAP_WIDTH * scale;
    canvas.height = SEAT_MAP_HEIGHT * scale;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    draw(ctx, snapshot);
  }, [snapshot]);

  return (
    <canvas
      ref={canvasRef}
      className="seat-map"
      style={{ width: SEAT_MAP_WIDTH, height: SEAT_MAP_HEIGHT }}
      role="img"
      aria-label={`Seat map: ${snapshot.seated} of 150 passengers seated`}
    />
  );
}

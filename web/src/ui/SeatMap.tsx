import { useCallback } from "react";
import { type Cabin, seatCount } from "../sim/cabin";
import type { PassengerState, PlaneSnapshot } from "../sim/run";
import { useCanvasPalette } from "./era";
import { PlaneCanvas } from "./PlaneCanvas";
import { cellCenter, drawPlaneFrame } from "./seatLayout";

const RADIUS = 8;

/** The palette entry that colors a passenger in each state. */
const PASSENGER_COLOR: Record<PassengerState, "walking" | "steppingOut" | "seated"> = {
  walking: "walking",
  "stepping-out": "steppingOut",
  seated: "seated",
};

/** The plane from above, nose at the top, with each boarded passenger drawn in their current cell. */
export function SeatMap({ cabin, snapshot }: { cabin: Cabin; snapshot: PlaneSnapshot }) {
  const palette = useCanvasPalette();

  const draw = useCallback(
    (ctx: CanvasRenderingContext2D) => {
      drawPlaneFrame(ctx, cabin, () => palette.emptySeat, palette);
      for (const passenger of snapshot.passengers) {
        const [x, y] = cellCenter(passenger.row, passenger.col);
        ctx.fillStyle = palette[PASSENGER_COLOR[passenger.state]];
        ctx.beginPath();
        ctx.arc(x, y, RADIUS, 0, Math.PI * 2);
        ctx.fill();
        if (passenger.hasBag) {
          ctx.fillStyle = palette.bag;
          ctx.beginPath();
          ctx.arc(x, y, 3.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    },
    [cabin, snapshot, palette],
  );

  return (
    <PlaneCanvas
      cabin={cabin}
      draw={draw}
      label={`Seat map: ${snapshot.seated} of ${seatCount(cabin)} passengers seated`}
    />
  );
}

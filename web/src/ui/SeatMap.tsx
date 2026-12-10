import { useCallback } from "react";
import { NUM_SEATS } from "../sim/plane";
import type { PassengerState, PlaneSnapshot } from "../sim/run";
import { PlaneCanvas } from "./PlaneCanvas";
import { cellCenter, drawPlaneFrame, EMPTY_SEAT } from "./seatLayout";

const RADIUS = 8;

// The colors the 2013 animation used.
const PASSENGER_COLOR: Record<PassengerState, string> = {
  walking: "#111111",
  "stepping-out": "#e03131",
  seated: "#2b8a3e",
};

/** The plane from above, nose at the top, with each boarded passenger drawn in their current cell. */
export function SeatMap({ snapshot }: { snapshot: PlaneSnapshot }) {
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D) => {
      drawPlaneFrame(ctx, () => EMPTY_SEAT);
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
    },
    [snapshot],
  );

  return <PlaneCanvas draw={draw} label={`Seat map: ${snapshot.seated} of ${NUM_SEATS} passengers seated`} />;
}

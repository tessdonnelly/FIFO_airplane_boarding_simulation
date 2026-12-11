import { useCallback, useMemo } from "react";
import { boardingPlan, FIRST_CLASS_PLAN_GROUP } from "../sim/boardingPlan";
import { type Cabin, NUM_COLS } from "../sim/cabin";
import type { PlaneSnapshot } from "../sim/run";
import { rampColor } from "./colorRamp";
import { useCanvasPalette } from "./era";
import { PlaneCanvas } from "./PlaneCanvas";
import { cellCenter, drawPlaneFrame } from "./seatLayout";

interface OrderMapProps {
  cabin: Cabin;
  strategyId: number;
  snapshot: PlaneSnapshot;
}

/** The boarding plan: every seat colored by when its group boards, with a dot on seats already taken. */
export function OrderMap({ cabin, strategyId, snapshot }: OrderMapProps) {
  const plan = useMemo(() => boardingPlan(strategyId, cabin), [strategyId, cabin]);
  const palette = useCanvasPalette();

  const draw = useCallback(
    (ctx: CanvasRenderingContext2D) => {
      const seatFill = (row: number, col: number) => {
        const group = plan.groupOfSeat.get(row * NUM_COLS + col);
        if (group === undefined) return palette.emptySeat;
        if (group === FIRST_CLASS_PLAN_GROUP) return palette.firstClass;
        return rampColor(plan.groupCount === 1 ? 0.5 : group / (plan.groupCount - 1), palette.rampStops);
      };
      drawPlaneFrame(ctx, cabin, seatFill, palette);
      for (const passenger of snapshot.passengers) {
        if (passenger.state !== "seated") continue;
        const [x, y] = cellCenter(passenger.row, passenger.col);
        ctx.fillStyle = palette.taken;
        ctx.strokeStyle = palette.takenRing;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(x, y, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    },
    [cabin, plan, snapshot, palette],
  );

  return (
    <PlaneCanvas cabin={cabin} draw={draw} label="Boarding plan: seats colored from first group to last group" />
  );
}

/** Color key for the boarding plan map; lives apart from the map so it can sit beside it, not under it. */
export function OrderLegend({ cabin, strategyId }: { cabin: Cabin; strategyId: number }) {
  const plan = useMemo(() => boardingPlan(strategyId, cabin), [strategyId, cabin]);
  const gradient = `linear-gradient(to right, ${useCanvasPalette().rampStops.join(", ")})`;

  return (
    <div className="order-legend">
      <div className="ramp" style={{ background: gradient }} />
      <div className="ramp-labels">
        <span>Boards first</span>
        <span>Boards last</span>
      </div>
      <p className="hint">
        {plan.groupCount === 1
          ? "One group: everyone boards in random order."
          : `${plan.groupCount} groups. Seats of one color board in random order.`}{" "}
        Gray is first class, which always goes first. A dark dot marks a seat that is taken.
      </p>
    </div>
  );
}

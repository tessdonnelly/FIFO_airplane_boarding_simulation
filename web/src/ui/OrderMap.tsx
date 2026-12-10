import { useCallback, useMemo } from "react";
import { boardingPlan, FIRST_CLASS_PLAN_GROUP } from "../sim/boardingPlan";
import { NUM_COLS } from "../sim/plane";
import type { PlaneSnapshot } from "../sim/run";
import { rampColor, RAMP_STOPS } from "./colorRamp";
import { PlaneCanvas } from "./PlaneCanvas";
import { cellCenter, drawPlaneFrame, EMPTY_SEAT } from "./seatLayout";

const FIRST_CLASS_COLOR = "#adb5bd";

interface OrderMapProps {
  strategyId: number;
  snapshot: PlaneSnapshot;
}

/** The boarding plan: every seat colored by when its group boards, with a dot on seats already taken. */
export function OrderMap({ strategyId, snapshot }: OrderMapProps) {
  const plan = useMemo(() => boardingPlan(strategyId), [strategyId]);

  const draw = useCallback(
    (ctx: CanvasRenderingContext2D) => {
      drawPlaneFrame(ctx, (row, col) => {
        const group = plan.groupOfSeat.get(row * NUM_COLS + col);
        if (group === undefined) return EMPTY_SEAT;
        if (group === FIRST_CLASS_PLAN_GROUP) return FIRST_CLASS_COLOR;
        return rampColor(plan.groupCount === 1 ? 0.5 : group / (plan.groupCount - 1));
      });
      for (const passenger of snapshot.passengers) {
        if (passenger.state !== "seated") continue;
        const [x, y] = cellCenter(passenger.row, passenger.col);
        ctx.fillStyle = "#212529";
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(x, y, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    },
    [plan, snapshot],
  );

  return <PlaneCanvas draw={draw} label="Boarding plan: seats colored from first group to last group" />;
}

/** Color key for the boarding plan map; lives apart from the map so it can sit beside it, not under it. */
export function OrderLegend({ strategyId }: { strategyId: number }) {
  const plan = useMemo(() => boardingPlan(strategyId), [strategyId]);
  const gradient = `linear-gradient(to right, ${RAMP_STOPS.join(", ")})`;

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

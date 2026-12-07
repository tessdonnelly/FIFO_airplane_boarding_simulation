import { useEffect, useRef } from "react";
import { PLANE_HEIGHT, PLANE_WIDTH } from "./seatLayout";

interface PlaneCanvasProps {
  /** Memoize with useCallback: the canvas redraws whenever this function changes. */
  draw: (ctx: CanvasRenderingContext2D) => void;
  label: string;
}

/** A plane-sized canvas that stays sharp on high-density screens and redraws when `draw` changes. */
export function PlaneCanvas({ draw, label }: PlaneCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    // Back the canvas with real device pixels, then draw in CSS pixels.
    const scale = window.devicePixelRatio || 1;
    canvas.width = PLANE_WIDTH * scale;
    canvas.height = PLANE_HEIGHT * scale;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    draw(ctx);
  }, [draw]);

  return (
    <canvas
      ref={canvasRef}
      className="seat-map"
      style={{ width: PLANE_WIDTH, height: PLANE_HEIGHT }}
      role="img"
      aria-label={label}
    />
  );
}

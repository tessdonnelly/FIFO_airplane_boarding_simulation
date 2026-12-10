import { type CSSProperties, useEffect, useRef } from "react";
import type { Cabin } from "../sim/cabin";
import { PLANE_WIDTH, planeHeight } from "./seatLayout";

interface PlaneCanvasProps {
  cabin: Cabin;
  /** Memoize with useCallback: the canvas redraws whenever this function changes. */
  draw: (ctx: CanvasRenderingContext2D) => void;
  label: string;
}

/** A plane-sized canvas that stays sharp on high-density screens and redraws when `draw` changes. */
export function PlaneCanvas({ cabin, draw, label }: PlaneCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const height = planeHeight(cabin);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    // Back the canvas with real device pixels, then draw in CSS pixels.
    const scale = window.devicePixelRatio || 1;
    canvas.width = PLANE_WIDTH * scale;
    canvas.height = height * scale;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    draw(ctx);
  }, [draw, height]);

  // The displayed height comes from the stylesheet, which shrinks the plane to fit a short window instead of
  // pushing the readout off screen, and never shows it larger than it is drawn (--plane-drawn-h). The
  // drawing above is unaffected: only the CSS box scales.
  const style = { aspectRatio: `${PLANE_WIDTH} / ${height}`, "--plane-drawn-h": `${height}px` } as CSSProperties;

  return <canvas ref={canvasRef} className="seat-map" style={style} role="img" aria-label={label} />;
}

import { describe, expect, it } from "vitest";
import { rampColor } from "./colorRamp";
import { CANVAS_PALETTES } from "./era";

describe.each(Object.entries(CANVAS_PALETTES))("rampColor with the %s ramp", (_era, palette) => {
  const stops = palette.rampStops;

  it("starts and ends on the first and last stop", () => {
    expect(rampColor(0, stops)).toBe(stops[0]);
    expect(rampColor(1, stops)).toBe(stops[stops.length - 1]);
  });

  it("returns a hex color everywhere in between, and clamps outside 0..1", () => {
    for (let t = -0.5; t <= 1.5; t += 0.05) expect(rampColor(t, stops)).toMatch(/^#[0-9a-f]{6}$/);
    expect(rampColor(-3, stops)).toBe(rampColor(0, stops));
    expect(rampColor(3, stops)).toBe(rampColor(1, stops));
  });

  it("passes through an interior stop exactly", () => {
    expect(rampColor(0.5, stops)).toBe(stops[2]);
  });
});

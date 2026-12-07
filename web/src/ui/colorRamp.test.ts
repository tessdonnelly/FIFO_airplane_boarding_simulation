import { describe, expect, it } from "vitest";
import { rampColor, RAMP_STOPS } from "./colorRamp";

describe("rampColor", () => {
  it("starts and ends on the first and last stop", () => {
    expect(rampColor(0)).toBe(RAMP_STOPS[0]);
    expect(rampColor(1)).toBe(RAMP_STOPS[RAMP_STOPS.length - 1]);
  });

  it("returns a hex color everywhere in between, and clamps outside 0..1", () => {
    for (let t = -0.5; t <= 1.5; t += 0.05) expect(rampColor(t)).toMatch(/^#[0-9a-f]{6}$/);
    expect(rampColor(-3)).toBe(rampColor(0));
    expect(rampColor(3)).toBe(rampColor(1));
  });

  it("passes through an interior stop exactly", () => {
    expect(rampColor(0.5)).toBe(RAMP_STOPS[2]);
  });
});

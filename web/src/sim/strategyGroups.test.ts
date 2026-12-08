import { describe, expect, it } from "vitest";
import { STRATEGIES, STRATEGIES_IN_DISPLAY_ORDER, STRATEGY_GROUPS } from "./strategies";

describe("strategy groups", () => {
  it("list every strategy exactly once", () => {
    const listed = STRATEGY_GROUPS.flatMap((g) => g.ids).sort((a, b) => a - b);
    expect(listed).toEqual(STRATEGIES.map((s) => s.id).sort((a, b) => a - b));
    expect(STRATEGIES_IN_DISPLAY_ORDER).toHaveLength(STRATEGIES.length);
  });

  it("give every strategy a distinct label, so tables and pickers are unambiguous", () => {
    const labels = STRATEGIES.map((s) => s.label);
    expect(new Set(labels).size).toBe(labels.length);
  });

  it("lead with the eight methods in the 2013 report", () => {
    const report = STRATEGY_GROUPS[0]?.ids.map((id) => STRATEGIES.find((s) => s.id === id)?.label);
    expect(report).toEqual([
      "Back to Front",
      "Random",
      "Reverse Pyramid",
      "Modified Reverse Pyramid",
      "Blocks (Alternating)",
      "Blocks (Back to Front)",
      "Outside-In, 13 Zones",
      "Modified Steffen, 13 Zones",
    ]);
  });
});

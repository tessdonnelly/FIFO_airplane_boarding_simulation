import { describe, expect, it } from "vitest";
import { runOnce } from "./run";
import { findScenario, SCENARIOS, TYPICAL_SCENARIO } from "./scenarios";

/** Outside-In, 7 Zones: the method the report recommends. */
const STRATEGY_ID = 3;
const SEEDS = Array.from({ length: 30 }, (_, i) => i + 1);

function averageTicks(id: string): number {
  const scenario = findScenario(id);
  if (!scenario) throw new Error(`no scenario ${id}`);
  const ticks = SEEDS.map((seed) => runOnce({ strategyId: STRATEGY_ID, seed, ...scenario.options }));
  return ticks.reduce((a, b) => a + b, 0) / ticks.length;
}

describe("scenarios", () => {
  it("gives every scenario its own id", () => {
    expect(new Set(SCENARIOS.map((s) => s.id)).size).toBe(SCENARIOS.length);
  });

  it("leaves the typical flight exactly as a run with no options", () => {
    for (const seed of SEEDS) {
      expect(runOnce({ strategyId: STRATEGY_ID, seed, ...TYPICAL_SCENARIO.options })).toBe(
        runOnce({ strategyId: STRATEGY_ID, seed }),
      );
    }
  });

  it.each(SCENARIOS.map((s) => s.id))("boards the whole plane in the %s scenario", (id) => {
    expect(averageTicks(id)).toBeGreaterThan(0);
  });

  it("boards much faster with no carry-ons, as the report found", () => {
    // The report's drop is about 10 minutes; five is a floor loose enough for 30 runs.
    expect(averageTicks("typical") - averageTicks("no-bags")).toBeGreaterThan(5 * 60);
  });

  it("boards slower with mostly families than on a typical flight, as the report found", () => {
    expect(averageTicks("family")).toBeGreaterThan(averageTicks("typical"));
  });
});

import { expect, it } from "vitest";
import { runOnce } from "./run";
import { SCENARIOS } from "./scenarios";
import { STRATEGIES } from "./strategies";

const SEEDS = [1, 2, 3, 77, 2013];

/**
 * Pins the A320 model seed for seed: every method, five seeds, every passenger scenario. The recorded
 * boarding times were taken before the plane's dimensions became configurable, so any change to what the
 * model does for the 2013 plane, even one extra random draw, fails here. Update the snapshot only for a
 * deliberate change to the model.
 */
it("boards the 2013 A320 in exactly the recorded number of ticks", () => {
  const ticks: Record<string, number[]> = {};
  for (const scenario of SCENARIOS) {
    for (const strategy of STRATEGIES) {
      ticks[`${scenario.id} / ${strategy.id} ${strategy.label}`] = SEEDS.map((seed) =>
        runOnce({ strategyId: strategy.id, seed, ...scenario.options }),
      );
    }
  }
  expect(ticks).toMatchSnapshot();
});

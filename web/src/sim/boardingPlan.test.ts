import { describe, expect, it } from "vitest";
import { boardingPlan, FIRST_CLASS_PLAN_GROUP } from "./boardingPlan";
import { A320, seatCount } from "./cabin";
import { STRATEGIES } from "./strategies";

const NUM_SEATS = seatCount(A320);

describe("boardingPlan", () => {
  it.each(STRATEGIES.map((s) => s.id))("strategy %i assigns every seat to exactly one group", (id) => {
    const plan = boardingPlan(id);
    expect(plan.groupOfSeat.size).toBe(NUM_SEATS);

    const sizes = new Map<number, number>();
    for (const group of plan.groupOfSeat.values()) sizes.set(group, (sizes.get(group) ?? 0) + 1);

    expect(sizes.get(FIRST_CLASS_PLAN_GROUP)).toBe(12);
    for (let group = 0; group < plan.groupCount; group++) expect(sizes.get(group)).toBeGreaterThan(0);
    // First class plus one entry per strategy group, nothing else.
    expect(sizes.size).toBe(plan.groupCount + 1);
  });

  it("matches the strategy's own group sizes", () => {
    for (const strategy of STRATEGIES) {
      const plan = boardingPlan(strategy.id);
      const sizes = new Map<number, number>();
      for (const group of plan.groupOfSeat.values()) sizes.set(group, (sizes.get(group) ?? 0) + 1);
      strategy.groups.forEach((group, index) => expect(sizes.get(index)).toBe(group.count));
    }
  });
});

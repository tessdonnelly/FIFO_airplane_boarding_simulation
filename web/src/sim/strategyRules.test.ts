import { describe, expect, it } from "vitest";
import { A320, CABINS, economySeats, NUM_COLS, seatCount } from "./cabin";
import { FIRST_CLASS_GROUP, type SeatGroup, STRATEGIES } from "./strategies";
import { firstClassGroup, generateStrategies, strategiesFor } from "./strategyRules";

function seatKeys(group: SeatGroup): number[] {
  return group.branches.flatMap((b) => b.rows.flatMap((row) => b.cols.map((col) => row * NUM_COLS + col)));
}

describe("strategy rules", () => {
  // The check that the rules mean what the 2013 data means: same groups, same order, same counts.
  it.each(STRATEGIES.map((s) => [s.id, s.label] as const))(
    "rebuild the 2013 A320 data exactly for strategy %i (%s)",
    (id) => {
      const rebuilt = generateStrategies(A320).find((s) => s.id === id);
      expect(rebuilt).toEqual(STRATEGIES.find((s) => s.id === id));
    },
  );

  it("rebuild the 2013 first class group for the A320", () => {
    expect(firstClassGroup({ ...A320 })).toEqual(FIRST_CLASS_GROUP);
  });

  it("hand the A320 the 2013 data itself, not a rebuilt copy", () => {
    expect(strategiesFor(A320)).toBe(STRATEGIES);
  });

  describe.each(CABINS.map((cabin) => [cabin.label, cabin] as const))("on the %s", (_label, cabin) => {
    it("seat every economy passenger exactly once under every strategy", () => {
      for (const strategy of strategiesFor(cabin)) {
        const keys = strategy.groups.flatMap(seatKeys);
        expect(keys, strategy.label).toHaveLength(economySeats(cabin));
        expect(new Set(keys).size, strategy.label).toBe(economySeats(cabin));
        for (const key of keys) {
          const row = Math.floor(key / NUM_COLS);
          expect(row >= cabin.firstClassRows && row < cabin.rows, `${strategy.label} row ${row}`).toBe(true);
        }
      }
    });

    // The queue builder draws seats until a group has `count` distinct ones, so a count above the group's
    // seats would never finish.
    it("ask each group for exactly as many passengers as it has seats", () => {
      for (const strategy of strategiesFor(cabin)) {
        for (const group of strategy.groups) {
          expect(group.count, strategy.label).toBe(new Set(seatKeys(group)).size);
          expect(group.count, strategy.label).toBeGreaterThan(0);
        }
      }
    });

    it("fill first class and economy to the cabin's seat count", () => {
      expect(firstClassGroup(cabin).count + economySeats(cabin)).toBe(seatCount(cabin));
    });
  });
});

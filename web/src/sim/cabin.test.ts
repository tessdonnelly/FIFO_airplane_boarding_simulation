import { describe, expect, it } from "vitest";
import { A320, CABINS, economySeats, findCabin, firstClassSeats, seatCount } from "./cabin";
import { createPlane, runOnce } from "./run";
import { SCENARIOS } from "./scenarios";
import { STRATEGIES } from "./strategies";

function cabin(id: string) {
  const found = findCabin(id);
  if (!found) throw new Error(`no cabin ${id}`);
  return found;
}

describe("cabins", () => {
  it("keeps the 2013 A320 at the report's numbers", () => {
    expect(A320).toMatchObject({ rows: 26, firstClassRows: 3, bagCapacity: 75, bagsSlowerAt: 50 });
    expect(firstClassSeats(A320)).toBe(12);
    expect(economySeats(A320)).toBe(138);
    expect(seatCount(A320)).toBe(150);
    expect(findCabin("a320")).toBe(A320);
  });

  it("seats each plane as its layout says", () => {
    expect(seatCount(cabin("a319"))).toBe(128);
    expect(seatCount(cabin("b738"))).toBe(172);
    // 190 on the real plane; the model needs whole rows of six.
    expect(seatCount(cabin("a321"))).toBe(188);
  });

  it("lists the planes smallest first, each with its own id", () => {
    const counts = CABINS.map(seatCount);
    expect(counts).toEqual([...counts].sort((a, b) => a - b));
    expect(new Set(CABINS.map((c) => c.id)).size).toBe(CABINS.length);
  });

  describe.each(CABINS.map((c) => [c.label, c] as const))("boarding the %s", (_label, plane) => {
    it("gives every seat one passenger, first class at the front of the queue", () => {
      for (const strategy of STRATEGIES) {
        const { passengers } = createPlane({ strategyId: strategy.id, seed: 11, cabin: plane });
        expect(passengers, strategy.label).toHaveLength(seatCount(plane));
        expect(new Set(passengers.map((p) => `${p.seatRow},${p.seatCol}`)).size, strategy.label).toBe(seatCount(plane));
        const front = passengers.slice(0, firstClassSeats(plane));
        expect(front.every((p) => p.seatRow < plane.firstClassRows), strategy.label).toBe(true);
        expect(passengers.every((p) => p.seatRow < plane.rows), strategy.label).toBe(true);
      }
    });

    it("seats everyone under every boarding method", () => {
      for (const strategy of STRATEGIES) {
        expect(runOnce({ strategyId: strategy.id, seed: 5, cabin: plane }), strategy.label).toBeGreaterThan(0);
      }
    });

    it("seats everyone in every passenger scenario", () => {
      for (const scenario of SCENARIOS) {
        expect(runOnce({ strategyId: 3, seed: 9, cabin: plane, ...scenario.options }), scenario.label).toBeGreaterThan(0);
      }
    });
  });

  it("takes longer to board a bigger plane", () => {
    const seeds = Array.from({ length: 20 }, (_, i) => i + 1);
    const average = (id: string) =>
      seeds.reduce((sum, seed) => sum + runOnce({ strategyId: 1, seed, cabin: cabin(id) }), 0) / seeds.length;
    const [a319, a320, b738, a321] = ["a319", "a320", "b738", "a321"].map(average) as [number, number, number, number];
    expect(a319).toBeLessThan(a320);
    expect(a320).toBeLessThan(b738);
    expect(b738).toBeLessThan(a321);
  });
});

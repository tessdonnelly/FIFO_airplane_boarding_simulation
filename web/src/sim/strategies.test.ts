import { describe, expect, it } from "vitest";
import javaOrder from "../../baseline/java-strategy-order.json";
import { buildStrategyQueue } from "./boardingQueue";
import { A320, firstClassSeats } from "./cabin";
import { createRng } from "./rng";
import { getStrategy } from "./strategies";

const NUM_FIRST_CLASS = firstClassSeats(A320);

const RUNS = 4000;
/** Wide enough that ~2,600 seat comparisons almost never trip it by chance, narrow enough to catch a wrong group. */
const MAX_Z = 5;

interface SeatStats {
  mean: number;
  sd: number;
}

/** Average boarding position of every seat over many seeded queues. */
function measureSeatOrder(strategyId: number): Map<string, SeatStats> {
  const sum = new Map<string, number>();
  const sumSq = new Map<string, number>();
  for (let run = 1; run <= RUNS; run++) {
    const queue = buildStrategyQueue(strategyId, createRng(run));
    queue.forEach((p, index) => {
      if (index < NUM_FIRST_CLASS) return;
      const key = `${p.seatRow},${p.seatCol}`;
      const rank = index - NUM_FIRST_CLASS;
      sum.set(key, (sum.get(key) ?? 0) + rank);
      sumSq.set(key, (sumSq.get(key) ?? 0) + rank * rank);
    });
  }
  const stats = new Map<string, SeatStats>();
  for (const [key, total] of sum) {
    const mean = total / RUNS;
    stats.set(key, { mean, sd: Math.sqrt(Math.max(0, sumSq.get(key)! / RUNS - mean * mean)) });
  }
  return stats;
}

describe("strategy order matches the 2013 Java", () => {
  it.each(javaOrder.strategies)("$name (strategy $method)", (java) => {
    expect(java.problems).toBe(0);
    const ts = measureSeatOrder(getStrategy(java.method).id);
    expect(ts.size).toBe(java.seats.length);

    for (const [row, col, javaMean, javaSd] of java.seats as [number, number, number, number][]) {
      const mine = ts.get(`${row},${col}`);
      expect(mine, `seat ${row},${col} missing from the port`).toBeDefined();
      const standardError = Math.sqrt((javaSd ** 2 + mine!.sd ** 2) / javaOrder.runsPerStrategy);
      const diff = Math.abs(mine!.mean - javaMean);
      // A seat with no spread is fully determined, so it must match exactly.
      if (standardError === 0) expect(diff).toBeLessThan(1e-9);
      else expect(diff / standardError, `seat ${row},${col} average position`).toBeLessThan(MAX_Z);
      // The spread catches order bias a matching average could hide.
      expect(Math.abs(mine!.sd - javaSd), `seat ${row},${col} spread`).toBeLessThan(Math.max(0.1 * javaSd, 0.3));
    }
  });
});

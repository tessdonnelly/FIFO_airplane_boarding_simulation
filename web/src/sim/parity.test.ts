import { describe, expect, it } from "vitest";
import javaBaseline from "../../baseline/java-baseline.json";
import { BUSINESS_GROUP_MIX, FAMILY_GROUP_MIX } from "./plane";
import { runOnce, type RunOptions } from "./run";

const RUNS = 2000;
/** Wide enough that 31 comparisons almost never trip it by chance, narrow enough to catch a real difference. */
const MAX_Z = 4.5;

type Cell = (typeof javaBaseline.cells)[number];

const VARIANT_OPTIONS: Record<string, Partial<RunOptions>> = {
  DEFAULT: {},
  BUSINESS: { groupMix: BUSINESS_GROUP_MIX },
  FAMILY: { groupMix: FAMILY_GROUP_MIX },
  NO_BAGS: { bags: false },
  NO_BAGS_FIRST: { noBagsFirst: true },
};

function measure(cell: Cell): { mean: number; sd: number } {
  const options = VARIANT_OPTIONS[cell.variant];
  if (!options) throw new Error(`unknown variant ${cell.variant}`);
  const ticks = Array.from({ length: RUNS }, (_, i) =>
    runOnce({ strategyId: cell.method, seed: 1000 * cell.method + i + 1, ...options }),
  );
  const mean = ticks.reduce((a, b) => a + b, 0) / RUNS;
  const variance = ticks.reduce((a, t) => a + (t - mean) ** 2, 0) / (RUNS - 1);
  return { mean, sd: Math.sqrt(variance) };
}

const defaultMeans = new Map<number, number>();

describe("boarding times match the 2013 Java", () => {
  it.each(javaBaseline.cells)("strategy $method, $variant", (java) => {
    expect(java.capped).toBe(0);
    const mine = measure(java);
    if (java.variant === "DEFAULT") defaultMeans.set(java.method, mine.mean);

    const standardError = Math.sqrt(java.sdTicks ** 2 / java.runs + mine.sd ** 2 / RUNS);
    expect(Math.abs(mine.mean - java.meanTicks) / standardError, "mean boarding time").toBeLessThan(MAX_Z);
    expect(Math.abs(mine.sd / java.sdTicks - 1), "spread of boarding times").toBeLessThan(0.1);
  });

  it("ranks the strategies the way the Java does", () => {
    const javaDefaults = javaBaseline.cells.filter((c) => c.variant === "DEFAULT");
    expect(defaultMeans.size).toBe(javaDefaults.length);
    const rank = (values: number[]) => {
      const order = values.map((v, i) => [v, i] as const).sort((a, b) => a[0] - b[0]);
      const ranks = new Array<number>(values.length);
      order.forEach(([, original], position) => (ranks[original] = position));
      return ranks;
    };
    const javaRanks = rank(javaDefaults.map((c) => c.meanTicks));
    const myRanks = rank(javaDefaults.map((c) => defaultMeans.get(c.method)!));
    const n = javaRanks.length;
    const sumSqDiff = javaRanks.reduce((acc, r, i) => acc + (r - myRanks[i]!) ** 2, 0);
    const spearman = 1 - (6 * sumSqDiff) / (n * (n * n - 1));
    expect(spearman).toBeGreaterThan(0.97);
  });
});

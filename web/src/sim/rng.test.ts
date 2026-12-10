import { describe, expect, it } from "vitest";
import { clampSeed, createRng, MAX_SEED } from "./rng";

function sample(count: number, draw: () => number): { mean: number; sd: number } {
  let sum = 0;
  let sumSq = 0;
  for (let i = 0; i < count; i++) {
    const x = draw();
    sum += x;
    sumSq += x * x;
  }
  const mean = sum / count;
  return { mean, sd: Math.sqrt(sumSq / count - mean * mean) };
}

describe("clampSeed", () => {
  it("leaves ordinary seeds alone", () => {
    expect(clampSeed(0)).toBe(0);
    expect(clampSeed(42)).toBe(42);
    expect(clampSeed(MAX_SEED)).toBe(MAX_SEED);
  });

  it("brings out-of-range and unusable values into range", () => {
    expect(clampSeed(1e20)).toBe(MAX_SEED);
    expect(clampSeed(-5)).toBe(0);
    expect(clampSeed(12.9)).toBe(12);
    expect(clampSeed(Number.NaN)).toBe(0);
    expect(clampSeed(Number.POSITIVE_INFINITY)).toBe(0);
  });

  it("keeps a run of consecutive seeds distinct, which a huge unclamped seed does not", () => {
    expect(1e20 + 1).toBe(1e20);
    const start = clampSeed(1e20);
    const streams = new Set(Array.from({ length: 50 }, (_, i) => createRng(start + i).next()));
    expect(streams.size).toBe(50);
  });
});

describe("createRng", () => {
  it("repeats the same sequence for the same seed", () => {
    const a = createRng(42);
    const b = createRng(42);
    expect(Array.from({ length: 20 }, () => a.next())).toEqual(Array.from({ length: 20 }, () => b.next()));
  });

  it("gives different sequences for different seeds", () => {
    expect(createRng(1).next()).not.toBe(createRng(2).next());
  });

  it("draws uniform floats in [0, 1)", () => {
    const rng = createRng(7);
    const { mean } = sample(100_000, rng.next);
    expect(mean).toBeGreaterThan(0.49);
    expect(mean).toBeLessThan(0.51);
    for (let i = 0; i < 1000; i++) {
      const x = rng.next();
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThan(1);
    }
  });

  it("draws every integer in [0, n) about equally often", () => {
    const rng = createRng(11);
    const n = 7;
    const counts = new Array<number>(n).fill(0);
    const draws = 70_000;
    for (let i = 0; i < draws; i++) counts[rng.nextInt(n)]! += 1;
    for (const count of counts) expect(Math.abs(count - draws / n)).toBeLessThan(400);
  });

  it("draws a standard normal", () => {
    const rng = createRng(13);
    const { mean, sd } = sample(200_000, rng.nextGaussian);
    expect(Math.abs(mean)).toBeLessThan(0.01);
    expect(Math.abs(sd - 1)).toBeLessThan(0.01);
  });
});

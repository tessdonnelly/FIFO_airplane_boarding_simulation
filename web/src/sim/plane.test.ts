import { describe, expect, it } from "vitest";
import { buildBoardingQueue } from "./boardingQueue";
import { A320, firstClassSeats, seatCount } from "./cabin";
import { Plane } from "./plane";
import { createRng } from "./rng";
import { createPlane, runOnce } from "./run";
import { STRATEGIES } from "./strategies";

const NUM_SEATS = seatCount(A320);
const NUM_FIRST_CLASS = firstClassSeats(A320);

const ids = STRATEGIES.map((s) => s.id);

describe("boarding queue", () => {
  it.each(ids)("strategy %i seats every passenger in a distinct seat, first class first", (id) => {
    for (let seed = 1; seed <= 20; seed++) {
      const queue = buildBoardingQueue(id, createRng(seed));
      expect(queue).toHaveLength(NUM_SEATS);
      expect(new Set(queue.map((p) => `${p.seatRow},${p.seatCol}`)).size).toBe(NUM_SEATS);
      expect(queue.filter((p) => p.seatRow < 3)).toHaveLength(NUM_FIRST_CLASS);
      // Pulls only move people forward; first class is never displaced.
      expect(queue.slice(0, NUM_FIRST_CLASS).every((p) => p.seatRow < 3)).toBe(true);
    }
  });

  it("is reproducible for a seed", () => {
    const a = buildBoardingQueue(4, createRng(99)).map((p) => `${p.seatRow},${p.seatCol}`);
    const b = buildBoardingQueue(4, createRng(99)).map((p) => `${p.seatRow},${p.seatCol}`);
    expect(a).toEqual(b);
  });
});

describe("travel groups and bags", () => {
  it("keeps every group together in the queue", () => {
    const plane = createPlane({ strategyId: 4, seed: 5 });
    const positionOf = new Map(plane.passengers.map((p, i) => [p, i]));
    for (const p of plane.passengers) {
      const indexes = (p.group ?? [p]).map((m) => positionOf.get(m)!);
      expect(Math.max(...indexes) - Math.min(...indexes)).toBe(indexes.length - 1);
    }
  });

  it("rejects a group mix that cannot fill the last seats instead of looping forever", () => {
    // Only groups of four: 138 economy seats leave two that no group fits.
    const onlyFours = [0, 0, 0, 1000, 1000, 1000];
    expect(() => createPlane({ strategyId: 1, seed: 1, groupMix: onlyFours })).toThrow(/cannot fill the last 2/);
  });

  it("rejects a group mix that leaves some rolls without a group size", () => {
    expect(() => createPlane({ strategyId: 1, seed: 1, groupMix: [500, 900] })).toThrow(/cover every roll/);
  });

  it("accepts a mix whose groups divide the economy seats evenly", () => {
    // Only groups of six: 138 = 23 x 6.
    const plane = createPlane({ strategyId: 1, seed: 1, groupMix: [0, 0, 0, 0, 0, 1000] });
    expect(plane.passengers).toHaveLength(NUM_SEATS);
    expect(plane.passengers.slice(NUM_FIRST_CLASS).every((p) => p.groupSize === 6)).toBe(true);
  });

  it("gives only some passengers a bag", () => {
    const withBags = createPlane({ strategyId: 1, seed: 3 }).passengers.filter((p) => p.bag).length;
    expect(withBags).toBeGreaterThan(40);
    expect(withBags).toBeLessThan(NUM_SEATS);
    expect(createPlane({ strategyId: 1, seed: 3, bags: false }).passengers.some((p) => p.bag)).toBe(false);
  });

  it("requires groups before bags", () => {
    const plane = new Plane(buildBoardingQueue(1, createRng(1)), createRng(1));
    expect(() => plane.getBags()).toThrow(/arrangeGroups/);
  });
});

describe("a boarding run", () => {
  it.each(ids)("strategy %i seats all 150 passengers in their own seats", (id) => {
    for (let seed = 1; seed <= 3; seed++) {
      const plane = createPlane({ strategyId: id, seed });
      while (!plane.isBoarded()) plane.iterate();
      expect(plane.numSeated).toBe(NUM_SEATS);
      expect(plane.numBoarded).toBe(NUM_SEATS);
      for (const p of plane.passengers) expect([p.row, p.col]).toEqual([p.seatRow, p.seatCol]);
    }
  });

  it("keeps the running seated count equal to a full recount on every tick", () => {
    for (const id of [0, 4, 10, 17]) {
      const plane = createPlane({ strategyId: id, seed: 8 });
      while (!plane.isBoarded()) {
        plane.iterate();
        expect(plane.numSeated).toBe(plane.countSeatedByScan());
      }
    }
  });

  // The 2013 model does NOT keep passenger coordinates unique: a move advances the coordinates before the
  // grid checks it is legal, so two dots can share a cell (the original Java does this in every run).
  // What does hold, in the Java and here, is that the grid's own bookkeeping stays consistent.
  it("keeps every cell's occupied flag in step with whether it holds a passenger", () => {
    for (const id of [0, 4, 10]) {
      const plane = createPlane({ strategyId: id, seed: 21 });
      while (!plane.isBoarded()) {
        plane.iterate();
        for (const row of plane.positions) {
          for (const cell of row) expect(cell.occupied).toBe(cell.p !== null);
        }
      }
    }
  });

  it("is reproducible for a seed", () => {
    expect(runOnce({ strategyId: 7, seed: 123 })).toBe(runOnce({ strategyId: 7, seed: 123 }));
  });

  it("boards faster without bags", () => {
    const mean = (bags: boolean) =>
      Array.from({ length: 30 }, (_, i) => runOnce({ strategyId: 1, seed: i + 1, bags })).reduce((a, b) => a + b) / 30;
    expect(mean(false)).toBeLessThan(mean(true));
  });
});

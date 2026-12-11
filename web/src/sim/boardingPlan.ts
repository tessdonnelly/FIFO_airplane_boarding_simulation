import { A320, type Cabin, NUM_COLS } from "./cabin";
import { firstClassGroup, strategyFor } from "./strategyRules";

/** Group index given to first class, which boards ahead of every strategy group. */
export const FIRST_CLASS_PLAN_GROUP = -1;

export interface BoardingPlan {
  /** Number of strategy groups, not counting first class. */
  readonly groupCount: number;
  /** Group of each seat, keyed by `row * NUM_COLS + col`. Group 0 boards first. */
  readonly groupOfSeat: ReadonlyMap<number, number>;
}

/** Which group each seat belongs to under a strategy: the plan, before randomness and priority pulls. */
export function boardingPlan(strategyId: number, cabin: Cabin = A320): BoardingPlan {
  const groupOfSeat = new Map<number, number>();
  const assign = (groupIndex: number, group: { branches: readonly { rows: readonly number[]; cols: readonly number[] }[] }) => {
    for (const branch of group.branches) {
      for (const row of branch.rows) {
        for (const col of branch.cols) groupOfSeat.set(row * NUM_COLS + col, groupIndex);
      }
    }
  };

  assign(FIRST_CLASS_PLAN_GROUP, firstClassGroup(cabin));
  const { groups } = strategyFor(cabin, strategyId);
  groups.forEach((group, index) => assign(index, group));
  return { groupCount: groups.length, groupOfSeat };
}

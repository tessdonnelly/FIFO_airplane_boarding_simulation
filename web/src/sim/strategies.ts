/**
 * The 19 boarding strategies from the 2013 simulation, as data.
 *
 * Each strategy is an ordered list of groups. A group fills `count` queue
 * positions by repeating: pick one branch (all branches equally likely), pick a
 * column and a row uniformly inside it, and retry if that seat is already taken
 * in the group. The 2013 code did this with one copy-pasted loop per group
 * (BoardingMethod.java, about 4,000 lines).
 *
 * Branches are NOT weighted by their seat count. A branch with fewer seats is
 * hit more often per seat, so its seats tend to board earlier inside the group.
 * The pyramid strategies depend on this, so do not "simplify" it to a shuffle.
 *
 * Extracted from BoardingMethod.java and checked against the Java by
 * strategies.test.ts (per-seat average boarding position).
 */

export interface SeatBranch {
  readonly cols: readonly number[];
  readonly rows: readonly number[];
}

export interface SeatGroup {
  readonly count: number;
  readonly branches: readonly SeatBranch[];
}

export interface Strategy {
  /** The numeric id the 2013 code used (BoardingMethod's constructor argument). */
  readonly id: number;
  readonly label: string;
  readonly groups: readonly SeatGroup[];
}

/** Inclusive range of row numbers, optionally stepping over rows. */
const R = (from: number, to: number, step = 1): number[] =>
  Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, k) => from + k * step);

/** Every economy seat column: A, B, C, D, E, F (column 3 is the aisle). */
const ECON = [0, 1, 2, 4, 5, 6];

/** First class: rows 0-2, seats B, C, D, E. Always boards before every strategy. */
export const FIRST_CLASS_GROUP: SeatGroup = {
  count: 12,
  branches: [{ cols: [1, 2, 4, 5], rows: [0, 1, 2] }],
};

export const STRATEGIES: readonly Strategy[] = [
  {
    id: 0,
    label: "Back to Front",
    // One group per row from the back, six distinct columns in random order.
    groups: Array.from({ length: 23 }, (_, k) => ({
      count: 6,
      branches: [{ cols: ECON, rows: [25 - k] }],
    })),
  },
  {
    id: 1,
    label: "Random",
    groups: [
      { count: 138, branches: [{ cols: ECON, rows: R(3, 25) }] },
    ],
  },
  {
    id: 2,
    label: "Outside-In, 4 Zones",
    groups: [
      {
        count: 46,
        branches: [
          { cols: [0], rows: R(3, 25) },
          { cols: [6], rows: R(3, 25) },
        ],
      },
      {
        count: 46,
        branches: [
          { cols: [1], rows: R(3, 25) },
          { cols: [5], rows: R(3, 25) },
        ],
      },
      {
        count: 46,
        branches: [
          { cols: [2], rows: R(3, 25) },
          { cols: [4], rows: R(3, 25) },
        ],
      },
    ],
  },
  {
    id: 3,
    label: "Outside-In, 7 Zones (recommended in the report)",
    groups: [
      { count: 23, branches: [{ cols: [0], rows: R(3, 25) }] },
      { count: 23, branches: [{ cols: [6], rows: R(3, 25) }] },
      { count: 23, branches: [{ cols: [1], rows: R(3, 25) }] },
      { count: 23, branches: [{ cols: [5], rows: R(3, 25) }] },
      { count: 23, branches: [{ cols: [2], rows: R(3, 25) }] },
      { count: 23, branches: [{ cols: [4], rows: R(3, 25) }] },
    ],
  },
  {
    id: 4,
    label: "Outside-In, 25 Zones",
    groups: [
      { count: 6, branches: [{ cols: [6], rows: R(20, 25) }] },
      { count: 6, branches: [{ cols: [6], rows: R(14, 19) }] },
      { count: 6, branches: [{ cols: [6], rows: R(8, 13) }] },
      { count: 5, branches: [{ cols: [6], rows: R(3, 7) }] },
      { count: 6, branches: [{ cols: [0], rows: R(20, 25) }] },
      { count: 6, branches: [{ cols: [0], rows: R(14, 19) }] },
      { count: 6, branches: [{ cols: [0], rows: R(8, 13) }] },
      { count: 5, branches: [{ cols: [0], rows: R(3, 7) }] },
      { count: 6, branches: [{ cols: [5], rows: R(20, 25) }] },
      { count: 6, branches: [{ cols: [5], rows: R(14, 19) }] },
      { count: 6, branches: [{ cols: [5], rows: R(8, 13) }] },
      { count: 5, branches: [{ cols: [5], rows: R(3, 7) }] },
      { count: 6, branches: [{ cols: [1], rows: R(20, 25) }] },
      { count: 6, branches: [{ cols: [1], rows: R(14, 19) }] },
      { count: 6, branches: [{ cols: [1], rows: R(8, 13) }] },
      { count: 5, branches: [{ cols: [1], rows: R(3, 7) }] },
      { count: 6, branches: [{ cols: [4], rows: R(20, 25) }] },
      { count: 6, branches: [{ cols: [4], rows: R(14, 19) }] },
      { count: 6, branches: [{ cols: [4], rows: R(8, 13) }] },
      { count: 5, branches: [{ cols: [4], rows: R(3, 7) }] },
      { count: 6, branches: [{ cols: [2], rows: R(20, 25) }] },
      { count: 6, branches: [{ cols: [2], rows: R(14, 19) }] },
      { count: 6, branches: [{ cols: [2], rows: R(8, 13) }] },
      { count: 5, branches: [{ cols: [2], rows: R(3, 7) }] },
    ],
  },
  {
    id: 5,
    label: "Outside-In, 13 Zones",
    groups: [
      { count: 12, branches: [{ cols: [6], rows: R(14, 25) }] },
      { count: 11, branches: [{ cols: [6], rows: R(3, 13) }] },
      { count: 12, branches: [{ cols: [0], rows: R(14, 25) }] },
      { count: 11, branches: [{ cols: [0], rows: R(3, 13) }] },
      { count: 12, branches: [{ cols: [5], rows: R(14, 25) }] },
      { count: 11, branches: [{ cols: [5], rows: R(3, 13) }] },
      { count: 12, branches: [{ cols: [1], rows: R(14, 25) }] },
      { count: 11, branches: [{ cols: [1], rows: R(3, 13) }] },
      { count: 12, branches: [{ cols: [4], rows: R(14, 25) }] },
      { count: 11, branches: [{ cols: [4], rows: R(3, 13) }] },
      { count: 12, branches: [{ cols: [2], rows: R(14, 25) }] },
      { count: 11, branches: [{ cols: [2], rows: R(3, 13) }] },
    ],
  },
  {
    id: 6,
    label: "Blocks (Back to Front)",
    groups: [
      { count: 36, branches: [{ cols: ECON, rows: R(20, 25) }] },
      { count: 36, branches: [{ cols: ECON, rows: R(14, 19) }] },
      { count: 36, branches: [{ cols: ECON, rows: R(8, 13) }] },
      { count: 30, branches: [{ cols: ECON, rows: R(3, 7) }] },
    ],
  },
  {
    id: 7,
    label: "Back-to-Front Blocks, 5 Small",
    groups: [
      { count: 30, branches: [{ cols: ECON, rows: R(21, 25) }] },
      { count: 30, branches: [{ cols: ECON, rows: R(16, 20) }] },
      { count: 30, branches: [{ cols: ECON, rows: R(11, 15) }] },
      { count: 24, branches: [{ cols: ECON, rows: R(7, 10) }] },
      { count: 24, branches: [{ cols: ECON, rows: R(3, 6) }] },
    ],
  },
  {
    id: 8,
    label: "Blocks (Alternating)",
    groups: [
      { count: 42, branches: [{ cols: ECON, rows: R(19, 25) }] },
      { count: 48, branches: [{ cols: ECON, rows: R(3, 10) }] },
      { count: 48, branches: [{ cols: ECON, rows: R(11, 18) }] },
    ],
  },
  {
    id: 9,
    label: "Alternating Blocks, 5 Small",
    groups: [
      { count: 30, branches: [{ cols: ECON, rows: R(21, 25) }] },
      { count: 24, branches: [{ cols: ECON, rows: R(3, 6) }] },
      { count: 30, branches: [{ cols: ECON, rows: R(16, 20) }] },
      { count: 24, branches: [{ cols: ECON, rows: R(7, 10) }] },
      { count: 30, branches: [{ cols: ECON, rows: R(11, 15) }] },
    ],
  },
  {
    id: 10,
    label: "Reverse Pyramid",
    groups: [
      {
        count: 16,
        branches: [
          { cols: [0], rows: R(18, 25) },
          { cols: [6], rows: R(18, 25) },
        ],
      },
      {
        count: 32,
        branches: [
          { cols: [0], rows: R(10, 17) },
          { cols: [1], rows: R(18, 25) },
          { cols: [6], rows: R(10, 17) },
          { cols: [5], rows: R(18, 25) },
        ],
      },
      {
        count: 30,
        branches: [
          { cols: [0], rows: R(3, 9) },
          { cols: [1], rows: R(10, 17) },
          { cols: [6], rows: R(3, 9) },
          { cols: [5], rows: R(10, 17) },
        ],
      },
      {
        count: 40,
        branches: [
          { cols: [1], rows: R(3, 9) },
          { cols: [2], rows: R(13, 25) },
          { cols: [5], rows: R(3, 9) },
          { cols: [4], rows: R(13, 25) },
        ],
      },
      {
        count: 20,
        branches: [
          { cols: [2], rows: R(3, 12) },
          { cols: [4], rows: R(3, 12) },
        ],
      },
    ],
  },
  {
    id: 11,
    label: "Modified Reverse Pyramid",
    groups: [
      {
        count: 38,
        branches: [
          { cols: [0], rows: R(18, 25) },
          { cols: [1], rows: R(20, 25) },
          { cols: [2], rows: R(21, 25) },
          { cols: [4], rows: R(21, 25) },
          { cols: [5], rows: R(20, 25) },
          { cols: [6], rows: R(18, 25) },
        ],
      },
      {
        count: 48,
        branches: [
          { cols: [0], rows: R(10, 17) },
          { cols: [1], rows: R(12, 19) },
          { cols: [2], rows: R(13, 20) },
          { cols: [4], rows: R(13, 20) },
          { cols: [5], rows: R(12, 19) },
          { cols: [6], rows: R(10, 17) },
        ],
      },
      {
        count: 52,
        branches: [
          { cols: [0], rows: R(3, 9) },
          { cols: [1], rows: R(3, 11) },
          { cols: [2], rows: R(3, 12) },
          { cols: [4], rows: R(3, 12) },
          { cols: [5], rows: R(3, 11) },
          { cols: [6], rows: R(3, 9) },
        ],
      },
    ],
  },
  {
    id: 12,
    label: "Modified Reverse Pyramid, Small",
    groups: [
      {
        count: 20,
        branches: [
          { cols: [0], rows: R(21, 25) },
          { cols: [1], rows: R(23, 25) },
          { cols: [2], rows: R(24, 25) },
          { cols: [4], rows: R(24, 25) },
          { cols: [5], rows: R(23, 25) },
          { cols: [6], rows: R(21, 25) },
        ],
      },
      {
        count: 30,
        branches: [
          { cols: [0], rows: R(16, 20) },
          { cols: [1], rows: R(18, 22) },
          { cols: [2], rows: R(19, 23) },
          { cols: [4], rows: R(19, 23) },
          { cols: [5], rows: R(18, 22) },
          { cols: [6], rows: R(16, 20) },
        ],
      },
      {
        count: 30,
        branches: [
          { cols: [0], rows: R(11, 15) },
          { cols: [1], rows: R(13, 17) },
          { cols: [2], rows: R(14, 18) },
          { cols: [4], rows: R(14, 18) },
          { cols: [5], rows: R(13, 17) },
          { cols: [6], rows: R(11, 15) },
        ],
      },
      {
        count: 24,
        branches: [
          { cols: [0], rows: R(7, 10) },
          { cols: [1], rows: R(9, 12) },
          { cols: [2], rows: R(10, 13) },
          { cols: [4], rows: R(10, 13) },
          { cols: [5], rows: R(9, 12) },
          { cols: [6], rows: R(7, 10) },
        ],
      },
      {
        count: 34,
        branches: [
          { cols: [0], rows: R(3, 6) },
          { cols: [1], rows: R(3, 8) },
          { cols: [2], rows: R(3, 9) },
          { cols: [4], rows: R(3, 9) },
          { cols: [5], rows: R(3, 8) },
          { cols: [6], rows: R(3, 6) },
        ],
      },
    ],
  },
  {
    id: 13,
    label: "Steffen, 13 Rows",
    groups: [
      { count: 12, branches: [{ cols: [6], rows: R(3, 25, 2) }] },
      { count: 11, branches: [{ cols: [6], rows: R(4, 24, 2) }] },
      { count: 12, branches: [{ cols: [0], rows: R(3, 25, 2) }] },
      { count: 11, branches: [{ cols: [0], rows: R(4, 24, 2) }] },
      { count: 12, branches: [{ cols: [5], rows: R(3, 25, 2) }] },
      { count: 11, branches: [{ cols: [5], rows: R(4, 24, 2) }] },
      { count: 12, branches: [{ cols: [1], rows: R(3, 25, 2) }] },
      { count: 11, branches: [{ cols: [1], rows: R(4, 24, 2) }] },
      { count: 12, branches: [{ cols: [4], rows: R(3, 25, 2) }] },
      { count: 11, branches: [{ cols: [4], rows: R(4, 24, 2) }] },
      { count: 12, branches: [{ cols: [2], rows: R(3, 25, 2) }] },
      { count: 11, branches: [{ cols: [2], rows: R(4, 24, 2) }] },
    ],
  },
  {
    id: 14,
    label: "Steffen, 25 Rows",
    groups: [
      { count: 6, branches: [{ cols: [6], rows: R(15, 25, 2) }] },
      { count: 6, branches: [{ cols: [6], rows: R(3, 13, 2) }] },
      { count: 6, branches: [{ cols: [6], rows: R(14, 24, 2) }] },
      { count: 5, branches: [{ cols: [6], rows: R(4, 12, 2) }] },
      { count: 6, branches: [{ cols: [0], rows: R(15, 25, 2) }] },
      { count: 6, branches: [{ cols: [0], rows: R(3, 13, 2) }] },
      { count: 6, branches: [{ cols: [0], rows: R(14, 24, 2) }] },
      { count: 5, branches: [{ cols: [0], rows: R(4, 12, 2) }] },
      { count: 6, branches: [{ cols: [5], rows: R(15, 25, 2) }] },
      { count: 6, branches: [{ cols: [5], rows: R(3, 13, 2) }] },
      { count: 6, branches: [{ cols: [5], rows: R(14, 24, 2) }] },
      { count: 5, branches: [{ cols: [5], rows: R(4, 12, 2) }] },
      { count: 6, branches: [{ cols: [1], rows: R(15, 25, 2) }] },
      { count: 6, branches: [{ cols: [1], rows: R(3, 13, 2) }] },
      { count: 6, branches: [{ cols: [1], rows: R(14, 24, 2) }] },
      { count: 5, branches: [{ cols: [1], rows: R(4, 12, 2) }] },
      { count: 6, branches: [{ cols: [4], rows: R(15, 25, 2) }] },
      { count: 6, branches: [{ cols: [4], rows: R(3, 13, 2) }] },
      { count: 6, branches: [{ cols: [4], rows: R(14, 24, 2) }] },
      { count: 5, branches: [{ cols: [4], rows: R(4, 12, 2) }] },
      { count: 6, branches: [{ cols: [2], rows: R(15, 25, 2) }] },
      { count: 6, branches: [{ cols: [2], rows: R(3, 13, 2) }] },
      { count: 6, branches: [{ cols: [2], rows: R(14, 24, 2) }] },
      { count: 5, branches: [{ cols: [2], rows: R(4, 12, 2) }] },
    ],
  },
  {
    id: 15,
    label: "Modified Steffen, 13 Zones",
    groups: [
      { count: 12, branches: [{ cols: [6], rows: R(3, 25, 2) }] },
      { count: 11, branches: [{ cols: [0], rows: R(4, 24, 2) }] },
      { count: 11, branches: [{ cols: [6], rows: R(4, 24, 2) }] },
      { count: 12, branches: [{ cols: [0], rows: R(3, 25, 2) }] },
      { count: 12, branches: [{ cols: [5], rows: R(3, 25, 2) }] },
      { count: 11, branches: [{ cols: [1], rows: R(4, 24, 2) }] },
      { count: 11, branches: [{ cols: [5], rows: R(4, 24, 2) }] },
      { count: 12, branches: [{ cols: [1], rows: R(3, 25, 2) }] },
      { count: 12, branches: [{ cols: [4], rows: R(3, 25, 2) }] },
      { count: 11, branches: [{ cols: [2], rows: R(4, 24, 2) }] },
      { count: 11, branches: [{ cols: [4], rows: R(4, 24, 2) }] },
      { count: 12, branches: [{ cols: [2], rows: R(3, 25, 2) }] },
    ],
  },
  {
    id: 16,
    label: "Steffen, 25 Rows Alternating",
    groups: [
      { count: 6, branches: [{ cols: [6], rows: R(15, 25, 2) }] },
      { count: 6, branches: [{ cols: [6], rows: R(3, 13, 2) }] },
      { count: 6, branches: [{ cols: [0], rows: R(15, 25, 2) }] },
      { count: 6, branches: [{ cols: [0], rows: R(3, 13, 2) }] },
      { count: 6, branches: [{ cols: [6], rows: R(14, 24, 2) }] },
      { count: 5, branches: [{ cols: [6], rows: R(4, 12, 2) }] },
      { count: 6, branches: [{ cols: [0], rows: R(14, 24, 2) }] },
      { count: 5, branches: [{ cols: [0], rows: R(4, 12, 2) }] },
      { count: 6, branches: [{ cols: [5], rows: R(15, 25, 2) }] },
      { count: 6, branches: [{ cols: [5], rows: R(3, 13, 2) }] },
      { count: 6, branches: [{ cols: [1], rows: R(15, 25, 2) }] },
      { count: 6, branches: [{ cols: [1], rows: R(3, 13, 2) }] },
      { count: 6, branches: [{ cols: [5], rows: R(14, 24, 2) }] },
      { count: 5, branches: [{ cols: [5], rows: R(4, 12, 2) }] },
      { count: 6, branches: [{ cols: [1], rows: R(14, 24, 2) }] },
      { count: 5, branches: [{ cols: [1], rows: R(4, 12, 2) }] },
      { count: 6, branches: [{ cols: [4], rows: R(15, 25, 2) }] },
      { count: 6, branches: [{ cols: [4], rows: R(3, 13, 2) }] },
      { count: 6, branches: [{ cols: [2], rows: R(15, 25, 2) }] },
      { count: 6, branches: [{ cols: [2], rows: R(3, 13, 2) }] },
      { count: 6, branches: [{ cols: [4], rows: R(14, 24, 2) }] },
      { count: 5, branches: [{ cols: [4], rows: R(4, 12, 2) }] },
      { count: 6, branches: [{ cols: [2], rows: R(14, 24, 2) }] },
      { count: 5, branches: [{ cols: [2], rows: R(4, 12, 2) }] },
    ],
  },
  {
    id: 17,
    label: "Steffen, 7 Groups",
    groups: [
      {
        count: 23,
        branches: [
          { cols: [6], rows: R(3, 25, 2) },
          { cols: [0], rows: R(4, 24, 2) },
        ],
      },
      {
        count: 23,
        branches: [
          { cols: [0], rows: R(3, 25, 2) },
          { cols: [6], rows: R(4, 24, 2) },
        ],
      },
      {
        count: 23,
        branches: [
          { cols: [5], rows: R(3, 25, 2) },
          { cols: [1], rows: R(4, 24, 2) },
        ],
      },
      {
        count: 23,
        branches: [
          { cols: [1], rows: R(3, 25, 2) },
          { cols: [5], rows: R(4, 24, 2) },
        ],
      },
      {
        count: 23,
        branches: [
          { cols: [4], rows: R(3, 25, 2) },
          { cols: [2], rows: R(4, 24, 2) },
        ],
      },
      {
        count: 23,
        branches: [
          { cols: [2], rows: R(3, 25, 2) },
          { cols: [4], rows: R(4, 24, 2) },
        ],
      },
    ],
  },
  {
    id: 18,
    label: "Outside-In, 19 Zones",
    groups: [
      { count: 8, branches: [{ cols: [6], rows: R(18, 25) }] },
      { count: 8, branches: [{ cols: [6], rows: R(10, 17) }] },
      { count: 7, branches: [{ cols: [6], rows: R(3, 9) }] },
      { count: 8, branches: [{ cols: [0], rows: R(18, 25) }] },
      { count: 8, branches: [{ cols: [0], rows: R(10, 17) }] },
      { count: 7, branches: [{ cols: [0], rows: R(3, 9) }] },
      { count: 8, branches: [{ cols: [5], rows: R(18, 25) }] },
      { count: 8, branches: [{ cols: [5], rows: R(10, 17) }] },
      { count: 7, branches: [{ cols: [5], rows: R(3, 9) }] },
      { count: 8, branches: [{ cols: [1], rows: R(18, 25) }] },
      { count: 8, branches: [{ cols: [1], rows: R(10, 17) }] },
      { count: 7, branches: [{ cols: [1], rows: R(3, 9) }] },
      { count: 8, branches: [{ cols: [4], rows: R(18, 25) }] },
      { count: 8, branches: [{ cols: [4], rows: R(10, 17) }] },
      { count: 7, branches: [{ cols: [4], rows: R(3, 9) }] },
      { count: 8, branches: [{ cols: [2], rows: R(18, 25) }] },
      { count: 8, branches: [{ cols: [2], rows: R(10, 17) }] },
      { count: 7, branches: [{ cols: [2], rows: R(3, 9) }] },
    ],
  },
];

export function getStrategy(id: number): Strategy {
  const strategy = STRATEGIES.find((s) => s.id === id);
  if (!strategy) throw new RangeError(`unknown boarding strategy ${id}`);
  return strategy;
}

export interface StrategyGroup {
  readonly title: string;
  readonly ids: readonly number[];
}

/**
 * How the pickers present the strategies: the 2013 report's own methods first, then variants.
 * Ids 7, 9, 12, 13, 14, 16 and 17 are not in the report. Id 16 is probably its "Modified Steffen,
 * 25 zones" (Table 4.2), but id 14 fits the published time equally well, so it keeps a descriptive label.
 */
export const STRATEGY_GROUPS: readonly StrategyGroup[] = [
  { title: "Methods in the 2013 report", ids: [0, 1, 10, 11, 8, 6, 5, 15] },
  { title: "More Outside-In zone counts (report Table 4.3)", ids: [2, 3, 18, 4] },
  { title: "Other variants explored", ids: [7, 9, 12, 13, 14, 16, 17] },
];

/** Strategies in the order the pickers list them. */
export const STRATEGIES_IN_DISPLAY_ORDER: readonly Strategy[] = STRATEGY_GROUPS.flatMap((group) =>
  group.ids.map(getStrategy),
);

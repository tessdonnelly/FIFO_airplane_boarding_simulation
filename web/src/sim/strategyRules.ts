/**
 * The boarding strategies as rules that work for any cabin.
 *
 * strategies.ts holds the 2013 strategies as literal A320 data, transcribed from the Java. Each rule here
 * says the same thing in terms of a cabin's rows, so it can be applied to other planes. The rules are not
 * from the 2013 work: they are read off the A320 data, and strategyRules.test.ts holds them to it by
 * requiring that every rule, given the A320, rebuilds the 2013 data exactly.
 */
import { A320, type Cabin, economyRows, FIRST_CLASS_SEATS_PER_ROW } from "./cabin";
import { FIRST_CLASS_GROUP, type SeatBranch, type SeatGroup, STRATEGIES, type Strategy } from "./strategies";
import { at } from "./util";

/** Seat columns. Column 3 is the aisle. */
const WINDOW_L = 0;
const MIDDLE_L = 1;
const AISLE_L = 2;
const AISLE_R = 4;
const MIDDLE_R = 5;
const WINDOW_R = 6;
const ECONOMY_COLS = [WINDOW_L, MIDDLE_L, AISLE_L, AISLE_R, MIDDLE_R, WINDOW_R];
/** Window, middle, aisle; right side before left. The order most Outside-In and Steffen variants use. */
const OUTSIDE_IN_COLS = [WINDOW_R, WINDOW_L, MIDDLE_R, MIDDLE_L, AISLE_R, AISLE_L];
/** The same columns as right-and-left pairs. */
const OUTSIDE_IN_PAIRS = [
  [WINDOW_R, WINDOW_L],
  [MIDDLE_R, MIDDLE_L],
  [AISLE_R, AISLE_L],
] as const;

/** How many rows farther back the middle and aisle seats start their blocks in the pyramid strategies. */
const PYRAMID_MIDDLE_SHIFT = 2;
const PYRAMID_AISLE_SHIFT = 3;

type Rows = readonly number[];

function range(from: number, to: number, step = 1): number[] {
  const rows: number[] = [];
  for (let row = from; row <= to; row += step) rows.push(row);
  return rows;
}

function firstEconomyRow(cabin: Cabin): number {
  return cabin.firstClassRows;
}

function lastRow(cabin: Cabin): number {
  return cabin.rows - 1;
}

function allEconomyRows(cabin: Cabin): number[] {
  return range(firstEconomyRow(cabin), lastRow(cabin));
}

/**
 * Economy rows cut into `parts` consecutive blocks, listed from the back of the plane. When the rows do not
 * divide evenly, the spare rows go one each to the blocks nearest `spareTo`.
 */
function blocksFromBack(cabin: Cabin, parts: number, spareTo: "back" | "front" = "back"): number[][] {
  const total = economyRows(cabin);
  const base = Math.floor(total / parts);
  const spare = total % parts;
  const blocks: number[][] = [];
  let end = lastRow(cabin);
  for (let i = 0; i < parts; i++) {
    const getsSpare = spareTo === "back" ? i < spare : i >= parts - spare;
    const size = base + (getsSpare ? 1 : 0);
    blocks.push(range(end - size + 1, end));
    end -= size;
  }
  return blocks;
}

/** `blocks` with every boundary moved `shift` rows toward the back: the rearmost block shrinks, the frontmost grows. */
function shiftedBack(cabin: Cabin, blocks: readonly Rows[], shift: number): number[][] {
  return blocks.map((block, i) => {
    const from = i === blocks.length - 1 ? firstEconomyRow(cabin) : at(block, 0) + shift;
    const to = i === 0 ? lastRow(cabin) : at(at(blocks, i - 1), 0) + shift - 1;
    return range(from, to);
  });
}

/** Back, front, next from the back, next from the front, and so on toward the middle. */
function alternating<T>(fromBack: readonly T[]): T[] {
  const order: T[] = [];
  for (let back = 0, front = fromBack.length - 1; back <= front; back++, front--) {
    order.push(at(fromBack, back));
    if (front !== back) order.push(at(fromBack, front));
  }
  return order;
}

/** Every other economy row: the set that starts at the first economy row, and the set between them. */
function alternateRows(cabin: Cabin): { starting: number[]; between: number[] } {
  const first = firstEconomyRow(cabin);
  return { starting: range(first, lastRow(cabin), 2), between: range(first + 1, lastRow(cabin), 2) };
}

/** A row set as its back half then its front half; the back half takes the spare row. */
function halvesFromBack(rows: Rows): [number[], number[]] {
  const frontSize = Math.floor(rows.length / 2);
  return [rows.slice(frontSize), rows.slice(0, frontSize)];
}

const seats = (col: number, rows: Rows): SeatBranch => ({ cols: [col], rows });

/** One group holding every seat of its branches. Branches in one group must not share a seat. */
function group(...branches: SeatBranch[]): SeatGroup {
  return { count: branches.reduce((sum, b) => sum + b.cols.length * b.rows.length, 0), branches };
}

/** Each column in turn, back block first. */
function outsideInBlocks(cabin: Cabin, parts: number): SeatGroup[] {
  const blocks = blocksFromBack(cabin, parts);
  return OUTSIDE_IN_COLS.flatMap((col) => blocks.map((rows) => group(seats(col, rows))));
}

function wholeRowBlocks(blocks: readonly Rows[]): SeatGroup[] {
  return blocks.map((rows) => group({ cols: ECONOMY_COLS, rows }));
}

/** Window seats lead, with middle and aisle seats following a few rows farther back in each block. */
function staggeredPyramid(cabin: Cabin, parts: number): SeatGroup[] {
  const windows = blocksFromBack(cabin, parts);
  const middles = shiftedBack(cabin, windows, PYRAMID_MIDDLE_SHIFT);
  const aisles = shiftedBack(cabin, windows, PYRAMID_AISLE_SHIFT);
  return windows.map((window, i) => {
    const middle = at(middles, i);
    const aisle = at(aisles, i);
    return group(
      seats(WINDOW_L, window),
      seats(MIDDLE_L, middle),
      seats(AISLE_L, aisle),
      seats(AISLE_R, aisle),
      seats(MIDDLE_R, middle),
      seats(WINDOW_R, window),
    );
  });
}

function reversePyramid(cabin: Cabin): SeatGroup[] {
  const [back, mid, front] = blocksFromBack(cabin, 3) as [number[], number[], number[]];
  const aisleSplit = at(mid, 0) + PYRAMID_AISLE_SHIFT;
  const aisleBack = range(aisleSplit, lastRow(cabin));
  const aisleFront = range(firstEconomyRow(cabin), aisleSplit - 1);
  return [
    group(seats(WINDOW_L, back), seats(WINDOW_R, back)),
    group(seats(WINDOW_L, mid), seats(MIDDLE_L, back), seats(WINDOW_R, mid), seats(MIDDLE_R, back)),
    group(seats(WINDOW_L, front), seats(MIDDLE_L, mid), seats(WINDOW_R, front), seats(MIDDLE_R, mid)),
    group(seats(MIDDLE_L, front), seats(AISLE_L, aisleBack), seats(MIDDLE_R, front), seats(AISLE_R, aisleBack)),
    group(seats(AISLE_L, aisleFront), seats(AISLE_R, aisleFront)),
  ];
}

/** Keyed by the 2013 strategy id. */
const RULES: Readonly<Record<number, (cabin: Cabin) => SeatGroup[]>> = {
  // Back to Front: one row at a time from the back.
  0: (cabin) => allEconomyRows(cabin).reverse().map((row) => group({ cols: ECONOMY_COLS, rows: [row] })),
  // Random: everyone in one group.
  1: (cabin) => [group({ cols: ECONOMY_COLS, rows: allEconomyRows(cabin) })],
  // Outside-In, 4 Zones: both windows, both middles, both aisles.
  2: (cabin) => {
    const rows = allEconomyRows(cabin);
    return [
      group(seats(WINDOW_L, rows), seats(WINDOW_R, rows)),
      group(seats(MIDDLE_L, rows), seats(MIDDLE_R, rows)),
      group(seats(AISLE_L, rows), seats(AISLE_R, rows)),
    ];
  },
  // Outside-In, 7 Zones: one column at a time, left side before right.
  3: (cabin) => {
    const rows = allEconomyRows(cabin);
    return [WINDOW_L, WINDOW_R, MIDDLE_L, MIDDLE_R, AISLE_L, AISLE_R].map((col) => group(seats(col, rows)));
  },
  4: (cabin) => outsideInBlocks(cabin, 4),
  5: (cabin) => outsideInBlocks(cabin, 2),
  6: (cabin) => wholeRowBlocks(blocksFromBack(cabin, 4)),
  7: (cabin) => wholeRowBlocks(blocksFromBack(cabin, 5)),
  8: (cabin) => wholeRowBlocks(alternating(blocksFromBack(cabin, 3, "front"))),
  9: (cabin) => wholeRowBlocks(alternating(blocksFromBack(cabin, 5))),
  10: reversePyramid,
  11: (cabin) => staggeredPyramid(cabin, 3),
  12: (cabin) => staggeredPyramid(cabin, 5),
  // Steffen, 13 Rows: each column takes every other row, then the rows between.
  13: (cabin) => {
    const { starting, between } = alternateRows(cabin);
    return OUTSIDE_IN_COLS.flatMap((col) => [group(seats(col, starting)), group(seats(col, between))]);
  },
  // Steffen, 25 Rows: the same, with each row set split into a back half and a front half.
  14: (cabin) => {
    const { starting, between } = alternateRows(cabin);
    const quarters = [...halvesFromBack(starting), ...halvesFromBack(between)];
    return OUTSIDE_IN_COLS.flatMap((col) => quarters.map((rows) => group(seats(col, rows))));
  },
  // Modified Steffen, 13 Zones: the two sides trade row sets, so neighbors across the aisle are a row apart.
  15: (cabin) => {
    const { starting, between } = alternateRows(cabin);
    return OUTSIDE_IN_PAIRS.flatMap(([right, left]) => [
      group(seats(right, starting)),
      group(seats(left, between)),
      group(seats(right, between)),
      group(seats(left, starting)),
    ]);
  },
  // Steffen, 25 Rows Alternating: both sides finish one row set before either starts the other.
  16: (cabin) => {
    const { starting, between } = alternateRows(cabin);
    return OUTSIDE_IN_PAIRS.flatMap(([right, left]) =>
      [starting, between].flatMap((rowSet) =>
        [right, left].flatMap((col) => halvesFromBack(rowSet).map((rows) => group(seats(col, rows)))),
      ),
    );
  },
  // Steffen, 7 Groups: one side's row set boards with the other side's rows between.
  17: (cabin) => {
    const { starting, between } = alternateRows(cabin);
    return OUTSIDE_IN_PAIRS.flatMap(([right, left]) => [
      group(seats(right, starting), seats(left, between)),
      group(seats(left, starting), seats(right, between)),
    ]);
  },
  18: (cabin) => outsideInBlocks(cabin, 3),
};

/** First class: every first class row, seats B, C, D and E. Always boards before every strategy. */
export function firstClassGroup(cabin: Cabin): SeatGroup {
  if (cabin === A320) return FIRST_CLASS_GROUP;
  return {
    count: cabin.firstClassRows * FIRST_CLASS_SEATS_PER_ROW,
    branches: [{ cols: [MIDDLE_L, AISLE_L, AISLE_R, MIDDLE_R], rows: range(0, cabin.firstClassRows - 1) }],
  };
}

/** Every 2013 strategy rebuilt from its rule for `cabin`, in the same order as STRATEGIES. */
export function generateStrategies(cabin: Cabin): Strategy[] {
  return STRATEGIES.map(({ id, label }) => {
    const rule = RULES[id];
    if (!rule) throw new RangeError(`no rule for boarding strategy ${id}`);
    return { id, label, groups: rule(cabin) };
  });
}

const generated = new Map<string, readonly Strategy[]>();

/** The strategies for a cabin: the 2013 data itself for the A320, the rules applied for any other plane. */
export function strategiesFor(cabin: Cabin): readonly Strategy[] {
  if (cabin === A320) return STRATEGIES;
  let strategies = generated.get(cabin.id);
  if (!strategies) {
    strategies = generateStrategies(cabin);
    generated.set(cabin.id, strategies);
  }
  return strategies;
}

export function strategyFor(cabin: Cabin, id: number): Strategy {
  const strategy = strategiesFor(cabin).find((s) => s.id === id);
  if (!strategy) throw new RangeError(`unknown boarding strategy ${id}`);
  return strategy;
}

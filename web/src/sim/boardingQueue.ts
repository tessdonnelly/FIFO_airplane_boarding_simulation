import { A320, type Cabin, firstClassSeats, NUM_COLS, seatCount } from "./cabin";
import { Passenger } from "./passenger";
import type { Rng } from "./rng";
import type { SeatGroup } from "./strategies";
import { firstClassGroup, strategyFor } from "./strategyRules";
import { at } from "./util";

/** [value, cumulative threshold]: the first threshold the roll falls below wins; no match gives 0. */
type Table = readonly (readonly [number, number])[];

const PRIORITY_COUNT: Table = [
  [0, 125], [3, 398], [6, 636], [8, 778], [11, 865], [14, 918], [17, 946],
  [19, 968], [22, 982], [25, 990], [28, 994], [30, 998], [33, 1000],
];
const DISABLED_COUNT: Table = [
  [0, 738], [1, 848], [2, 914], [3, 953], [4, 975], [5, 988], [6, 993], [7, 996], [8, 998], [9, 1000],
];
const MILITARY_COUNT: Table = [
  [0, 279], [1, 618], [2, 790], [3, 886], [4, 939], [5, 969],
  [6, 982], [7, 991], [8, 994], [9, 998], [10, 999], [11, 1000],
];

/**
 * The boarding queue for one flight: first class, then the strategy's groups,
 * then priority, disabled and military passengers moved to the front.
 */
export function buildBoardingQueue(strategyId: number, rng: Rng, cabin: Cabin = A320): Passenger[] {
  let queue = buildStrategyQueue(strategyId, rng, cabin);
  const firstClass = firstClassSeats(cabin);
  const seats = seatCount(cabin);

  // faithful to 2013: the roll runs 0..1000 but the top threshold is 1000, so a roll of exactly 1000
  // matches nothing and the count stays 0 (priority and military only; disabled rolls 0..999).
  const priority = lookup(rng.nextInt(1001), PRIORITY_COUNT);
  queue = pullToFront(queue, firstClass, priority, seats, rng);
  const disabled = lookup(rng.nextInt(1000), DISABLED_COUNT);
  queue = pullToFront(queue, firstClass + priority, disabled, seats, rng);
  const military = lookup(rng.nextInt(1001), MILITARY_COUNT);
  queue = pullToFront(queue, firstClass + priority + disabled, military, seats, rng);
  return queue;
}

/** First class followed by the strategy's own order, before any passenger is pulled forward. */
export function buildStrategyQueue(strategyId: number, rng: Rng, cabin: Cabin = A320): Passenger[] {
  const queue: Passenger[] = [];
  fillGroup(queue, firstClassGroup(cabin), rng);
  for (const group of strategyFor(cabin, strategyId).groups) fillGroup(queue, group, rng);
  return queue;
}

/** Appends `group.count` passengers, drawing seats until each is distinct within the group. */
function fillGroup(queue: Passenger[], group: SeatGroup, rng: Rng): void {
  const taken = new Set<number>();
  while (taken.size < group.count) {
    const branch =
      group.branches.length === 1
        ? at(group.branches, 0)
        : at(group.branches, rng.nextInt(group.branches.length));
    const col = at(branch.cols, rng.nextInt(branch.cols.length));
    const row = at(branch.rows, rng.nextInt(branch.rows.length));
    const seatKey = row * NUM_COLS + col;
    if (taken.has(seatKey)) continue;
    taken.add(seatKey);
    queue.push(new Passenger(row, col));
  }
}

/** Moves `count` randomly chosen passengers up to just behind the first `fixed` slots of a `seats`-long queue. */
function pullToFront(queue: Passenger[], fixed: number, count: number, seats: number, rng: Rng): Passenger[] {
  const remaining: (Passenger | null)[] = [...queue];
  const result = queue.slice(0, fixed);
  for (let pulled = 0; pulled < count; ) {
    const index = rng.nextInt(seats - fixed) + fixed;
    const chosen = remaining[index];
    if (chosen) {
      result.push(chosen);
      remaining[index] = null;
      pulled++;
    }
  }
  for (let index = fixed; index < seats; index++) {
    const rest = remaining[index];
    if (rest) result.push(rest);
  }
  return result;
}

function lookup(roll: number, table: Table): number {
  for (const [value, below] of table) {
    if (roll < below) return value;
  }
  return 0;
}

/** Grid columns in every cabin: seats A, B, C, the aisle, then D, E, F. */
export const NUM_COLS = 7;
export const SEATS_PER_ROW = 6;
/** First class has no window seats in this model: B, C, D and E only. */
export const FIRST_CLASS_SEATS_PER_ROW = 4;

/** A single-aisle cabin boarded through one front door: first class rows at the front, economy behind. */
export interface Cabin {
  readonly id: string;
  readonly label: string;
  /** Where the layout comes from, and anything about it that is an assumption. */
  readonly source: string;
  /** Every row, first class included. */
  readonly rows: number;
  readonly firstClassRows: number;
  /** Carry-ons the bins hold; once this many bag carriers have come up, the next ones wait at the door. */
  readonly bagCapacity: number;
  /** The bag count at which stowing slows down for everyone still waiting. */
  readonly bagsSlowerAt: number;
}

export function firstClassSeats(cabin: Cabin): number {
  return cabin.firstClassRows * FIRST_CLASS_SEATS_PER_ROW;
}

export function economyRows(cabin: Cabin): number {
  return cabin.rows - cabin.firstClassRows;
}

export function economySeats(cabin: Cabin): number {
  return economyRows(cabin) * SEATS_PER_ROW;
}

export function seatCount(cabin: Cabin): number {
  return firstClassSeats(cabin) + economySeats(cabin);
}

/** The plane the 2013 model was built for (report Table 3.4). Its numbers are the report's own. */
export const A320: Cabin = {
  id: "a320",
  label: "Airbus A320",
  source: "The plane the 2013 model was built for.",
  rows: 26,
  firstClassRows: 3,
  bagCapacity: 75,
  bagsSlowerAt: 50,
};

/**
 * A cabin with the A320's proportions for bags: bins hold one bag per two seats, and stowing slows at two
 * thirds full. Only the A320's own figures are sourced; for every other plane these two are an assumption.
 */
function cabinLike(id: string, label: string, source: string, firstClassRows: number, economyRowCount: number): Cabin {
  const rows = firstClassRows + economyRowCount;
  const seats = firstClassRows * FIRST_CLASS_SEATS_PER_ROW + economyRowCount * SEATS_PER_ROW;
  const bagCapacity = Math.round(seats / 2);
  return { id, label, source, rows, firstClassRows, bagCapacity, bagsSlowerAt: Math.round((bagCapacity * 2) / 3) };
}

/** Planes offered in 2026, smallest first. Seat counts follow American Airlines' published layouts. */
export const CABINS: readonly Cabin[] = [
  cabinLike("a319", "Airbus A319", "An American Airlines layout.", 2, 20),
  A320,
  cabinLike("b738", "Boeing 737-800", "An American Airlines layout.", 4, 26),
  cabinLike("a321", "Airbus A321", "American Airlines has 170 economy seats; the model needs whole rows of six.", 5, 28),
];

export function findCabin(id: string): Cabin | undefined {
  return CABINS.find((cabin) => cabin.id === id);
}

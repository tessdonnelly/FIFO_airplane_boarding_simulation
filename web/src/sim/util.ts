/**
 * Array read that fails loudly when out of range, like Java's ArrayIndexOutOfBoundsException.
 * Under `noUncheckedIndexedAccess`, a plain `items[i]` is typed `T | undefined`.
 */
export function at<T>(items: readonly T[], index: number): T {
  const value = items[index];
  if (value === undefined) {
    throw new RangeError(`index ${index} is outside 0..${items.length - 1}`);
  }
  return value;
}

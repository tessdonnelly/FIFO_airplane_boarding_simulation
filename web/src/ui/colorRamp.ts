function channels(hex: string): [number, number, number] {
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];
}

/** Color at position `t` along the ramp `stops`, where 0 is the first stop and 1 is the last. */
export function rampColor(t: number, stops: readonly string[]): string {
  const clamped = Math.min(1, Math.max(0, t));
  const scaled = clamped * (stops.length - 1);
  const index = Math.min(Math.floor(scaled), stops.length - 2);
  const mix = scaled - index;
  const from = channels(stops[index] ?? "#000000");
  const to = channels(stops[index + 1] ?? "#000000");
  const rgb = from.map((c, i) => Math.round(c + ((to[i] ?? c) - c) * mix));
  return `#${rgb.map((c) => c.toString(16).padStart(2, "0")).join("")}`;
}

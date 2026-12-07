/** Dark purple through green to yellow: reads in order, and stays distinguishable in grayscale. */
export const RAMP_STOPS = ["#440154", "#3b528b", "#21908d", "#5dc863", "#fde725"] as const;

function channels(hex: string): [number, number, number] {
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];
}

/** Color at position `t` along the ramp, where 0 is the first stop and 1 is the last. */
export function rampColor(t: number): string {
  const clamped = Math.min(1, Math.max(0, t));
  const scaled = clamped * (RAMP_STOPS.length - 1);
  const index = Math.min(Math.floor(scaled), RAMP_STOPS.length - 2);
  const mix = scaled - index;
  const from = channels(RAMP_STOPS[index] ?? "#000000");
  const to = channels(RAMP_STOPS[index + 1] ?? "#000000");
  const rgb = from.map((c, i) => Math.round(c + ((to[i] ?? c) - c) * mix));
  return `#${rgb.map((c) => c.toString(16).padStart(2, "0")).join("")}`;
}

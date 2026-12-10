/** The randomness the simulation draws from; inject a seeded one for reproducible runs. */
export interface Rng {
  /** Uniform float in [0, 1). */
  next(): number;
  /** Uniform integer in [0, n). */
  nextInt(n: number): number;
  /** Normally distributed value with mean 0 and standard deviation 1. */
  nextGaussian(): number;
}

/** The generator keeps 32 bits of a seed, so larger seeds repeat smaller ones. */
export const MAX_SEED = 0xffff_ffff;

/**
 * Limits a typed seed to whole numbers the generator tells apart. Past 2^53 a number stops changing
 * when 1 is added, so a run of "consecutive" huge seeds would all be the same seed.
 */
export function clampSeed(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(MAX_SEED, Math.max(0, Math.trunc(value)));
}

/** Small, fast, seedable generator (mulberry32). Not cryptographic. */
export function createRng(seed: number): Rng {
  // Scramble the seed so consecutive seeds (1, 2, 3...) start far apart in the sequence.
  let state = (Math.imul(seed | 0, 0x9e3779b1) ^ 0x7f4a7c15) >>> 0;
  let spare: number | null = null;

  const next = (): number => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  return {
    next,
    nextInt: (n) => Math.floor(next() * n),
    nextGaussian: () => {
      if (spare !== null) {
        const value = spare;
        spare = null;
        return value;
      }
      // Marsaglia polar method, the same algorithm java.util.Random.nextGaussian uses.
      let u = 0;
      let v = 0;
      let s = 0;
      do {
        u = 2 * next() - 1;
        v = 2 * next() - 1;
        s = u * u + v * v;
      } while (s >= 1 || s === 0);
      const scale = Math.sqrt((-2 * Math.log(s)) / s);
      spare = v * scale;
      return u * scale;
    },
  };
}

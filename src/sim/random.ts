/** Random numbers that repeat exactly when you start from the same seed. */
export interface Random {
  state: number;
}

export function createRandom(seed: number): Random {
  return { state: seed | 0 };
}

/** Returns a number from 0 up to (not including) 1, and moves the state forward. */
export function nextRandom(random: Random): number {
  // Mulberry32: a small, well-known generator. Whole-number maths only, so every
  // browser and server gets the same answer.
  random.state = (random.state + 0x6d2b79f5) | 0;
  let t = random.state;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** Returns a whole number from min to max, including both ends. */
export function randomInt(random: Random, min: number, max: number): number {
  return min + Math.floor(nextRandom(random) * (max - min + 1));
}

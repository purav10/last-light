export interface Random {
  state: number;
}

export function createRandom(seed: number): Random {
  return { state: seed | 0 };
}

/** Mulberry32. Whole-number maths only, so browser and server always agree. */
export function nextRandom(random: Random): number {
  random.state = (random.state + 0x6d2b79f5) | 0;
  let t = random.state;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function randomInt(random: Random, min: number, max: number): number {
  return min + Math.floor(nextRandom(random) * (max - min + 1));
}

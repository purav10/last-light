import { createCity, type Controls } from "../sim/city.ts";
import { passDay } from "../sim/day.ts";
import type { Choice } from "./game-state.ts";
import { CONTROLS } from "./words.ts";

const STEPS = [-2, -1, 1, 2];
const HIGHEST = 5;

export interface WhatIf {
  control: keyof Controls;
  step: number;
  score: number;
}

export function replay(seed: number, choices: Choice[]): number {
  const city = createCity(seed);
  for (const { visit, ...controls } of choices) {
    Object.assign(city, { controls, visit });
    passDay(city);
  }
  return city.score;
}

/** Replays the same game with one rule a little higher or lower all month, and returns the best result. */
export function bestWhatIf(seed: number, choices: Choice[]): WhatIf | null {
  const score = replay(seed, choices);
  const ideas = CONTROLS.flatMap(({ id }) => STEPS.map((step): WhatIf => ({
    control: id, step,
    score: replay(seed, choices.map((choice) => ({ ...choice, [id]: Math.max(0, Math.min(HIGHEST, choice[id] + step)) }))),
  })));
  const best = ideas.reduce((a, b) => (b.score > a.score ? b : a));
  return best.score > score ? best : null;
}

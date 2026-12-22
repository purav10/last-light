import { expect, test } from "vitest";
import { createRandom, nextRandom, randomInt } from "./random.ts";

const take = (seed: number, count: number) => {
  const random = createRandom(seed);
  return Array.from({ length: count }, () => nextRandom(random));
};

test("the same seed gives the same numbers", () => {
  expect(take(42, 100)).toEqual(take(42, 100));
});

test("different seeds give different numbers", () => {
  expect(take(42, 5)).not.toEqual(take(43, 5));
});

test("randomInt stays in range and reaches both ends", () => {
  const random = createRandom(1);
  const rolls = Array.from({ length: 1000 }, () => randomInt(random, 1, 6));
  expect(new Set(rolls)).toEqual(new Set([1, 2, 3, 4, 5, 6]));
});

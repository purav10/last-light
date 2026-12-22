import { expect, test } from "vitest";
import { createCity } from "./city.ts";
import { LAST_DAY, MAX_WEAR, passDay } from "./day.ts";

const cityAfter = (seed: number, days: number) => {
  const city = createCity(seed);
  for (let i = 0; i < days; i++) passDay(city);
  return city;
};

const totalWear = (seed: number, days: number) =>
  cityAfter(seed, days).places.reduce((sum, place) => sum + place.trueWear, 0);

test("the same seed decays in exactly the same way", () => {
  expect(cityAfter(7, 20)).toEqual(cityAfter(7, 20));
});

test("every place wears down each day", () => {
  const before = createCity(7);
  const after = cityAfter(7, 1);
  after.places.forEach((place, i) => {
    expect(place.trueWear).toBeGreaterThan(before.places[i]!.trueWear);
  });
});

test("decay speeds up", () => {
  let firstDay = 0;
  let fifthDay = 0;
  for (let seed = 0; seed < 200; seed++) {
    firstDay += totalWear(seed, 1) - totalWear(seed, 0);
    fifthDay += totalWear(seed, 5) - totalWear(seed, 4);
  }
  expect(fifthDay).toBeGreaterThan(firstDay);
});

test("wear stops at the maximum and the game stops on the last day", () => {
  const city = cityAfter(7, LAST_DAY + 10);
  expect(city.day).toBe(LAST_DAY);
  for (const place of city.places) expect(place.trueWear).toBe(MAX_WEAR);
});

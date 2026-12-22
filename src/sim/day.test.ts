import { expect, test } from "vitest";
import { createCity } from "./city.ts";
import { LAST_DAY, passDay } from "./day.ts";
import { dailyWear } from "./moves.ts";

const play = (seed: number, days: number) => {
  const city = createCity(seed);
  const events = Array.from({ length: days }, () => passDay(city)).flat();
  return { city, events };
};

test("the same seed plays out in exactly the same way", () => {
  expect(play(7, LAST_DAY)).toEqual(play(7, LAST_DAY));
});

test("every place wears down on the first day", () => {
  const before = createCity(7);
  const city = createCity(7);
  passDay(city);
  city.places.forEach((place, i) => {
    expect(place.trueWear).toBeGreaterThan(before.places[i]!.trueWear);
  });
});

test("decay speeds up", () => {
  expect(dailyWear(20)).toBeGreaterThan(dailyWear(10));
});

test("a healthy city scores one point per place", () => {
  const city = createCity(7);
  for (const place of city.places) place.trueWear = 0;
  passDay(city);
  expect(city.score).toBe(5);
});

test("nothing happens after the last day", () => {
  const { city } = play(7, LAST_DAY);
  const finished = structuredClone(city);
  expect(passDay(city)).toEqual([]);
  expect(city).toEqual(finished);
});

test("every number stays whole, so a player can do the sums", () => {
  for (let seed = 1; seed <= 40; seed++) {
    const city = createCity(seed);
    for (let day = 0; day < LAST_DAY; day++) {
      city.controls = { repairPay: (day + seed) % 6, reportBonus: day % 4, breakdownFine: seed % 6, sharedBonus: day % 3 };
      city.visit = city.places[(day * seed) % 5]!.id;
      passDay(city);
      const numbers = [city.money, city.earned, ...city.places.flatMap((place) => [place.trueWear, place.reportedWear])];
      expect(numbers.every(Number.isInteger)).toBe(true);
      expect(city.money).toBeGreaterThanOrEqual(0);
      expect(city.places.every((place) => place.reportedWear <= place.trueWear)).toBe(true);
    }
  }
});

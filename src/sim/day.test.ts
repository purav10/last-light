import { expect, test } from "vitest";
import { createCity } from "./city.ts";
import { LAST_DAY, passDay, wearSpeed } from "./day.ts";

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
  city.money = -1000;
  passDay(city);
  city.places.forEach((place, i) => {
    expect(place.trueWear).toBeGreaterThan(before.places[i]!.trueWear);
  });
});

test("decay speeds up", () => {
  expect(wearSpeed(20)).toBeGreaterThan(wearSpeed(10));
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

import { expect, test } from "vitest";
import { createCity } from "./city.ts";
import { findPlace } from "./failure.ts";
import { runStorms, stormAhead } from "./storms.ts";

const stormyCity = () => {
  const city = createCity(7);
  city.storms = [{ day: 7, place: "homes" }];
  return city;
};

test("a storm is forecast two days ahead", () => {
  const city = stormyCity();
  const forecast = [4, 5, 6, 7].map((day) => stormAhead({ ...city, day })?.place);
  expect(forecast).toEqual([undefined, "homes", "homes", undefined]);
});

test("a storm damages only the place it hits", () => {
  const city = stormyCity();
  const market = findPlace(city, "market").trueWear;
  const homes = findPlace(city, "homes").trueWear;
  city.day = 7;
  expect(runStorms(city)).toEqual([{ type: "storm", day: 7, place: "homes" }]);
  expect(findPlace(city, "homes").trueWear).toBeGreaterThan(homes);
  expect(findPlace(city, "market").trueWear).toBe(market);
});

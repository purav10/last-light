import { expect, test } from "vitest";
import { createCity } from "./city.ts";
import { passDay } from "./day.ts";
import type { Move } from "./events.ts";
import { believedCity, forecast } from "./forecast.ts";

test("in an honest village the forecast comes true", () => {
  const city = createCity(7);
  city.controls = { repairPay: 3, reportBonus: 2, breakdownFine: 2, sharedBonus: 1 };
  const expected = forecast(city).map(({ place, chosen }) => [place.id, chosen.move]);
  const actual: [string, Move][] = [];
  passDay(city, ({ place, chosen }) => actual.push([place.id, chosen.move]));
  expect(actual).toEqual(expected);
});

test("the forecast never gives away a secret", () => {
  const honest = createCity(7);
  const lying = structuredClone(honest);
  lying.places[0]!.trueWear = 95;
  lying.places[1]!.looseOn = [1];
  lying.storms = lying.storms.map((storm) => ({ ...storm, place: "homes" }));
  expect(believedCity(lying)).toEqual(believedCity(honest));
});

test("looking ahead changes nothing", () => {
  const city = createCity(7);
  const before = structuredClone(city);
  forecast(city);
  expect(city).toEqual(before);
});

import { expect, test } from "vitest";
import { createCity, type City, type Place } from "./city.ts";
import { collectFunding, repairCost, repairWish, runManagers } from "./managers.ts";

const wornCity = (): City => {
  const city = createCity(7);
  for (const place of city.places) place.trueWear = place.reportedWear = 60;
  city.controls.repairPay = 5;
  return city;
};

const totalWear = (city: City) => city.places.reduce((sum, place) => sum + place.trueWear, 0);

test("the council pays more when reports look better", () => {
  const good = wornCity();
  const bad = wornCity();
  for (const place of good.places) place.reportedWear = 10;
  collectFunding(good);
  collectFunding(bad);
  expect(good.money).toBeGreaterThan(bad.money);
});

test("paying more makes managers keener to repair", () => {
  const place = wornCity().places[0]!;
  expect(repairWish(place, 3)).toBeGreaterThan(repairWish(place, 0));
});

test("without pay, keepers are keener than operators", () => {
  const place = wornCity().places[0]!;
  const as = (manager: Place["manager"]) => repairWish({ ...place, manager }, 0);
  expect(as("keeper")).toBeGreaterThan(as("operator"));
});

test("repairs cost money and lower total wear", () => {
  const city = wornCity();
  city.money = 1000;
  const before = totalWear(city);
  expect(runManagers(city)).toHaveLength(5);
  expect(city.money).toBe(1000 - 5 * repairCost(5));
  expect(totalWear(city)).toBeLessThan(before);
});

test("managers stop when the money runs out", () => {
  const city = wornCity();
  city.money = repairCost(5) * 2;
  expect(runManagers(city)).toHaveLength(2);
  expect(city.money).toBe(0);
});

test("a broken place cannot be repaired by its manager", () => {
  const city = wornCity();
  for (const place of city.places) place.darkDays = 2;
  expect(runManagers(city)).toEqual([]);
});

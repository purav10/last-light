import { expect, test } from "vitest";
import { createCity } from "./city.ts";
import { findPlace } from "./failure.ts";
import { HONEST_DAYS_AFTER_VISIT, makeVisit } from "./visits.ts";

function lyingHomes() {
  const city = createCity(7);
  const homes = findPlace(city, "homes");
  Object.assign(homes, { trueWear: 80, reportedWear: 20, guilt: 0, looseOn: [9] });
  city.visit = "homes";
  return { city, homes };
}

test("a visit uncovers the lie and leaves the place honest", () => {
  const { city, homes } = lyingHomes();
  expect(makeVisit(city)).toEqual([{ type: "caught", day: 0, place: "homes" }]);
  expect(homes.reportedWear).toBe(homes.trueWear);
  expect(homes.trueWear).toBeLessThan(80);
  expect(homes.honestDays).toBe(HONEST_DAYS_AFTER_VISIT);
  expect(homes.looseOn).toEqual([]);
  expect(city.visit).toBeNull();
});

test("visiting an honest place is not a scandal", () => {
  const { city, homes } = lyingHomes();
  homes.reportedWear = 80;
  expect(makeVisit(city)[0]?.type).toBe("visited");
});

test("visiting a broken place brings it back a day sooner", () => {
  const { city, homes } = lyingHomes();
  homes.darkDays = 4;
  makeVisit(city);
  expect(homes.darkDays).toBe(3);
});

test("staying at home changes nothing", () => {
  const { city } = lyingHomes();
  city.visit = null;
  const before = structuredClone(city);
  expect(makeVisit(city)).toEqual([]);
  expect(city).toEqual(before);
});

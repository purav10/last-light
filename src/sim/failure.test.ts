import { expect, test } from "vitest";
import { createCity, PLACES, type City } from "./city.ts";
import { DARK_DAYS, failWornPlaces, findPlace, isWorking, restorePlaces } from "./failure.ts";

const healthyCity = (): City => {
  const city = createCity(7);
  for (const place of city.places) place.trueWear = place.reportedWear = 10;
  return city;
};

const workingPlaces = (city: City) => PLACES.map(({ id }) => id).filter((id) => isWorking(city, id));

test("a place breaks at 100 wear and never before", () => {
  const city = healthyCity();
  findPlace(city, "homes").trueWear = 99;
  expect(failWornPlaces(city)).toEqual([]);
  findPlace(city, "homes").trueWear = 100;
  expect(failWornPlaces(city)).toHaveLength(1);
});

test("a windmill failure stops the whole city", () => {
  const city = healthyCity();
  findPlace(city, "windmill").trueWear = 100;
  expect(failWornPlaces(city)).toEqual([{ type: "failed", day: 0, place: "windmill", wear: 90 }]);
  expect(workingPlaces(city)).toEqual([]);
});

test("a watermill failure leaves the windmill and market running", () => {
  const city = healthyCity();
  findPlace(city, "watermill").trueWear = 100;
  failWornPlaces(city);
  expect(workingPlaces(city)).toEqual(["windmill", "market"]);
});

test("a hidden failure hurts dependents more than an honest one", () => {
  const damageWhenReported = (reportedWear: number) => {
    const city = healthyCity();
    Object.assign(findPlace(city, "windmill"), { trueWear: 100, reportedWear });
    failWornPlaces(city);
    return findPlace(city, "market").trueWear;
  };
  expect(damageWhenReported(20)).toBeGreaterThan(damageWhenReported(100));
});

test("a failed place comes back after its dark days", () => {
  const city = healthyCity();
  findPlace(city, "market").trueWear = 100;
  failWornPlaces(city);
  for (let day = 1; day < DARK_DAYS; day++) expect(restorePlaces(city)).toEqual([]);
  expect(restorePlaces(city)).toEqual([{ type: "restored", day: 0, place: "market" }]);
  expect(isWorking(city, "market")).toBe(true);
});

test("a breakdown exposes the lie and brings back the guilt", () => {
  const city = healthyCity();
  const market = findPlace(city, "market");
  Object.assign(market, { trueWear: 100, reportedWear: 20, guilt: 0 });
  failWornPlaces(city);
  expect(market.guilt).toBeGreaterThan(0);
  expect(market.reportedWear).toBe(100);
});

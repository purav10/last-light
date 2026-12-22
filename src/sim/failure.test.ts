import { expect, test } from "vitest";
import { createCity, PLACES, type City } from "./city.ts";
import { DARK_DAYS, failureChance, failWornPlaces, findPlace, isWorking, restorePlaces } from "./failure.ts";

const healthyCity = (): City => {
  const city = createCity(7);
  for (const place of city.places) place.trueWear = place.reportedWear = 10;
  return city;
};

const workingPlaces = (city: City) => PLACES.map(({ id }) => id).filter((id) => isWorking(city, id));

test("failure is impossible when healthy and certain when worn out", () => {
  expect(failureChance(50)).toBe(0);
  expect(failureChance(100)).toBe(1);
  expect(failureChance(90)).toBeGreaterThan(failureChance(70));
});

test("a power failure darkens the whole city", () => {
  const city = healthyCity();
  findPlace(city, "power").trueWear = 100;
  expect(failWornPlaces(city)).toEqual([{ type: "failed", day: 0, place: "power" }]);
  expect(workingPlaces(city)).toEqual([]);
});

test("a water failure leaves power and trams running", () => {
  const city = healthyCity();
  findPlace(city, "water").trueWear = 100;
  failWornPlaces(city);
  expect(workingPlaces(city)).toEqual(["power", "trams"]);
});

test("a hidden failure hurts dependents more than an honest one", () => {
  const damageWhenReported = (reportedWear: number) => {
    const city = healthyCity();
    Object.assign(findPlace(city, "power"), { trueWear: 100, reportedWear });
    failWornPlaces(city);
    return findPlace(city, "trams").trueWear;
  };
  expect(damageWhenReported(20)).toBeGreaterThan(damageWhenReported(100));
});

test("a failed place comes back after its dark days", () => {
  const city = healthyCity();
  findPlace(city, "trams").trueWear = 100;
  failWornPlaces(city);
  for (let day = 1; day < DARK_DAYS; day++) expect(restorePlaces(city)).toEqual([]);
  expect(restorePlaces(city)).toEqual([{ type: "restored", day: 0, place: "trams" }]);
  expect(isWorking(city, "trams")).toBe(true);
});

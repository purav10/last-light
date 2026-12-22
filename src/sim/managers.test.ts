import { expect, test } from "vitest";
import { createCity, type City, type Place } from "./city.ts";
import { collectFunding, hideWish, repairCost, repairWish, runAudits, runManagers } from "./managers.ts";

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

test("a report bonus makes managers hide damage", () => {
  const city = wornCity();
  city.controls = { repairPay: 0, reportBonus: 5, audits: 0 };
  const events = runManagers(city);
  expect(events.map(({ type }) => type)).toEqual(Array(5).fill("hid"));
  for (const place of city.places) {
    expect(place.trueWear).toBe(60);
    expect(place.reportedWear).toBeLessThan(60);
  }
});

test("nobody hides damage without a bonus", () => {
  const place = wornCity().places[0]!;
  expect(hideWish(place, { repairPay: 0, reportBonus: 0, audits: 0 })).toBe(0);
});

test("audits make hiding less tempting", () => {
  const place = wornCity().places[0]!;
  const wish = (audits: number) => hideWish(place, { repairPay: 0, reportBonus: 4, audits });
  expect(wish(4)).toBeLessThan(wish(0));
});

test("an audit reveals the truth and keeps the manager honest", () => {
  const city = wornCity();
  city.controls = { repairPay: 0, reportBonus: 5, audits: 5 };
  const place = city.places[0]!;
  let caught = false;
  for (let day = 0; day < 100 && !caught; day++) {
    city.money = 1000;
    place.reportedWear = 20;
    caught = runAudits(city).some((event) => event.place === place.id);
  }
  expect(caught).toBe(true);
  expect(place.reportedWear).toBe(place.trueWear);
  expect(hideWish(place, city.controls)).toBe(0);
});

test("audits stop when the city cannot pay for them", () => {
  const city = wornCity();
  city.controls.audits = 5;
  city.money = 0;
  for (const place of city.places) place.reportedWear = 10;
  for (let day = 0; day < 50; day++) expect(runAudits(city)).toEqual([]);
});

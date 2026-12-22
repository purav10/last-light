import { expect, test } from "vitest";
import { createCity, type City, type Place } from "./city.ts";
import { collectFunding, daysToPayday, hideWish, repairCost, repairWish, runManagers } from "./managers.ts";

const wornCity = (): City => {
  const city = createCity(7);
  for (const place of city.places) place.trueWear = place.reportedWear = 60;
  city.controls.repairPay = 5;
  return city;
};

const totalWear = (city: City) => city.places.reduce((sum, place) => sum + place.trueWear, 0);

test("the king pays more when reports look better", () => {
  const good = wornCity();
  const bad = wornCity();
  for (const place of good.places) place.reportedWear = 10;
  good.day = bad.day = 5;
  collectFunding(good);
  collectFunding(bad);
  expect(good.money).toBeGreaterThan(bad.money);
});

test("paying more makes managers keener to repair", () => {
  const place = wornCity().places[0]!;
  expect(repairWish(place, 3, 1)).toBeGreaterThan(repairWish(place, 0, 1));
});

test("without pay, keepers are keener than operators", () => {
  const place = wornCity().places[0]!;
  const as = (manager: Place["manager"]) => repairWish({ ...place, manager }, 0, 0);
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
  city.controls = { repairPay: 0, reportBonus: 5 };
  const events = runManagers(city);
  expect(events.map(({ type }) => type)).toEqual(Array(5).fill("hid"));
  for (const place of city.places) {
    expect(place.trueWear).toBe(60);
    expect(place.reportedWear).toBeLessThan(60);
  }
});

test("nobody hides damage without a bonus", () => {
  const place = wornCity().places[0]!;
  expect(hideWish(place, 0)).toBeLessThanOrEqual(0);
});

test("people get used to good pay", () => {
  const place = wornCity().places[0]!;
  expect(repairWish(place, 4, 4)).toBeLessThan(repairWish(place, 4, 1));
});

test("lying becomes a habit that outlives the bonus", () => {
  const city = wornCity();
  city.controls = { repairPay: 0, reportBonus: 5 };
  for (let day = 0; day < 3; day++) runManagers(city);
  const place = city.places[0]!;
  place.reportedWear = 60;
  expect(hideWish(place, 0)).toBeGreaterThan(0);
});

test("gold arrives only every fifth day", () => {
  const city = wornCity();
  const paid = [1, 4, 5, 6, 10].filter((day) => {
    const before = city.money;
    collectFunding(Object.assign(city, { day }));
    return city.money > before;
  });
  expect(paid).toEqual([5, 10]);
  expect(daysToPayday({ ...city, day: 3 })).toBe(2);
});

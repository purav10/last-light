import { expect, test } from "vitest";
import { createCity } from "./city.ts";
import { findPlace } from "./failure.ts";
import { hideWish } from "./managers.ts";
import { makeVisit } from "./visits.ts";

const visitMarket = (change: object) => {
  const city = createCity(7);
  const market = findPlace(city, "market");
  Object.assign(market, change);
  city.visit = "market";
  return { city, market, events: makeVisit(city) };
};

test("a visit exposes a lie, repairs a little, and keeps the manager honest", () => {
  const { city, market, events } = visitMarket({ trueWear: 80, reportedWear: 20 });
  expect(events).toEqual([{ type: "caught", day: 0, place: "market" }]);
  expect(market.trueWear).toBeLessThan(80);
  expect(market.reportedWear).toBe(market.trueWear);
  expect(hideWish(market, 5)).toBe(0);
  expect(city.visit).toBeNull();
});

test("visiting an honest manager is not a scandal", () => {
  expect(visitMarket({ trueWear: 40, reportedWear: 40 }).events[0]?.type).toBe("visited");
});

test("visiting a broken place brings it back a day sooner", () => {
  expect(visitMarket({ darkDays: 4 }).market.darkDays).toBe(3);
});

test("staying home changes nothing", () => {
  const city = createCity(7);
  expect(makeVisit(city)).toEqual([]);
  expect(city).toEqual(createCity(7));
});

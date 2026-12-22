import { expect, test } from "vitest";
import { createCity, GUILT, type City, type Controls, type Temperament } from "./city.ts";
import type { Move } from "./events.ts";
import { collectFunding, daysToPayday, runManagers } from "./managers.ts";
import { bestOption, optionsFor } from "./moves.ts";

const FREE: Controls = { repairPay: 0, reportBonus: 0, breakdownFine: 0, sharedBonus: 0 };

/** Five places run by the same kind of manager, each with the same wear. */
function village(manager: Temperament, wear: number, controls: Partial<Controls>): City {
  const city = createCity(7);
  city.money = 200;
  city.controls = { ...FREE, ...controls };
  for (const place of city.places) Object.assign(place, { manager, guilt: GUILT[manager], trueWear: wear, reportedWear: wear });
  return city;
}

function choice(manager: Temperament, wear: number, controls: Partial<Controls>, change: (city: City) => void = () => {}): Move {
  const city = village(manager, wear, controls);
  change(city);
  const place = city.places[2]!;
  return bestOption(optionsFor(city, place, { worst: city.places[0], best: city.places[1], helped: false })).move;
}

test("nobody works for nothing", () => {
  expect(choice("operator", 65, {})).toBe("idle");
});

test("keepers mend properly, while operators do the cheapest thing that counts", () => {
  expect(choice("keeper", 65, { repairPay: 3 })).toBe("repair");
  expect(choice("operator", 45, { repairPay: 5, breakdownFine: 5 })).toBe("patch");
});

test("a report bonus buys paint, not repairs", () => {
  expect(choice("operator", 65, { reportBonus: 3 })).toBe("paint");
});

test("guilt holds a keeper back for longer than an operator", () => {
  expect(choice("keeper", 45, { reportBonus: 3 })).toBe("idle");
  expect(choice("operator", 45, { reportBonus: 3 })).toBe("paint");
});

test("top pay makes healthy places break", () => {
  expect(choice("operator", 20, { repairPay: 5 })).toBe("sabotage");
});

test("a fine makes them act just in time, but not when it is too late", () => {
  expect(choice("operator", 96, { breakdownFine: 5, repairPay: 1 })).toBe("repair");
  expect(choice("survivor", 99, { breakdownFine: 5, repairPay: 5 })).toBe("idle");
});

test("a shared bonus makes neighbours help", () => {
  expect(choice("operator", 30, { sharedBonus: 3 }, (city) => { city.places[0]!.trueWear = 90; })).toBe("help");
});

test("after a visit there are only honest choices", () => {
  const honest = choice("operator", 65, { reportBonus: 5 }, (city) => { for (const place of city.places) place.honestDays = 2; });
  expect(["idle", "repair", "help"]).toContain(honest);
});

test("the coins in a sum always add up", () => {
  const city = village("survivor", 80, { repairPay: 3, reportBonus: 2, breakdownFine: 4, sharedBonus: 1 });
  for (const { reasons, coins } of optionsFor(city, city.places[2]!, { worst: city.places[0], best: city.places[1], helped: false })) {
    expect(reasons.reduce((sum, reason) => sum + reason.coins, 0)).toBe(coins);
  }
});

test("painting changes the report and nothing else", () => {
  const city = village("operator", 65, { reportBonus: 3 });
  const events = runManagers(city);
  expect(events.every(({ type }) => type === "paint")).toBe(true);
  expect(city.places.every(({ trueWear, reportedWear }) => trueWear === 65 && reportedWear < 31)).toBe(true);
});

test("the king pays for good reports, but only on payday", () => {
  const paid = (day: number, reportedWear: number) => {
    const city = village("keeper", 60, {});
    city.day = day;
    for (const place of city.places) place.reportedWear = reportedWear;
    const before = city.money;
    collectFunding(city);
    return city.money - before;
  };
  expect(paid(4, 10)).toBe(0);
  expect(paid(5, 10)).toBeGreaterThan(paid(5, 60));
  expect(daysToPayday({ ...createCity(7), day: 3 })).toBe(2);
});

test("threatening people costs money", () => {
  const city = village("keeper", 10, { breakdownFine: 3 });
  runManagers(city);
  expect(city.money).toBe(194);
  expect(city.earned).toBe(6);
});

import { expect, test } from "vitest";
import { casesProved, CASES, type CaseId } from "./cases.ts";
import { createCity, type Controls, type Place } from "./city.ts";
import { LAST_DAY, passDay } from "./day.ts";
import type { CityEvent } from "./events.ts";

const paint = (day: number, place: CityEvent["place"] = "homes"): CityEvent => ({ type: "paint", day, place });
const on = (day: number) => ({ ...createCity(7), day });

test("an ordinary day proves nothing", () => {
  expect(casesProved(on(2), [], [{ type: "repair", day: 2, place: "homes", wear: 50 }])).toEqual([]);
});

test("painting the same place three times is Fresh Paint", () => {
  expect(casesProved(on(3), [paint(1), paint(2, "market")], [paint(3)])).toEqual([]);
  expect(casesProved(on(3), [paint(1), paint(2)], [paint(3)])).toContain("fresh-paint");
});

test("two painted reports the day before payday are Payday Polish", () => {
  expect(casesProved(on(4), [], [paint(4), paint(4, "market")])).toContain("payday-polish");
  expect(casesProved(on(3), [], [paint(3), paint(3, "market")])).not.toContain("payday-polish");
});

test("lying as soon as the visit wears off is Best Behaviour", () => {
  const visited: CityEvent = { type: "visited", day: 6, place: "homes" };
  expect(casesProved(on(9), [visited], [paint(9)])).toContain("best-behaviour");
  expect(casesProved(on(10), [visited], [paint(10)])).not.toContain("best-behaviour");
});

test("only a secret breakdown is a Long Fall", () => {
  const failed = (wear: number): CityEvent => ({ type: "failed", day: 2, place: "homes", wear });
  expect(casesProved(on(2), [], [failed(40)])).toContain("long-fall");
  expect(casesProved(on(2), [], [failed(0)])).not.toContain("long-fall");
});

test("every case can really happen in play", () => {
  const found = new Set<CaseId>();
  for (let seed = 1; seed <= 150; seed++) {
    const city = createCity(seed);
    const sensible: Controls = { repairPay: 3, reportBonus: 5, breakdownFine: 0, sharedBonus: 0 };
    const controls: Controls = seed % 5 === 0 ? sensible : { repairPay: seed % 6, reportBonus: (seed >> 1) % 6, breakdownFine: (seed >> 2) % 6, sharedBonus: seed % 4 };
    const history: CityEvent[] = [];
    while (city.day < LAST_DAY) {
      city.controls = controls;
      const urgency = (place: Place) => (place.darkDays > 0 ? 0 : place.trueWear * (place.id === "windmill" ? 1.4 : 1));
      city.visit = city.places.reduce((a, b) => (urgency(b) > urgency(a) ? b : a)).id;
      const today = passDay(city);
      casesProved(city, history, today).forEach((id) => found.add(id));
      history.push(...today);
    }
  }
  expect(CASES.map(({ id }) => id).filter((id) => !found.has(id))).toEqual([]);
});

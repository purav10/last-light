import { expect, test } from "vitest";
import { createCity } from "../sim/city.ts";
import { passDay } from "../sim/day.ts";
import type { Decision } from "../sim/managers.ts";
import { thoughtFor } from "./thoughts.ts";

function dayWith(change: (city: ReturnType<typeof createCity>) => void) {
  const city = createCity(7);
  change(city);
  const decisions: Decision[] = [];
  const today = passDay(city, (decision) => decisions.push(structuredClone(decision)));
  return { city, today, decisions };
}

test("a thought shows the sum behind the trick", () => {
  const { city, today, decisions } = dayWith((city) => {
    city.controls.reportBonus = 5;
    for (const place of city.places) place.trueWear = place.reportedWear = 45;
  });
  const thought = thoughtFor(city, today, decisions);
  const chosen = decisions.find(({ place }) => place.id === thought?.place)?.chosen;
  expect(chosen?.move).toBe("paint");
  expect(thought?.text).toContain(`Paint it: ${chosen?.coins}`);
});

test("managers complain when there is no money", () => {
  const { city, today, decisions } = dayWith((city) => {
    city.money = 0;
    for (const place of city.places) place.trueWear = 70;
  });
  expect(thoughtFor(city, today, decisions)?.text).toBe("There's no gold for parts.");
});

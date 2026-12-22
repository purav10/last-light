import { expect, test } from "vitest";
import { createCity } from "../sim/city.ts";
import { thoughtFor } from "./thoughts.ts";

test("a cover-up is more interesting than a repair", () => {
  const thought = thoughtFor(createCity(7), [
    { type: "repaired", day: 1, place: "power" },
    { type: "hid", day: 1, place: "water" },
  ]);
  expect(thought?.place).toBe("water");
});

test("managers complain when there is no money", () => {
  const city = createCity(7);
  city.money = 0;
  for (const place of city.places) place.trueWear = 80;
  expect(thoughtFor(city, [])?.text).toBe("There's no money for parts.");
});

import { expect, test } from "vitest";
import { createCity, PLACES } from "./city.ts";

test("the same seed builds the same city", () => {
  expect(createCity(7)).toEqual(createCity(7));
});

test("different seeds build different cities", () => {
  expect(createCity(7).places).not.toEqual(createCity(8).places);
});

test("nobody is lying on day 0", () => {
  for (const place of createCity(7).places) {
    expect(place.reportedWear).toBe(place.trueWear);
  }
});

test("places are listed after everything they need", () => {
  const seen = new Set<string>();
  for (const place of PLACES) {
    for (const need of place.needs) expect(seen).toContain(need);
    seen.add(place.id);
  }
});

test("every village has all three kinds of manager", () => {
  for (let seed = 1; seed <= 50; seed++) {
    expect(new Set(createCity(seed).places.map(({ manager }) => manager)).size).toBe(3);
  }
});

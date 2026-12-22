import { expect, test } from "vitest";
import { createCity } from "../sim/city.ts";
import type { CityEvent } from "../sim/events.ts";
import { headlineFor } from "./headlines.ts";

const city = createCity(7);
const hid: CityEvent = { type: "hid", day: 1, place: "watermill" };

test("the first cover-up makes the paper", () => {
  expect(headlineFor(city, [], [hid])?.title).toContain("Watermill");
});

test("later cover-ups and ordinary repairs do not", () => {
  expect(headlineFor(city, [hid], [{ ...hid, day: 2 }])).toBeNull();
  expect(headlineFor(city, [], [{ type: "repaired", day: 1, place: "watermill" }])).toBeNull();
});

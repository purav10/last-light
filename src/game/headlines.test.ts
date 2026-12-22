import { expect, test } from "vitest";
import { createCity } from "../sim/city.ts";
import type { CityEvent } from "../sim/events.ts";
import { headlinesFor } from "./headlines.ts";

const city = createCity(7);
const caught: CityEvent = { type: "caught", day: 1, place: "watermill" };

test("a case file names the trick and points at the culprit", () => {
  const [headline] = headlinesFor(city, [], [{ type: "steal", day: 1, place: "homes", other: "market" }], ["borrowed-beams"]);
  expect(headline).toMatchObject({ title: "Borrowed Beams", place: "homes", caseId: "borrowed-beams" });
});

test("only the first lie makes the paper", () => {
  expect(headlinesFor(city, [], [caught], [])).toHaveLength(1);
  expect(headlinesFor(city, [caught], [{ ...caught, day: 2 }], [])).toEqual([]);
});

test("ordinary repairs are not news", () => {
  expect(headlinesFor(city, [], [{ type: "repair", day: 1, place: "watermill" }], [])).toEqual([]);
});

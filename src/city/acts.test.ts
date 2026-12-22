import { expect, test } from "vitest";
import { createCity } from "../sim/city.ts";
import { actFor, timingFor, WALK_SECONDS, type Act } from "./acts.ts";

const place = createCity(7).places[0]!;

test("managers act out what happened to their place", () => {
  expect(actFor(place, [])).toBe("idle");
  expect(actFor(place, [{ type: "hid", day: 1, place: place.id }])).toBe("hide");
  expect(actFor(place, [{ type: "hid", day: 1, place: "homes" }])).toBe("idle");
  expect(actFor({ ...place, darkDays: 2 }, [{ type: "repaired", day: 1, place: place.id }])).toBe("panic");
});

test("every act fits inside a six second day", () => {
  for (const act of ["repair", "hide", "caught"] satisfies Act[]) {
    for (const id of ["windmill", "watermill", "market", "infirmary", "homes"] as const) {
      expect(timingFor(act, id).end + WALK_SECONDS).toBeLessThan(6);
    }
  }
});

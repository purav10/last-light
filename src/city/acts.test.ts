import { expect, test } from "vitest";
import { createCity } from "../sim/city.ts";
import { actFor, targetFor, timingFor, walkSeconds, type Act } from "./acts.ts";

const place = createCity(7).places[0]!;

test("managers act out what happened to their place", () => {
  expect(actFor(place, [])).toBe("idle");
  expect(actFor(place, [{ type: "paint", day: 1, place: place.id }])).toBe("hide");
  expect(actFor(place, [{ type: "paint", day: 1, place: "homes" }])).toBe("idle");
  expect(actFor({ ...place, darkDays: 2 }, [{ type: "repair", day: 1, place: place.id }])).toBe("panic");
});

test("thieves and helpers run to their neighbour", () => {
  expect(targetFor(place, [{ type: "steal", day: 1, place: place.id, other: "homes" }])).toBe("homes");
  expect(targetFor(place, [{ type: "repair", day: 1, place: place.id }])).toBeNull();
});

test("every act fits inside a six second day", () => {
  for (const act of ["repair", "hide", "caught", "steal", "help", "patch", "sabotage"] satisfies Act[]) {
    for (const id of ["windmill", "watermill", "market", "infirmary", "homes"] as const) {
      expect(timingFor(act, id).end + walkSeconds(act)).toBeLessThan(6);
    }
  }
});

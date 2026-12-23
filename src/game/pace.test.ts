import { expect, test } from "vitest";
import { GOAL, LAST_DAY } from "../sim/day.ts";
import { tomorrow } from "../sim/forecast.ts";
import { newGame, updateGame } from "./game-state.ts";
import { leadsOf, paceOn, turningPoint } from "./pace.ts";

test("keeping pace is exactly what saves the village", () => {
  expect(paceOn(0)).toBe(0);
  expect(paceOn(LAST_DAY)).toBe(GOAL);
  for (let day = 1; day <= LAST_DAY; day++) {
    const step = paceOn(day) - paceOn(day - 1);
    expect(step).toBeGreaterThanOrEqual(3);
    expect(step).toBeLessThanOrEqual(5);
  }
});

test("a game remembers its score for every day", () => {
  let state = updateGame(newGame(7), { type: "play" });
  for (let day = 0; day < LAST_DAY; day++) state = updateGame(state, { type: "nextDay" });
  expect(state.scores).toHaveLength(LAST_DAY + 1);
  expect(state.scores.at(-1)).toBe(state.city.score);
  expect(leadsOf(state.scores).at(-1)).toBe(state.city.score - GOAL);
});

test("the turning point is the last time the lead changed sides", () => {
  const scores = Array.from({ length: LAST_DAY + 1 }, (_, day) => paceOn(day) + (day < 12 ? 0 : -2));
  const history = [
    { type: "failed", day: 3, place: "homes" }, { type: "restored", day: 8, place: "homes" }, { type: "failed", day: 11, place: "windmill" },
  ] as const;
  expect(turningPoint(scores, [...history])).toEqual({ day: 12, broken: ["windmill"] });
  expect(turningPoint(scores.map((_, day) => paceOn(day)), [])).toBeNull();
});

test("looking at tomorrow changes nothing today", () => {
  const { city } = newGame(7);
  const before = structuredClone(city);
  expect(tomorrow(city).score).toBeGreaterThanOrEqual(0);
  expect(city).toEqual(before);
});

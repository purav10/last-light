import { expect, test } from "vitest";
import { LAST_DAY } from "../sim/day.ts";
import { newGame, seedForDate, updateGame, type GameState } from "./game-state.ts";

const advance = (state: GameState, days: number) => {
  for (let i = 0; i < days; i++) state = updateGame(state, { type: "nextDay" });
  return state;
};

test("days only pass while playing", () => {
  const setup = newGame(7);
  expect(advance(setup, 3).city.day).toBe(0);
  const playing = updateGame(setup, { type: "play" });
  expect(advance(playing, 3).city.day).toBe(3);
  expect(advance(updateGame(playing, { type: "pause" }), 3).city.day).toBe(0);
});

test("a new day leaves the previous state untouched", () => {
  const playing = updateGame(newGame(7), { type: "play" });
  const copy = structuredClone(playing);
  advance(playing, 1);
  expect(playing).toEqual(copy);
});

test("the game ends on the last day", () => {
  const over = advance(updateGame(newGame(7), { type: "play" }), LAST_DAY);
  expect(over.phase).toBe("over");
  expect(updateGame(over, { type: "play" }).phase).toBe("over");
});

test("everyone gets the same seed on the same UTC date", () => {
  expect(seedForDate(new Date("2026-12-23T23:59:00Z"))).toBe(20261223);
});

test("choosing the same place twice cancels the visit", () => {
  const chosen = updateGame(newGame(7), { type: "visit", place: "homes" });
  expect(chosen.city.visit).toBe("homes");
  expect(updateGame(chosen, { type: "visit", place: "homes" }).city.visit).toBeNull();
});

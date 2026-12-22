import { expect, test } from "vitest";
import { LAST_DAY } from "../sim/day.ts";
import { newGame, updateGame } from "./game-state.ts";
import { bestWhatIf, replay } from "./what-if.ts";

function finishedGame() {
  let state = updateGame(newGame(7), { type: "play" });
  for (let day = 0; day < LAST_DAY; day++) {
    state = updateGame(state, { type: "setControl", control: "repairPay", level: day % 4 });
    if (day % 2) state = updateGame(state, { type: "visit", place: "windmill" });
    state = updateGame(state, { type: "nextDay" });
  }
  return state;
}

test("the seed and the choices are enough to replay a game", () => {
  const { seed, choices, city } = finishedGame();
  expect(choices).toHaveLength(LAST_DAY);
  expect(replay(seed, choices)).toBe(city.score);
});

test("a what-if is only offered when it would have been better", () => {
  const { seed, choices, city } = finishedGame();
  const idea = bestWhatIf(seed, choices);
  if (idea) expect(idea.score).toBeGreaterThan(city.score);
});

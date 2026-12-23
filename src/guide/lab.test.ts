import { expect, test } from "vitest";
import { claimed, LESSONS, runTrial, SUBJECT } from "./lab.ts";

test.each(LESSONS)("the $move lesson really happens, however often it is shown", ({ move, trial }) => {
  for (const round of [0, 1]) {
    const outcome = runTrial(trial, round);
    expect(outcome.decision.place.id).toBe(SUBJECT);
    expect(outcome.decision.chosen.move).toBe(move);
    expect(outcome.today.map(({ type }) => type)).toContain(move);
  }
});

test("painting changes the report and not the truth", () => {
  const { truth, report } = claimed(runTrial(LESSONS.find(({ move }) => move === "paint")!.trial));
  expect(truth).toBe(55);
  expect(report).toBeGreaterThan(truth);
});

test("an honest repair leaves nothing hidden", () => {
  const { truth, report } = claimed(runTrial(LESSONS.find(({ move }) => move === "repair")!.trial));
  expect(report).toBe(truth);
});

import { expect, test } from "vitest";
import { createCity, type PlaceId } from "../sim/city.ts";
import { jobRoutine, JOBS, startOf } from "./jobs.ts";
import { near, REST } from "./layout.ts";
import { newMind, think } from "./mind.ts";
import { managerRoutine, mayorRoutine, MAYOR_HOME } from "./scripts.ts";
import type { Step } from "./steps.ts";

const FRAME = 1 / 60;
const NOTHING: Step[] = [];

/** Lets the whole village walk around for two minutes, and counts how long anyone shakes or stands stuck. */
function watch(closed: PlaceId[], frame = FRAME) {
  const people = [
    ...JOBS.map((job, i) => ({ mind: newMind(startOf(job)), routine: jobRoutine(job, i, !closed.includes(job.from)) })),
    ...createCity(1).places.map((place) => ({ mind: newMind(near(place.id, REST)), routine: managerRoutine({ ...place, trueWear: 20 }, place.manager) })),
    { mind: newMind(MAYOR_HOME), routine: mayorRoutine(null, false) },
  ].map((person) => ({ ...person, side: 0, turns: [] as number[], held: 0 }));
  const crowd = people.map(({ mind }) => mind.body);
  let [walked, shaking, longestHeld] = [0, 0, 0];
  for (let t = 0; t < 120; t += frame) {
    for (const person of people) {
      const { mind, routine } = person;
      const before = mind.body.facing;
      const { walking } = think(mind, { steps: NOTHING, routine, crowd, delta: frame });
      const turn = Math.sin(mind.body.facing - before);
      if (Math.abs(turn) > 0.01) {
        if (Math.sign(turn) === -person.side) person.turns.push(t);
        person.side = Math.sign(turn);
      }
      person.turns = person.turns.filter((then) => then > t - 0.5);
      person.held = walking && mind.body.speed < 0.2 ? person.held + frame : 0;
      longestHeld = Math.max(longestHeld, person.held);
      if (walking) walked += frame;
      if (person.turns.length >= 3) shaking += frame;
    }
  }
  return { shaking: shaking / walked, longestHeld };
}

test.each([
  ["on a normal day", [], FRAME],
  ["when everyone waits in the plaza", ["windmill", "watermill", "market"], FRAME],
  ["at four times the speed", [], FRAME * 4],
] as [string, PlaceId[], number][])("nobody shakes or gets stuck %s", (_, closed, frame) => {
  const { shaking, longestHeld } = watch(closed, frame);
  expect(shaking).toBeLessThan(0.02);
  expect(longestHeld).toBeLessThan(2.5);
});

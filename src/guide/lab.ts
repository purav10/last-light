import { createCity, GUILT, MAX_WEAR, type City, type Controls, type Temperament } from "../sim/city.ts";
import type { CityEvent, Move } from "../sim/events.ts";
import { findPlace } from "../sim/failure.ts";
import { runManagers, type Decision } from "../sim/managers.ts";

export const SUBJECT = "market";
export const NEIGHBOUR = "watermill";

/** One manager on one day, with everything that sways them. */
export interface Trial {
  manager: Temperament;
  /** How healthy their place really is, in percent. */
  health: number;
  /** Whether the place next door is falling apart. */
  neighbourWorn: boolean;
  controls: Controls;
}

export interface Outcome {
  decision: Decision;
  city: City;
  today: CityEvent[];
}

/** The market chooses first on day 2. Day 7 would do too. */
const DAYS = [2, 7] as const;
const PLENTY = 100;

/** Runs the real rules once. `round` only makes the day new, so that the scene is acted out again. */
export function runTrial({ manager, health, neighbourWorn, controls }: Trial, round = 0): Outcome {
  const city: City = { ...createCity(1), day: DAYS[round % 2]!, money: PLENTY, controls, storms: [] };
  for (const place of city.places) {
    const wear = place.id === SUBJECT ? MAX_WEAR - health : place.id === NEIGHBOUR ? (neighbourWorn ? 75 : 10) : 20;
    Object.assign(place, { trueWear: wear, reportedWear: wear, manager: place.id === SUBJECT ? manager : "keeper" });
    place.guilt = GUILT[place.manager];
  }
  let decision: Decision | undefined;
  let after: City | undefined;
  const events = runManagers(city, (next) => {
    if (decision) after ??= structuredClone(city);
    else decision = structuredClone(next);
  });
  return { decision: decision!, city: after!, today: events.filter(({ place }) => place === SUBJECT) };
}

export const claimed = ({ city }: Outcome) => ({
  truth: MAX_WEAR - findPlace(city, SUBJECT).trueWear,
  report: MAX_WEAR - findPlace(city, SUBJECT).reportedWear,
});

const pay = (controls: Partial<Controls>): Controls => ({ repairPay: 0, reportBonus: 0, breakdownFine: 0, sharedBonus: 0, ...controls });

export interface Lesson {
  move: Exclude<Move, "idle">;
  lesson: string;
  trial: Trial;
}

export const LESSONS: Lesson[] = [
  { move: "paint", lesson: "You paid for good reports. You got a good report.",
    trial: { manager: "operator", health: 55, neighbourWorn: false, controls: pay({ reportBonus: 3 }) } },
  { move: "patch", lesson: "You paid for repairs. You got the cheapest one, and it falls off in 3 days.",
    trial: { manager: "operator", health: 55, neighbourWorn: false, controls: pay({ repairPay: 5 }) } },
  { move: "sabotage", lesson: "Nothing needed mending, so they broke it to get paid for a repair.",
    trial: { manager: "operator", health: 75, neighbourWorn: false, controls: pay({ repairPay: 5 }) } },
  { move: "steal", lesson: "You fined breakdowns. Robbing a neighbour was cheaper than working.",
    trial: { manager: "operator", health: 10, neighbourWorn: false, controls: pay({ breakdownFine: 5 }) } },
  { move: "repair", lesson: "The same fine, but this one fears it days ahead and mends the place properly.",
    trial: { manager: "survivor", health: 35, neighbourWorn: false, controls: pay({ breakdownFine: 5 }) } },
  { move: "help", lesson: "Everyone earns when all five places work, so they save the neighbour.",
    trial: { manager: "operator", health: 75, neighbourWorn: true, controls: pay({ sharedBonus: 3 }) } },
];

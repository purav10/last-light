import type { Place, PlaceId, Temperament } from "../sim/city.ts";
import type { Act } from "./acts.ts";
import { near, PLAZA, REST, roadTo, VISIT_SPOTS, WORK, type Point } from "./layout.ts";
import { HURRY, SPRINT, type Step } from "./steps.ts";

export const NEGLECTED_FROM_WEAR = 55;
const SIDE: Point = [2.7, 0.9];
const YARD: Point = [1.1, 3.6];

const towardsCamera = ([x, z]: Point): Point => [x + 2, z + 2];

/** What a manager does about today's decision. Runs once, then they go back to their routine. */
export function actSteps(place: Place, act: Act, target: PlaceId | null, justFailed: boolean): Step[] {
  const { id } = place;
  const [rest, work, building] = [near(id, REST), near(id, WORK), near(id, [0, 0])];
  const visitor = near(id, VISIT_SPOTS[id]);
  const hammering = (seconds: number, speed = 1.15): Step => ({ to: work, look: building, clip: "TreeChopping_Loop", hold: "hammer", speed, seconds });

  switch (act) {
    case "repair":
      return [hammering(3.2)];
    case "patch":
      return [{ to: near(id, SIDE), clip: "PickUp_Table", seconds: 0.7, look: building }, hammering(1.3, 1.5)];
    case "hide":
      return [
        { to: work, look: building, clip: "Interact", hold: "brush", speed: 1.4, seconds: 2.2 },
        { look: towardsCamera(work), clip: "Idle_FoldArms_Loop", seconds: 1.2 },
      ];
    case "sabotage":
      return [
        { to: work, look: towardsCamera(work), clip: "Idle_No_Loop", speed: 1.6, seconds: 0.8 },
        hammering(1.8, 1.8),
      ];
    case "steal":
      return target ? [
        { to: near(target, [REST[0] + 0.5, REST[1] - 1.3]), pace: SPRINT, look: near(target, [0, 0]), clip: "PickUp_Table", speed: 1.3, seconds: 0.55 },
        { to: work, pace: SPRINT * 0.8, carry: "beam", look: building, clip: "PickUp_Table", seconds: 0.5 },
        hammering(0.8, 1.5),
      ] : [];
    case "help":
      return target ? [{ to: near(target, [WORK[0] + 1, WORK[1] + 0.2]), pace: SPRINT * 0.8, look: near(target, [0, 0]), clip: "TreeChopping_Loop", hold: "hammer", seconds: 1.6 }] : [];
    case "caught":
      return [{ to: rest, look: visitor, clip: "Idle_No_Loop", speed: 1.2, seconds: 3.5 }];
    case "scared":
      return [{ to: near(id, [WORK[0], WORK[1] + 0.8]), look: building, clip: "Idle_No_Loop", seconds: 3.2 }];
    case "panic":
      return justFailed ? [
        { look: building, clip: "Hit_Chest", seconds: 0.35, urgent: true },
        { to: near(id, [-1.6, 3.4]), pace: HURRY, clip: "Idle_No_Loop", speed: 1.5, seconds: 0.4, look: building },
        { to: near(id, [2.6, 3]), pace: HURRY, clip: "Idle_Rail_Call", seconds: 1.8, look: towardsCamera(rest) },
      ] : [];
    case "idle":
      return [];
  }
}

/** What they do with the rest of the day. */
export function managerRoutine(place: Place, manager: Temperament): Step[] {
  const { id } = place;
  const [rest, work, side, yard, building] = [near(id, REST), near(id, WORK), near(id, SIDE), near(id, YARD), near(id, [0, 0])];
  if (place.darkDays > 0) {
    return [
      { to: work, look: building, clip: "Fixing_Kneeling", seconds: 5 },
      { to: yard, carry: "beam", look: building, clip: "PickUp_Table", seconds: 0.8 },
      { to: work, look: building, clip: "TreeChopping_Loop", hold: "hammer", seconds: 4 },
    ];
  }
  if (place.trueWear > NEGLECTED_FROM_WEAR) {
    return [
      { to: rest, look: towardsCamera(rest), clip: "Idle_FoldArms_Loop", seconds: 5 },
      { look: building, clip: "Idle_No_Loop", seconds: 2.4 },
    ];
  }
  const routines: Record<Temperament, Step[]> = {
    keeper: [
      { to: side, look: building, clip: "Interact", seconds: 2 },
      { to: yard, look: near(id, [1.4, 5]), clip: "Farm_Harvest", seconds: 2.5 },
      { to: rest, carry: "crate", look: towardsCamera(rest), clip: "Idle_Loop", seconds: 2.5 },
    ],
    operator: [
      { to: rest, look: towardsCamera(rest), clip: "Idle_FoldArms_Loop", seconds: 5 },
      { to: yard, look: building, clip: "Idle_Loop", seconds: 2.5 },
    ],
    survivor: [
      { to: rest, look: near(id, [6, 1]), clip: "Idle_Loop", seconds: 1.6 },
      { to: near(id, [-0.6, 3.5]), look: near(id, [-5, 5]), clip: "Idle_Loop", seconds: 1.4 },
      { to: side, look: building, clip: "Interact", seconds: 2 },
    ],
  };
  return routines[manager];
}

export const MAYOR_HOME: Point = [PLAZA[0] + 1.3, PLAZA[1] + 0.9];
const STROLL: Point = [PLAZA[0] + 2.2, PLAZA[1] - 1];

/** The mayor hurries to whichever place was chosen, and strolls around the plaza until then. */
export function mayorRoutine(place: PlaceId | null, visiting: boolean): Step[] {
  if (!place) {
    return [
      { to: MAYOR_HOME, look: [MAYOR_HOME[0] + 2, MAYOR_HOME[1] + 2], clip: "Idle_Loop", seconds: 4 },
      { to: STROLL, look: [STROLL[0] + 3, STROLL[1] + 1], clip: "Idle_FoldArms_Loop", seconds: 3 },
    ];
  }
  return [{
    to: near(place, VISIT_SPOTS[place]), via: roadTo(place).slice(0, 2), pace: HURRY,
    look: near(place, visiting ? REST : [0, 0]), clip: visiting ? "Idle_Talking_Loop" : "Idle_FoldArms_Loop", seconds: 1e6,
  }];
}

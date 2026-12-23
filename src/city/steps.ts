import type { Point } from "./layout.ts";
import type { Clip } from "./Person.tsx";
import type { Thing } from "./Things.tsx";

/** Go somewhere, then do something there. */
export interface Step {
  to?: Point;
  /** Points on the road to pass on the way. */
  via?: Point[];
  pace?: number;
  carry?: Thing;
  clip: Clip;
  speed?: number;
  seconds: number;
  look?: Point;
  hold?: Thing;
  /** Drops everything for this, even a delivery. */
  urgent?: boolean;
}

export const WALK = 1.9;
export const HURRY = 4.6;
export const SPRINT = 7.4;

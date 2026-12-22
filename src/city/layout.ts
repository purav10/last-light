import type { PlaceId } from "../sim/city.ts";

export type Point = [x: number, z: number];

/** Turns "right and down on screen" into world coordinates, since the camera looks along the diagonal. */
export const onScreen = (right: number, down: number): Point =>
  [(right + down) * Math.SQRT1_2, (down - right) * Math.SQRT1_2];

export const PLAZA = onScreen(1.6, -0.4);

export const POSITIONS: Record<PlaceId, Point> = {
  windmill: onScreen(-3.6, -7.2),
  watermill: onScreen(9.6, -5.4),
  market: onScreen(9, 5.9),
  infirmary: onScreen(-1.8, 7.6),
  homes: onScreen(-11.2, 1.4),
};

/** Where the mayor stands during a visit, relative to the middle of the place. */
export const VISIT_SPOTS: Record<PlaceId, Point> = {
  windmill: onScreen(2.6, 3.2),
  watermill: onScreen(-3.4, 2.4),
  market: onScreen(-3.6, 2.2),
  infirmary: onScreen(3.2, 2),
  homes: onScreen(3.6, 2.4),
};

export const LABEL_SPOT: Point = onScreen(-0.3, 5.1);

/** Where managers stand, relative to the middle of their place. */
export const REST: Point = [2.2, 2.7];
export const WORK: Point = [-0.1, 2.6];

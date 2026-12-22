import type { PlaceId } from "../sim/city.ts";

export type Point = [x: number, z: number];

export const BOARD = 27;
export const RING = 3.7;
export const OUTER_RING = 11.2;

export const POSITIONS: Record<PlaceId, Point> = {
  windmill: [-7.2, -7.2],
  watermill: [7.2, -7.2],
  market: [7.4, 0],
  infirmary: [7.2, 7.2],
  homes: [-7.2, 7.2],
};

export const SIGN_HEIGHTS: Record<PlaceId, number> = {
  windmill: 6.4,
  watermill: 5.6,
  market: 3.7,
  infirmary: 6.2,
  homes: 4.4,
};

/** Where managers stand, relative to the middle of their place. */
export const REST: Point = [2.2, 2.7];
export const WORK: Point = [-0.1, 2.6];

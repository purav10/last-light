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
export const WORK: Point = [0.1, 2.5];

export const near = (place: PlaceId, [dx, dz]: Point): Point => [POSITIONS[place][0] + dx, POSITIONS[place][1] + dz];

/** The road from the plaza to a place. The ground draws it and the villagers walk along it. */
export function roadTo(place: PlaceId): Point[] {
  const [px, pz] = PLAZA;
  const [x, z] = near(place, [0.9, 2.4]);
  const bend = PLACE_ORDER.indexOf(place) % 2 ? 1.1 : -1.1;
  return [[px, pz], [(px + x) / 2 + bend, (pz + z) / 2 + bend * 0.6], [x, z]];
}

const PLACE_ORDER: PlaceId[] = ["windmill", "watermill", "market", "infirmary", "homes"];

export interface Obstacle {
  at: Point;
  radius: number;
}

export const WELL = onScreen(0.2, 0.6);

/** Nobody walks through these. */
export const OBSTACLES: Obstacle[] = [
  ...PLACE_ORDER.map((id) => ({ at: POSITIONS[id], radius: 2.2 })),
  { at: WELL, radius: 0.9 },
];

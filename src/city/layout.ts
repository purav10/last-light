import type { PlaceId } from "../sim/city.ts";

export type Point = [x: number, z: number];

export const BOARD = 25;
export const RING = 3.7;
export const OUTER_RING = 11.2;

export const POSITIONS: Record<PlaceId, Point> = {
  power: [-7.2, -7.2],
  water: [7.2, -7.2],
  trams: [0, 0],
  hospital: [7.2, 7.2],
  homes: [-7.2, 7.2],
};

export const SIGN_POSITIONS: Record<PlaceId, [x: number, y: number, z: number]> = {
  power: [-7.2, 7.4, -7.2],
  water: [7.2, 6.2, -7.2],
  trams: [0, 4.3, 0],
  hospital: [12.2, 0, 12.2],
  homes: [-7.2, 4.1, 7.2],
};

const square = (half: number): Point[] => [
  [-half, -half], [half, -half], [half, half], [-half, half], [-half, -half],
];

export const TRAM_ROUTE = square(RING);
export const CAR_ROUTE = square(OUTER_RING);

export function crewRoute(place: PlaceId): Point[] {
  if (place === "trams") return [[RING, 0], [2.4, 0]];
  const [x, z] = POSITIONS[place];
  const side = Math.sign(z);
  return [[0, side * RING], [0, z], [Math.sign(x) * 3.9, z]];
}

/** Finds the point a share (0 to 1) of the way along a route, and the direction of travel. */
export function alongRoute(route: Point[], share: number): { x: number; z: number; angle: number } {
  const legs = route.slice(1).map((to, i) => {
    const from = route[i]!;
    return { from, to, length: Math.hypot(to[0] - from[0], to[1] - from[1]) };
  });
  let left = Math.min(1, Math.max(0, share)) * legs.reduce((sum, leg) => sum + leg.length, 0);
  for (const [i, { from, to, length }] of legs.entries()) {
    if (left > length && i < legs.length - 1) {
      left -= length;
      continue;
    }
    const part = Math.min(1, left / length);
    return {
      x: from[0] + (to[0] - from[0]) * part,
      z: from[1] + (to[1] - from[1]) * part,
      angle: Math.atan2(to[0] - from[0], to[1] - from[1]),
    };
  }
  throw new Error("A route needs at least two points");
}

import type { PlaceId } from "../sim/city.ts";

export type Point = [x: number, z: number];
type Position = [x: number, y: number, z: number];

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

export const SIGN_POSITIONS: Record<PlaceId, Position> = {
  power: [-7.2, 7.2, -7.2],
  water: [7.2, 6, -7.2],
  trams: [1.7, 4.5, -1.1],
  hospital: [7.2, 5, 7.2],
  homes: [-7.2, 4, 7.2],
};

interface Stage {
  rest: Point;
  work: Point;
  floor: number;
  banner: { at: Position; width: number };
}

/** Where each manager stands and where their cover-up banner hangs, relative to the building. */
export const STAGES: Record<PlaceId, Stage> = {
  power: { rest: [2.2, 3.4], work: [-0.4, 3], floor: 0.07, banner: { at: [-0.4, 1.75, 2.24], width: 2.9 } },
  water: { rest: [2.5, 3.4], work: [0.5, 3.1], floor: 0.07, banner: { at: [1.3, 1.25, 2.48], width: 2.1 } },
  trams: { rest: [1.7, 1.75], work: [-0.7, 1.7], floor: 0.24, banner: { at: [-0.4, 1.35, 1.1], width: 2.2 } },
  hospital: { rest: [-0.3, 3.1], work: [-1.3, 1.5], floor: 0.07, banner: { at: [-1.2, 2.1, 0.5], width: 2.1 } },
  homes: { rest: [2.7, 3.3], work: [0.3, 3], floor: 0.07, banner: { at: [0.2, 1.05, 2.18], width: 1.5 } },
};

export function crewRoute(place: PlaceId): Point[] {
  if (place === "trams") return [[OUTER_RING, 0], [3, 0]];
  const [x, z] = POSITIONS[place];
  return [[0, Math.sign(z) * (RING - 0.6)], [0, z], [Math.sign(x) * 3.7, z]];
}

import type { PlaceId } from "../sim/city.ts";
import { near, PLAZA, roadTo, type Point } from "./layout.ts";
import type { PersonName } from "./models.ts";
import type { Step } from "./steps.ts";
import type { Thing } from "./Things.tsx";

export interface Job {
  who: PersonName;
  tint: string;
  from: PlaceId;
  to: PlaceId;
  cargo: Thing;
  /** Their own spots at both ends, so that nobody has to share one. */
  spots: [pick: number, drop: number];
  /** Where on the round they are when the game opens, from 0 to 1. */
  begins: number;
}

export const JOBS: Job[] = [
  { who: "man", tint: "#ffffff", from: "windmill", to: "market", cargo: "sack", spots: [0, 0], begins: 0.35 },
  { who: "woman", tint: "#ffffff", from: "watermill", to: "infirmary", cargo: "bucket", spots: [0, 0], begins: 0.6 },
  { who: "farmer", tint: "#ffffff", from: "market", to: "homes", cargo: "crate", spots: [1, 0], begins: 0.55 },
  { who: "baker", tint: "#ffffff", from: "windmill", to: "homes", cargo: "sack", spots: [1, 1], begins: 0.8 },
  { who: "farmer", tint: "#f0dcc4", from: "watermill", to: "homes", cargo: "bucket", spots: [1, 2], begins: 0.2 },
  { who: "woman", tint: "#dfe3d6", from: "market", to: "infirmary", cargo: "crate", spots: [2, 1], begins: 0.3 },
  { who: "man", tint: "#f0e2c8", from: "windmill", to: "infirmary", cargo: "sack", spots: [2, 2], begins: 0.9 },
];

const DOORSTEPS: Point[] = [[3.6, 1.7], [3.9, 0.5], [3.4, 3.4]];

/** Keeps to one side, so people coming the other way have room. */
function road(from: PlaceId, to: PlaceId): Point[] {
  const middle = [...sample(from).reverse(), ...sample(to)];
  return middle.map(([x, z], i) => {
    const [ax, az] = middle[Math.max(0, i - 1)]!;
    const [bx, bz] = middle[Math.min(middle.length - 1, i + 1)]!;
    const length = Math.hypot(bx - ax, bz - az) || 1;
    return [x - ((bz - az) / length) * 0.6, z + ((bx - ax) / length) * 0.6];
  });
}

/** Skips the very middle of the plaza, where everyone would meet. */
function sample(place: PlaceId): Point[] {
  const [start, bend, end] = roadTo(place) as [Point, Point, Point];
  return [0.22, 0.5, 0.78].map((t) => [
    (1 - t) ** 2 * start[0] + 2 * t * (1 - t) * bend[0] + t * t * end[0],
    (1 - t) ** 2 * start[1] + 2 * t * (1 - t) * bend[1] + t * t * end[1],
  ]);
}

export function startOf({ from, to, begins }: Job): Point {
  const way = road(to, from);
  return way[Math.floor(begins * (way.length - 1))]!;
}

/** Haul goods back and forth while the place that makes them works. Otherwise wait in the plaza. */
export function jobRoutine({ from, to, cargo, spots }: Job, number: number, open: boolean): Step[] {
  if (!open) {
    const angle = number * 0.9 + 0.4;
    const spot: Point = [PLAZA[0] + Math.sin(angle) * 1.9, PLAZA[1] + Math.cos(angle) * 1.9];
    return [
      { to: spot, look: near(from, [0, 0]), clip: number % 2 ? "Idle_FoldArms_Loop" : "Idle_Loop", seconds: 5 + number * 0.4 },
      { look: PLAZA, clip: number % 2 ? "Idle_Talking_Loop" : "Idle_No_Loop", seconds: 3 + number * 0.3 },
    ];
  }
  const [pick, drop] = spots.map((spot) => DOORSTEPS[spot]!) as [Point, Point];
  return [
    { to: near(from, pick), via: road(to, from), look: near(from, [0.6, 0]), clip: "PickUp_Table", seconds: 0.8 },
    { to: near(to, drop), via: road(from, to), carry: cargo, pace: 1.6, look: near(to, [0.6, 0]), clip: "PickUp_Table", seconds: 0.8 },
  ];
}

import { useMemo } from "react";
import type { PlaceId } from "../sim/city.ts";
import { Actor, type Step } from "./Actor.tsx";
import { near, PLAZA, roadTo, type Point } from "./layout.ts";
import type { PersonName } from "./models.ts";
import type { Thing } from "./Things.tsx";

interface Job {
  who: PersonName;
  tint: string;
  from: PlaceId;
  to: PlaceId;
  cargo: Thing;
  /** Where on the round they are when the game opens, from 0 to 1. */
  begins: number;
}

const JOBS: Job[] = [
  { who: "man", tint: "#ffffff", from: "windmill", to: "market", cargo: "sack", begins: 0.35 },
  { who: "woman", tint: "#ffffff", from: "watermill", to: "infirmary", cargo: "bucket", begins: 0.6 },
  { who: "farmer", tint: "#ffffff", from: "market", to: "homes", cargo: "crate", begins: 0.55 },
  { who: "baker", tint: "#ffffff", from: "windmill", to: "homes", cargo: "sack", begins: 0.8 },
  { who: "farmer", tint: "#f0dcc4", from: "watermill", to: "homes", cargo: "bucket", begins: 0.2 },
  { who: "woman", tint: "#dfe3d6", from: "market", to: "infirmary", cargo: "crate", begins: 0.3 },
  { who: "man", tint: "#f0e2c8", from: "windmill", to: "infirmary", cargo: "sack", begins: 0.9 },
];

const DOORSTEPS: Point[] = [[3.2, 1.9], [3.7, 0.9], [1.2, 3.3]];
const NOTHING: Step[] = [];

/** Keeps to one side, so people coming the other way have room. */
function road(from: PlaceId, to: PlaceId): Point[] {
  const middle = [...sample(from).reverse(), ...sample(to)];
  return middle.map(([x, z], i) => {
    const [ax, az] = middle[Math.max(0, i - 1)]!;
    const [bx, bz] = middle[Math.min(middle.length - 1, i + 1)]!;
    const length = Math.hypot(bx - ax, bz - az) || 1;
    return [x - ((bz - az) / length) * 0.42, z + ((bx - ax) / length) * 0.42];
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

/** Goods only move while the places that make them work, so a breakdown empties the roads. */
export function Villagers({ working, rate, calm }: { working: Record<PlaceId, boolean>; rate: number; calm: boolean }) {
  return JOBS.map((job, i) => <Villager key={i} job={job} number={i} open={working[job.from]} rate={rate} calm={calm} />);
}

function Villager({ job, number, open, rate, calm }: { job: Job; number: number; open: boolean; rate: number; calm: boolean }) {
  const { from, to, cargo, begins } = job;
  const routine = useMemo((): Step[] => {
    if (!open) {
      const angle = number * 0.9 + 0.4;
      const spot: Point = [PLAZA[0] + Math.sin(angle) * 1.9, PLAZA[1] + Math.cos(angle) * 1.9];
      return [
        { to: spot, look: near(from, [0, 0]), clip: number % 2 ? "Idle_FoldArms_Loop" : "Idle_Loop", seconds: 5 + number * 0.4 },
        { look: PLAZA, clip: number % 2 ? "Idle_Talking_Loop" : "Idle_No_Loop", seconds: 3 + number * 0.3 },
      ];
    }
    const step = DOORSTEPS[(number + Math.floor(number / 3)) % DOORSTEPS.length]!;
    return [
      { to: near(from, step), via: road(to, from), look: near(from, [0.6, 0]), clip: "PickUp_Table", seconds: 0.8 },
      { to: near(to, step), via: road(from, to), carry: cargo, pace: 1.6, look: near(to, [0.6, 0]), clip: "PickUp_Table", seconds: 0.8 },
    ];
  }, [open, from, to, cargo, number]);
  const start = useMemo(() => {
    const way = road(to, from);
    return way[Math.floor(begins * (way.length - 1))]!;
  }, [begins, from, to]);
  return <Actor name={job.who} tint={job.tint} steps={NOTHING} routine={routine} start={start} rate={rate} calm={calm} />;
}

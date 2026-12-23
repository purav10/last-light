import { useMemo } from "react";
import type { PlaceId } from "../sim/city.ts";
import { Actor } from "./Actor.tsx";
import { jobRoutine, JOBS, startOf } from "./jobs.ts";
import type { Step } from "./steps.ts";

const NOTHING: Step[] = [];

/** Goods only move while the places that make them work, so a breakdown empties the roads. */
export function Villagers({ working, rate, calm }: { working: Record<PlaceId, boolean>; rate: number; calm: boolean }) {
  return JOBS.map((_, i) => <Villager key={i} number={i} open={working[JOBS[i]!.from]} rate={rate} calm={calm} />);
}

function Villager({ number, open, rate, calm }: { number: number; open: boolean; rate: number; calm: boolean }) {
  const job = JOBS[number]!;
  const routine = useMemo(() => jobRoutine(job, number, open), [job, number, open]);
  return <Actor name={job.who} tint={job.tint} steps={NOTHING} routine={routine} start={startOf(job)} rate={rate} calm={calm} />;
}

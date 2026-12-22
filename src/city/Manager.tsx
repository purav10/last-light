import { useMemo } from "react";
import type { Place, PlaceId } from "../sim/city.ts";
import type { Act } from "./acts.ts";
import { Actor } from "./Actor.tsx";
import { near, REST } from "./layout.ts";
import { actSteps, managerRoutine, NEGLECTED_FROM_WEAR } from "./scripts.ts";

interface Props {
  place: Place;
  day: number;
  act: Act;
  /** The neighbour they rob or help today. */
  target: PlaceId | null;
  justFailed: boolean;
  rate: number;
  calm: boolean;
}

export function Manager({ place, day, act, target, justFailed, rate, calm }: Props) {
  // A new day is a new script, even when the same thing happens again.
  const steps = useMemo(() => actSteps(place, act, target, justFailed), [day, act, target, justFailed, place.id]);
  const routine = useMemo(() => managerRoutine(place, place.manager), [place.id, place.manager, place.darkDays > 0, place.trueWear > NEGLECTED_FROM_WEAR]);
  return <Actor name={place.manager} steps={steps} routine={routine} start={near(place.id, REST)} rate={rate} calm={calm} />;
}

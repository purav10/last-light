import { useMemo } from "react";
import type { PlaceId } from "../sim/city.ts";
import { Actor } from "./Actor.tsx";
import { Cape } from "./Cape.tsx";
import { mayorRoutine, MAYOR_HOME } from "./scripts.ts";
import type { Step } from "./steps.ts";

/** The player. Hurries to whichever place was chosen, and strolls around the plaza until then. */
export function Mayor({ place, visiting, calm }: { place: PlaceId | null; visiting: boolean; calm: boolean }) {
  const routine = useMemo(() => mayorRoutine(place, visiting), [place, visiting]);
  return (
    <Actor name="mayor" steps={NOTHING} routine={routine} start={MAYOR_HOME} rate={1} calm={calm}>
      {(body) => <Cape body={body} calm={calm} />}
    </Actor>
  );
}

const NOTHING: Step[] = [];

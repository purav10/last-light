import { useMemo } from "react";
import type { PlaceId } from "../sim/city.ts";
import { Actor, HURRY, type Step } from "./Actor.tsx";
import { Cape } from "./Cape.tsx";
import { near, PLAZA, REST, roadTo, VISIT_SPOTS, type Point } from "./layout.ts";

const HOME: Point = [PLAZA[0] + 1.3, PLAZA[1] + 0.9];
const STROLL: Point = [PLAZA[0] + 2.2, PLAZA[1] - 1];

/** The player. Hurries to whichever place was chosen, and strolls around the plaza until then. */
export function Mayor({ place, visiting, calm }: { place: PlaceId | null; visiting: boolean; calm: boolean }) {
  const routine = useMemo((): Step[] => {
    if (!place) {
      return [
        { to: HOME, look: [HOME[0] + 2, HOME[1] + 2], clip: "Idle_Loop", seconds: 4 },
        { to: STROLL, look: [STROLL[0] + 3, STROLL[1] + 1], clip: "Idle_FoldArms_Loop", seconds: 3 },
      ];
    }
    return [{
      to: near(place, VISIT_SPOTS[place]), via: roadTo(place).slice(0, 2), pace: HURRY,
      look: near(place, visiting ? REST : [0, 0]), clip: visiting ? "Idle_Talking_Loop" : "Idle_FoldArms_Loop", seconds: 1e6,
    }];
  }, [place, visiting]);
  return (
    <Actor name="mayor" steps={NOTHING} routine={routine} start={HOME} rate={1} calm={calm}>
      {(body) => <Cape body={body} calm={calm} />}
    </Actor>
  );
}

const NOTHING: Step[] = [];

import type { Place, PlaceId } from "../sim/city.ts";
import type { CityEvent } from "../sim/events.ts";

export type Act = "panic" | "caught" | "hide" | "repair" | "idle";

export interface Timing {
  start: number;
  work: number;
  end: number;
}

export const WALK_SECONDS = 0.55;
export const VAN_ARRIVES = 1.3;

export function actFor(place: Place, today: CityEvent[]): Act {
  if (place.darkDays > 0) return "panic";
  const did = (type: CityEvent["type"]) => today.some((event) => event.type === type && event.place === place.id);
  if (did("caught")) return "caught";
  if (did("hid")) return "hide";
  if (did("repaired")) return "repair";
  return "idle";
}

const ORDER: PlaceId[] = ["trams", "power", "homes", "water", "hospital"];

/** Staggers the managers so that the eye can follow them one after another. */
export function timingFor(act: Act, id: PlaceId): Timing {
  const start = (act === "repair" ? VAN_ARRIVES : 0.4) + ORDER.indexOf(id) * 0.28;
  const work = start + WALK_SECONDS;
  return { start, work, end: work + 2.1 };
}

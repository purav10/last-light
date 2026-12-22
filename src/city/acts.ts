import type { Place, PlaceId } from "../sim/city.ts";
import type { CityEvent } from "../sim/events.ts";

export type Act = "panic" | "caught" | "hide" | "repair" | "patch" | "steal" | "sabotage" | "help" | "scared" | "idle";

export interface Timing {
  start: number;
  work: number;
  end: number;
}

/** Roughly how long people take to get to work, so that buildings react when the hammer lands. */
export const WALK_SECONDS = 1.35;
const VISIT_SECONDS = 3.2;

const ACTS: [CityEvent["type"], Act][] = [
  ["caught", "caught"], ["steal", "steal"], ["sabotage", "sabotage"], ["paint", "hide"],
  ["help", "help"], ["patch", "patch"], ["repair", "repair"], ["refused", "scared"],
];

export function actFor(place: Place, today: CityEvent[]): Act {
  if (place.darkDays > 0) return "panic";
  const mine = today.filter((event) => event.place === place.id);
  return ACTS.find(([type]) => mine.some((event) => event.type === type))?.[1] ?? "idle";
}

/** The neighbour this manager runs to today. */
export function targetFor(place: Place, today: CityEvent[]): PlaceId | null {
  return today.find((event) => event.place === place.id && event.other)?.other ?? null;
}

export function walkSeconds(act: Act): number {
  return act === "steal" || act === "help" ? VISIT_SECONDS : WALK_SECONDS;
}

export function timingFor(act: Act): Timing {
  const work = walkSeconds(act);
  const lasts: Partial<Record<Act, number>> = { steal: 0.55, help: 1.6, patch: 1.3, sabotage: 2.6 };
  return { start: 0, work, end: work + (lasts[act] ?? 3) };
}

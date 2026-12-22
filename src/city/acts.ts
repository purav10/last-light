import type { Place, PlaceId } from "../sim/city.ts";
import type { CityEvent } from "../sim/events.ts";

export type Act = "panic" | "caught" | "hide" | "repair" | "patch" | "steal" | "sabotage" | "help" | "scared" | "idle";

export interface Timing {
  start: number;
  work: number;
  end: number;
}

export const WALK_SECONDS = 0.55;
const VISIT_SECONDS = 1.15;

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

const ORDER: PlaceId[] = ["market", "windmill", "homes", "watermill", "infirmary"];

/** Staggers the managers so that the eye can follow them one after another. */
export function timingFor(act: Act, id: PlaceId): Timing {
  const start = (act === "repair" ? 0.7 : 0.4) + ORDER.indexOf(id) * 0.28;
  const work = start + walkSeconds(act);
  return { start, work, end: work + (act === "steal" ? 1.1 : act === "help" ? 2 : 2.6) };
}

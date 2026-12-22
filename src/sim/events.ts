import type { PlaceId } from "./city.ts";

export type Move = "idle" | "repair" | "help" | "patch" | "steal" | "paint" | "sabotage";

export interface CityEvent {
  type: Exclude<Move, "idle"> | "refused" | "loosened" | "visited" | "caught" | "failed" | "restored" | "storm";
  day: number;
  place: PlaceId;
  /** The neighbour who was helped or robbed. */
  other?: PlaceId;
  /** True wear just before a repair, or the wear kept secret before a breakdown. */
  wear?: number;
}

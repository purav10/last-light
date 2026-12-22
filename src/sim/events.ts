import type { PlaceId } from "./city.ts";

export interface CityEvent {
  type: "repaired" | "failed" | "restored";
  day: number;
  place: PlaceId;
}

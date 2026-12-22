import type { PlaceId } from "./city.ts";

export interface CityEvent {
  type: "repaired" | "hid" | "visited" | "caught" | "failed" | "restored" | "storm";
  day: number;
  place: PlaceId;
}

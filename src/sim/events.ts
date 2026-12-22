import type { PlaceId } from "./city.ts";

export interface CityEvent {
  type: "repaired" | "hid" | "caught" | "failed" | "restored";
  day: number;
  place: PlaceId;
}

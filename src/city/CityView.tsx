import type { City } from "../sim/city.ts";
import type { CityEvent } from "../sim/events.ts";

export interface CityViewProps {
  city: City;
  today: CityEvent[];
  /** 0 is paused, 1 is normal speed. */
  rate: number;
  dayLength: number;
}

export function CityView(_: CityViewProps) {
  return <div className="city" />;
}

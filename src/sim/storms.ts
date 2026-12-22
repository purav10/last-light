import { MAX_WEAR, type City, type Storm } from "./city.ts";
import type { CityEvent } from "./events.ts";
import { findPlace } from "./failure.ts";

export const STORM_WEAR = 25;
export const DAYS_OF_WARNING = 2;

export function stormAhead(city: City): Storm | null {
  return city.storms.find(({ day }) => day > city.day && day - city.day <= DAYS_OF_WARNING) ?? null;
}

export function runStorms(city: City): CityEvent[] {
  const storms = city.storms.filter(({ day }) => day === city.day);
  return storms.map(({ day, place: id }) => {
    const place = findPlace(city, id);
    if (place.darkDays === 0) {
      place.trueWear = Math.min(MAX_WEAR, place.trueWear + STORM_WEAR);
      place.reportedWear = Math.min(MAX_WEAR, place.reportedWear + STORM_WEAR);
    }
    return { type: "storm", day, place: id };
  });
}

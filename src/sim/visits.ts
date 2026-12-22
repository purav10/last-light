import { GUILT, type City } from "./city.ts";
import type { CityEvent } from "./events.ts";
import { findPlace } from "./failure.ts";

export const VISIT_REPAIR = 25;
export const HONEST_DAYS_AFTER_VISIT = 3;
const NOTICEABLE_LIE = 3;

/** The mayor goes to see for themselves, so nobody can lie about this place today. */
export function makeVisit(city: City): CityEvent[] {
  if (!city.visit) return [];
  const place = findPlace(city, city.visit);
  city.visit = null;

  const lying = place.trueWear - place.reportedWear > NOTICEABLE_LIE;
  if (place.darkDays > 1) {
    place.darkDays -= 1;
  } else if (place.darkDays === 0) {
    place.trueWear = Math.max(0, place.trueWear - VISIT_REPAIR);
    place.reportedWear = place.trueWear;
    place.guilt = GUILT[place.manager];
    place.looseOn = [];
    place.honestDays = HONEST_DAYS_AFTER_VISIT;
  }
  return [{ type: lying ? "caught" : "visited", day: city.day, place: place.id }];
}

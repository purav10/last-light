import { MAX_WEAR, type City } from "./city.ts";
import type { CityEvent } from "./events.ts";
import { failWornPlaces, isWorking, restorePlaces } from "./failure.ts";
import { collectFunding, runManagers } from "./managers.ts";
import { nextRandom } from "./random.ts";
import { runStorms } from "./storms.ts";
import { makeVisit } from "./visits.ts";

export const LAST_DAY = 30;

const BASE_WEAR = 7.5;
const EXTRA_WEAR_BY_END = 0.8;

export function wearSpeed(day: number): number {
  return 1 + EXTRA_WEAR_BY_END * (day / LAST_DAY);
}

export function passDay(city: City): CityEvent[] {
  if (city.day >= LAST_DAY) return [];
  city.day += 1;

  const restored = restorePlaces(city);
  wearDown(city);
  const storms = runStorms(city);
  collectFunding(city);
  const visited = makeVisit(city);
  const managed = runManagers(city);
  const failed = failWornPlaces(city);
  city.score += city.places.filter((place) => isWorking(city, place.id)).length;
  return [...restored, ...storms, ...visited, ...managed, ...failed];
}

function wearDown(city: City): void {
  for (const place of city.places) {
    const luck = 0.7 + 0.6 * nextRandom(city.random);
    if (place.darkDays > 0) continue;
    const wear = BASE_WEAR * wearSpeed(city.day) * luck;
    place.trueWear = Math.min(MAX_WEAR, place.trueWear + wear);
    place.reportedWear = Math.min(MAX_WEAR, place.reportedWear + wear);
  }
}

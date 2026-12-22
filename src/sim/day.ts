import { MAX_WEAR, type City } from "./city.ts";
import type { CityEvent } from "./events.ts";
import { failWornPlaces, isWorking, restorePlaces } from "./failure.ts";
import { collectFunding, reward, runManagers, type Decision } from "./managers.ts";
import { dailyWear, PATCH, SHARED_COINS } from "./moves.ts";
import { runStorms } from "./storms.ts";
import { makeVisit } from "./visits.ts";

export const LAST_DAY = 30;
/** The score that saves the village. */
export const GOAL = 120;

export function passDay(city: City, onDecision?: (decision: Decision) => void): CityEvent[] {
  if (city.day >= LAST_DAY) return [];
  city.day += 1;

  const restored = restorePlaces(city);
  const loosened = wearDown(city);
  const storms = runStorms(city);
  collectFunding(city);
  const visited = makeVisit(city);
  const managed = runManagers(city, onDecision);
  const failed = failWornPlaces(city);
  const working = city.places.filter((place) => isWorking(city, place.id)).length;
  city.score += working;
  if (working === city.places.length) reward(city, city.controls.sharedBonus * SHARED_COINS * city.places.length);
  return [...restored, ...loosened, ...storms, ...visited, ...managed, ...failed];
}

function wearDown(city: City): CityEvent[] {
  const events: CityEvent[] = [];
  const wear = dailyWear(city.day);
  for (const place of city.places) {
    if (place.darkDays > 0) continue;
    place.trueWear = Math.min(MAX_WEAR, place.trueWear + wear);
    place.reportedWear = Math.min(MAX_WEAR, place.reportedWear + wear);
    if (!place.looseOn.includes(city.day)) continue;
    place.looseOn = place.looseOn.filter((day) => day !== city.day);
    place.trueWear = Math.min(MAX_WEAR, place.trueWear + PATCH.looseWear);
    events.push({ type: "loosened", day: city.day, place: place.id });
  }
  return events;
}

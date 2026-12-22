import { GUILT, MAX_WEAR, PLACES, type City, type Place, type PlaceId } from "./city.ts";
import type { CityEvent } from "./events.ts";

export const DARK_DAYS = 5;
export const RESTORED_WEAR = 55;
export const KNOCK_ON_WEAR = 7;
export const HIDDEN_DAMAGE_SHARE = 0.3;

export function restorePlaces(city: City): CityEvent[] {
  const events: CityEvent[] = [];
  for (const place of city.places) {
    if (place.darkDays === 0) continue;
    place.darkDays -= 1;
    if (place.darkDays > 0) continue;
    place.trueWear = RESTORED_WEAR;
    place.reportedWear = RESTORED_WEAR;
    events.push({ type: "restored", day: city.day, place: place.id });
  }
  return events;
}

export function failWornPlaces(city: City): CityEvent[] {
  const events: CityEvent[] = [];
  for (const place of city.places) {
    if (place.darkDays > 0 || place.trueWear < MAX_WEAR) continue;

    const hidden = place.trueWear - place.reportedWear;
    place.darkDays = DARK_DAYS;
    place.reportedWear = place.trueWear;
    place.guilt = GUILT[place.manager];
    place.looseOn = [];
    damageDependents(city, place.id, KNOCK_ON_WEAR + Math.round(hidden * HIDDEN_DAMAGE_SHARE));
    events.push({ type: "failed", day: city.day, place: place.id, wear: hidden });
  }
  return events;
}

function damageDependents(city: City, failed: PlaceId, damage: number): void {
  for (const { id, needs } of PLACES) {
    if (!needs.includes(failed)) continue;
    const place = findPlace(city, id);
    if (place.darkDays === 0) place.trueWear = Math.min(MAX_WEAR, place.trueWear + damage);
  }
}

export function isWorking(city: City, id: PlaceId): boolean {
  if (findPlace(city, id).darkDays > 0) return false;
  const needs = PLACES.find((info) => info.id === id)?.needs ?? [];
  return needs.every((need) => isWorking(city, need));
}

export function findPlace(city: City, id: PlaceId): Place {
  const place = city.places.find((candidate) => candidate.id === id);
  if (!place) throw new Error(`Unknown place: ${id}`);
  return place;
}

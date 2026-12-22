import { MAX_WEAR, PLACES, type City, type Place, type PlaceId } from "./city.ts";
import { nextRandom } from "./random.ts";

export type CityEvent =
  | { type: "failed"; day: number; place: PlaceId }
  | { type: "restored"; day: number; place: PlaceId };

export const DARK_DAYS = 4;
export const RESTORED_WEAR = 50;
const SAFE_WEAR = 50;
const KNOCK_ON_WEAR = 6;
const HIDDEN_DAMAGE_SHARE = 0.35;

export function failureChance(wear: number): number {
  if (wear >= MAX_WEAR) return 1;
  if (wear <= SAFE_WEAR) return 0;
  const danger = (wear - SAFE_WEAR) / (MAX_WEAR - SAFE_WEAR);
  return 0.5 * danger * danger;
}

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
    const roll = nextRandom(city.random);
    if (place.darkDays > 0 || roll >= failureChance(place.trueWear)) continue;

    const hidden = place.trueWear - place.reportedWear;
    place.darkDays = DARK_DAYS;
    place.reportedWear = place.trueWear;
    damageDependents(city, place.id, KNOCK_ON_WEAR + hidden * HIDDEN_DAMAGE_SHARE);
    events.push({ type: "failed", day: city.day, place: place.id });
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

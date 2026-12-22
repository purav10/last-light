import type { City } from "./city.ts";
import { nextRandom } from "./random.ts";

export const LAST_DAY = 30;
export const MAX_WEAR = 100;

/** Average wear a place gains per day at the very start. */
const BASE_WEAR = 5;
/** How much faster decay is on the last day: 1.5 means 150% faster, or 2.5 times the base. */
const EXTRA_WEAR_BY_END = 1.5;

/** Moves the city forward one day. Does nothing once the game is over. */
export function passDay(city: City): void {
  if (city.day >= LAST_DAY) return;
  city.day += 1;

  const speed = 1 + EXTRA_WEAR_BY_END * (city.day / LAST_DAY);
  for (const place of city.places) {
    const luck = 0.7 + 0.6 * nextRandom(city.random); // from 0.7 to 1.3
    const wear = BASE_WEAR * speed * luck;
    // Everyone can see ordinary ageing, so the report rises too.
    place.trueWear = Math.min(MAX_WEAR, place.trueWear + wear);
    place.reportedWear = Math.min(MAX_WEAR, place.reportedWear + wear);
  }
}

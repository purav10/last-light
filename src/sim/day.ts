import type { City } from "./city.ts";
import { nextRandom } from "./random.ts";

export const LAST_DAY = 30;
export const MAX_WEAR = 100;

const BASE_WEAR = 5;
const EXTRA_WEAR_BY_END = 1.5;

export function passDay(city: City): void {
  if (city.day >= LAST_DAY) return;
  city.day += 1;

  const speed = 1 + EXTRA_WEAR_BY_END * (city.day / LAST_DAY);
  for (const place of city.places) {
    const luck = 0.7 + 0.6 * nextRandom(city.random);
    const wear = BASE_WEAR * speed * luck;
    place.trueWear = Math.min(MAX_WEAR, place.trueWear + wear);
    place.reportedWear = Math.min(MAX_WEAR, place.reportedWear + wear);
  }
}

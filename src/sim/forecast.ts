import type { City } from "./city.ts";
import { passDay } from "./day.ts";
import type { Decision } from "./managers.ts";
import { DAYS_OF_WARNING } from "./storms.ts";

/** The village as the reports describe it: no hidden damage, and no storm that hasn't been forecast. */
export function believedCity(city: City): City {
  const believed = structuredClone(city);
  believed.storms = believed.storms.filter(({ day }) => day <= city.day + DAYS_OF_WARNING);
  for (const place of believed.places) {
    place.trueWear = place.reportedWear;
    place.looseOn = [];
  }
  return believed;
}

/** What each manager would do tomorrow, and the score it leads to, if today's reports were true. If it turns out wrong, someone is lying. */
export function tomorrow(city: City): { decisions: Decision[]; score: number } {
  const decisions: Decision[] = [];
  const believed = believedCity(city);
  passDay(believed, (decision) => decisions.push(structuredClone(decision)));
  return { decisions, score: believed.score };
}

export const forecast = (city: City): Decision[] => tomorrow(city).decisions;

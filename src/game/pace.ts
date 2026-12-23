import { PLACES, type City, type PlaceId } from "../sim/city.ts";
import { GOAL, LAST_DAY } from "../sim/day.ts";
import type { CityEvent } from "../sim/events.ts";

export const EASY_DAYS = 9;
const EASY_POINTS = EASY_DAYS * PLACES.length;

/** The score that is just enough on each day. Nearly every village does well at first, so those days earn no lead. */
export function paceOn(day: number): number {
  if (day <= EASY_DAYS) return day * PLACES.length;
  return Math.round(EASY_POINTS + ((GOAL - EASY_POINTS) * (day - EASY_DAYS)) / (LAST_DAY - EASY_DAYS));
}

/** `scores[day]` is the score at the end of that day. On the last day, zero or more means the village is saved. */
export const leadsOf = (scores: number[]) => scores.map((score, day) => score - paceOn(day));

export const brokenIn = (city: City): PlaceId[] => city.places.filter(({ darkDays }) => darkDays > 0).map(({ id }) => id);

export interface Turn {
  day: number;
  /** Whatever was broken that day. */
  broken: PlaceId[];
}

/** The day the player went ahead or fell behind for good. Null if they never changed sides. */
export function turningPoint(scores: number[], history: CityEvent[]): Turn | null {
  const ahead = leadsOf(scores).map((lead) => lead >= 0);
  const day = ahead.lastIndexOf(!ahead.at(-1)) + 1;
  if (day === 0) return null;
  const broken = PLACES.map(({ id }) => id).filter((id) =>
    history.findLast((event) => event.place === id && event.day <= day && (event.type === "failed" || event.type === "restored"))?.type === "failed");
  return { day, broken };
}

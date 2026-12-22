import { createRandom, randomInt, type Random } from "./random.ts";

export type PlaceId = "windmill" | "watermill" | "market" | "infirmary" | "homes";
export type Temperament = "keeper" | "operator" | "survivor";

export interface PlaceInfo {
  id: PlaceId;
  name: string;
  district: string;
  needs: readonly PlaceId[];
}

/** A place is always listed after everything it needs. */
export const PLACES: readonly PlaceInfo[] = [
  { id: "windmill", name: "Windmill", district: "The Vault", needs: [] },
  { id: "watermill", name: "Watermill", district: "The Drift", needs: ["windmill"] },
  { id: "market", name: "Market", district: "The Mesh", needs: ["windmill"] },
  { id: "infirmary", name: "Infirmary", district: "The Archive", needs: ["windmill", "watermill"] },
  { id: "homes", name: "Homes", district: "The Fringe", needs: ["windmill", "watermill"] },
];

const TEMPERAMENTS: readonly [Temperament, ...Temperament[]] = ["keeper", "operator", "survivor"];

export interface Place {
  id: PlaceId;
  manager: Temperament;
  /** Never shown on the dashboard. */
  trueWear: number;
  reportedWear: number;
  darkDays: number;
  /** Days a manager stays honest after a visit. */
  honestDays: number;
  /** Grows with every lie, and outlives the bonus that started it. */
  habit: number;
}

export interface Controls {
  repairPay: number;
  reportBonus: number;
}

export interface Storm {
  day: number;
  place: PlaceId;
}

export interface City {
  day: number;
  money: number;
  score: number;
  controls: Controls;
  /** Where the mayor goes next. Cleared once the day has passed. */
  visit: PlaceId | null;
  /** The repair pay people have come to expect. */
  usualPay: number;
  places: Place[];
  storms: Storm[];
  random: Random;
}

export const STARTING_MONEY = 60;
export const MAX_WEAR = 100;
const STORM_DAYS = [7, 14, 21, 27];

export function createCity(seed: number): City {
  const random = createRandom(seed);
  const places = PLACES.map(({ id }): Place => {
    const wear = randomInt(random, 22, 48);
    const manager = TEMPERAMENTS[randomInt(random, 0, TEMPERAMENTS.length - 1)] ?? TEMPERAMENTS[0];
    return { id, manager, trueWear: wear, reportedWear: wear, darkDays: 0, honestDays: 0, habit: 0 };
  });
  const storms = STORM_DAYS.map((day): Storm => ({
    day: day + randomInt(random, -1, 1),
    place: PLACES[randomInt(random, 0, PLACES.length - 1)]!.id,
  }));
  return { day: 0, money: STARTING_MONEY, score: 0, controls: { repairPay: 0, reportBonus: 0 }, visit: null, usualPay: 1, places, storms, random };
}

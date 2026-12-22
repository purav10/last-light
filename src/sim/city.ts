import { createRandom, randomInt, type Random } from "./random.ts";

export type PlaceId = "power" | "water" | "trams" | "hospital" | "homes";
export type Temperament = "keeper" | "operator" | "survivor";

export interface PlaceInfo {
  id: PlaceId;
  name: string;
  district: string;
  needs: readonly PlaceId[];
}

/** A place is always listed after everything it needs. */
export const PLACES: readonly PlaceInfo[] = [
  { id: "power", name: "Power station", district: "The Vault", needs: [] },
  { id: "water", name: "Waterworks", district: "The Drift", needs: ["power"] },
  { id: "trams", name: "Trams", district: "The Mesh", needs: ["power"] },
  { id: "hospital", name: "Hospital", district: "The Archive", needs: ["power", "water"] },
  { id: "homes", name: "Homes", district: "The Fringe", needs: ["power", "water"] },
];

const TEMPERAMENTS: readonly [Temperament, ...Temperament[]] = ["keeper", "operator", "survivor"];

export interface Place {
  id: PlaceId;
  manager: Temperament;
  /** Never shown on the dashboard. */
  trueWear: number;
  reportedWear: number;
  darkDays: number;
  /** Days a manager stays honest after being caught. */
  honestDays: number;
}

export interface Controls {
  repairPay: number;
  reportBonus: number;
  audits: number;
}

export interface City {
  day: number;
  money: number;
  score: number;
  controls: Controls;
  places: Place[];
  random: Random;
}

export const STARTING_MONEY = 60;
export const MAX_WEAR = 100;

export function createCity(seed: number): City {
  const random = createRandom(seed);
  const places = PLACES.map(({ id }): Place => {
    const wear = randomInt(random, 22, 48);
    const manager = TEMPERAMENTS[randomInt(random, 0, TEMPERAMENTS.length - 1)] ?? TEMPERAMENTS[0];
    return { id, manager, trueWear: wear, reportedWear: wear, darkDays: 0, honestDays: 0 };
  });
  return { day: 0, money: STARTING_MONEY, score: 0, controls: { repairPay: 0, reportBonus: 0, audits: 0 }, places, random };
}

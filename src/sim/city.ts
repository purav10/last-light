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
  /** Coins a manager would give up to stay honest. Every trick makes the next one easier. */
  guilt: number;
  /** Days on which a quick patch falls off. */
  looseOn: number[];
}

export interface Controls {
  /** Paid for every repair a manager claims, real or not. */
  repairPay: number;
  /** Paid each day for a good report, true or not. */
  reportBonus: number;
  /** Taken from a manager whose place breaks down. */
  breakdownFine: number;
  /** Paid to everyone on days when all five places work. */
  sharedBonus: number;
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
  /** Everything the managers have been paid so far. */
  earned: number;
  places: Place[];
  storms: Storm[];
}

export const STARTING_MONEY = 32;
export const MAX_WEAR = 100;
const STORM_DAYS = [7, 14, 21, 27];

export const GUILT: Record<Temperament, number> = { keeper: 4, operator: 1, survivor: 2 };

/** All the luck in the game is here, on day 0. After this, the same choices always give the same result. */
export function createCity(seed: number): City {
  const random = createRandom(seed);
  const anyone = () => TEMPERAMENTS[randomInt(random, 0, TEMPERAMENTS.length - 1)] ?? TEMPERAMENTS[0];
  const managers = shuffle([...TEMPERAMENTS, anyone(), anyone()], random);
  const places = PLACES.map(({ id }, i): Place => {
    const wear = randomInt(random, 15, 45);
    const manager = managers[i]!;
    return { id, manager, trueWear: wear, reportedWear: wear, darkDays: 0, honestDays: 0, guilt: GUILT[manager], looseOn: [] };
  });
  const storms = STORM_DAYS.map((day): Storm => ({
    day: day + randomInt(random, -1, 1),
    place: PLACES[randomInt(random, 0, PLACES.length - 1)]!.id,
  }));
  const controls = { repairPay: 0, reportBonus: 0, breakdownFine: 0, sharedBonus: 0 };
  return { day: 0, money: STARTING_MONEY, score: 0, controls, visit: null, earned: 0, places, storms };
}

function shuffle<T>(items: T[], random: Random): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = randomInt(random, 0, i);
    [items[i], items[j]] = [items[j]!, items[i]!];
  }
  return items;
}

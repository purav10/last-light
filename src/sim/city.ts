import { createRandom, randomInt, type Random } from "./random.ts";

export type PlaceId = "power" | "water" | "trams" | "hospital" | "homes";
export type Temperament = "keeper" | "operator" | "survivor";

/** Facts about a place that never change during a game. */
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

/** The parts of a place that change from day to day. */
export interface Place {
  id: PlaceId;
  manager: Temperament;
  /** Real damage: 0 is perfect, 100 is certain failure. The dashboard never shows this. */
  trueWear: number;
  /** The damage the manager admits to. */
  reportedWear: number;
  /** Days left until the lights come back. 0 means the place is not broken. */
  darkDays: number;
}

export interface City {
  day: number;
  money: number;
  places: Place[];
  random: Random;
}

export const STARTING_MONEY = 60;

/** Builds the city as it stands on day 0. The seed decides everything. */
export function createCity(seed: number): City {
  const random = createRandom(seed);
  const places = PLACES.map(({ id }): Place => {
    const wear = randomInt(random, 22, 48);
    const manager = TEMPERAMENTS[randomInt(random, 0, TEMPERAMENTS.length - 1)] ?? TEMPERAMENTS[0];
    return { id, manager, trueWear: wear, reportedWear: wear, darkDays: 0 };
  });
  return { day: 0, money: STARTING_MONEY, places, random };
}

import { createCity, PLACES, type City, type Controls, type Place, type PlaceId } from "../src/sim/city.ts";
import { LAST_DAY, passDay } from "../src/sim/day.ts";
import { daysToPayday } from "../src/sim/managers.ts";
import { createRandom, randomInt } from "../src/sim/random.ts";
import { stormAhead } from "../src/sim/storms.ts";

const VILLAGES = Number(process.argv[2] ?? 200);
const LEVELS = [0, 1, 2, 3, 4, 5];
const IMPORTANCE: Record<PlaceId, number> = { windmill: 1.5, watermill: 1.25, market: 1, infirmary: 1, homes: 1 };

type Choice = Controls & { visit: PlaceId | null };
type Strategy = (city: City) => Choice;
type Visit = (city: City) => PlaceId | null;

// Bots may only use what a player can see: reports, the size of a fire, and the forecast.
const visibleFire = ({ trueWear }: Place) => (trueWear < 58 ? 0 : trueWear < 70 ? 1 : trueWear < 82 ? 2 : 3);
const looksWorn = (place: Place) => {
  const fire = visibleFire(place);
  return Math.max(place.reportedWear, fire > 0 ? 50 + 12 * fire : 0);
};
const worst = (city: City, badness: (place: Place) => number) =>
  city.places.reduce((a, b) => (badness(b) > badness(a) ? b : a)).id;

const stayHome: Visit = () => null;
const trustReports: Visit = (city) => worst(city, (place) => place.reportedWear);
const trustEyes: Visit = (city) => worst(city, (place) => {
  if (place.darkDays > 0) return place.darkDays > 1 ? 40 * IMPORTANCE[place.id] : 0;
  const storm = stormAhead(city)?.place === place.id ? 22 : 0;
  return IMPORTANCE[place.id] * (looksWorn(place) + storm);
});

function scores(strategy: Strategy): number[] {
  return Array.from({ length: VILLAGES }, (_, i) => {
    const city = createCity(500_000 + i * 104_729);
    while (city.day < LAST_DAY) {
      const { visit, ...controls } = strategy(city);
      Object.assign(city, { controls, visit });
      passDay(city);
    }
    return city.score;
  });
}

const average = (list: number[]) => list.reduce((sum, score) => sum + score, 0) / list.length;

interface Result {
  name: string;
  scores: number[];
}

function bestOf(results: Result[]): Result {
  return results.reduce((a, b) => (average(b.scores) > average(a.scores) ? b : a));
}

const everyFixed = (visit: Visit) => LEVELS.flatMap((repairPay) => LEVELS.map((reportBonus): Result => ({
  name: `pay ${repairPay}, bonus ${reportBonus}`,
  scores: scores((city) => ({ repairPay, reportBonus, visit: visit(city) })),
})));

const everyActive = () => [2, 3, 4].flatMap((high) => [0, 2, 3].flatMap((bonus) => [1, 2].map((lead): Result => ({
  name: `pay ${high} when worn, else 0; bonus ${bonus} for the last ${lead} before payday`,
  scores: scores((city) => {
    const wear = average(city.places.map((place) => (place.darkDays > 0 ? 0 : looksWorn(place))));
    return {
      repairPay: city.money > 45 && wear > 40 ? high : 0,
      reportBonus: daysToPayday(city) <= lead ? bonus : 0,
      visit: trustEyes(city),
    };
  }),
}))));

const dice = createRandom(1);
const fixedWithEyes = everyFixed(trustEyes);
const rows: [string, Result][] = [
  ["Random clicking", {
    name: "", scores: scores(() => ({
      repairPay: randomInt(dice, 0, 5), reportBonus: randomInt(dice, 0, 5), visit: PLACES[randomInt(dice, 0, 4)]!.id,
    })),
  }],
  ["Fixed, never visit", bestOf(everyFixed(stayHome))],
  ["Fixed, trust reports", bestOf(everyFixed(trustReports))],
  ["Fixed, trust your eyes", bestOf(fixedWithEyes)],
  ["Active", bestOf(everyActive())],
];

console.log(`Average score out of ${LAST_DAY * PLACES.length}, over ${VILLAGES} villages\n`);
for (const [label, { name, scores }] of rows) {
  const sorted = scores.toSorted((a, b) => a - b);
  const at = (share: number) => sorted[Math.floor(share * (sorted.length - 1))];
  console.log(`${label.padEnd(24)}${average(scores).toFixed(0).padStart(4)}   usually ${at(0.1)}-${at(0.9)}   ${name}`);
}

const wins = fixedWithEyes.map(() => 0);
for (let village = 0; village < VILLAGES; village++) {
  const top = fixedWithEyes.reduce((best, { scores }, i) =>
    (scores[village]! > fixedWithEyes[best]!.scores[village]! ? i : best), 0);
  wins[top]! += 1;
}
console.log(`\nThe most common winning fixed setting wins ${((100 * Math.max(...wins)) / VILLAGES).toFixed(0)}% of villages.`);

import { createCity, PLACES, type City, type Controls, type Place, type PlaceId } from "../src/sim/city.ts";
import { GOAL, LAST_DAY, passDay } from "../src/sim/day.ts";
import { believedCity } from "../src/sim/forecast.ts";
import { createRandom, randomInt } from "../src/sim/random.ts";
import { STORM_WEAR, stormAhead } from "../src/sim/storms.ts";

const VILLAGES = Number(process.argv[2] ?? 60);
const FIRST_SEED = Number(process.argv[3] ?? 500_000);
const IMPORTANCE: Record<PlaceId, number> = { windmill: 1.4, watermill: 1.2, market: 1, infirmary: 1, homes: 1 };

type Player = (city: City) => Controls & { visit: PlaceId | null };

const combine = (pay: number[], bonus: number[], fine: number[], shared: number[]): Controls[] =>
  pay.flatMap((repairPay) => bonus.flatMap((reportBonus) => fine.flatMap((breakdownFine) =>
    shared.map((sharedBonus) => ({ repairPay, reportBonus, breakdownFine, sharedBonus })))));

// Bots may only use what a player can see: reports, the size of a fire, and the forecast.
const flames = ({ trueWear }: Place) => (trueWear < 58 ? 0 : trueWear < 70 ? 60 : trueWear < 82 ? 75 : 90);
const looksWorn = (place: Place) => Math.max(place.reportedWear, flames(place));

function worstLooking(city: City): PlaceId {
  const concern = (place: Place) => {
    if (place.darkDays > 0) return place.darkDays > 1 ? 40 * IMPORTANCE[place.id] : 0;
    return IMPORTANCE[place.id] * (looksWorn(place) + (stormAhead(city)?.place === place.id ? STORM_WEAR : 0));
  };
  return city.places.reduce((a, b) => (concern(b) > concern(a) ? b : a)).id;
}

function play(player: Player, seed: number): number {
  const city = createCity(seed);
  while (city.day < LAST_DAY) {
    const { visit, ...controls } = player(city);
    Object.assign(city, { controls, visit });
    passDay(city);
  }
  return city.score;
}

const IDEAS = combine([0, 1, 3, 5], [0, 1, 3], [0, 1, 3, 5], [0, 2]);

/** Does the sums for the next few days and picks the best idea. */
const thinksAhead = (days: number): Player => (city) => {
  const visit = worstLooking(city);
  const believed = believedCity(city);
  believed.places.forEach((place, i) => { if (place.darkDays === 0) place.trueWear = looksWorn(city.places[i]!); });
  const outcome = (controls: Controls) => {
    const future = structuredClone(believed);
    future.controls = controls;
    for (let day = 0; day < days; day++) {
      future.visit = day === 0 ? visit : worstLooking(future);
      passDay(future);
    }
    const damage = future.places.reduce((sum, { id, darkDays, trueWear }) => sum + (darkDays > 0 ? 100 : trueWear) * IMPORTANCE[id], 0);
    return future.score * 10 + Math.min(future.money, 90) * 0.15 - damage * 0.12;
  };
  const best = IDEAS.map((controls) => ({ controls, value: outcome(controls) })).reduce((a, b) => (b.value > a.value ? b : a));
  return { ...best.controls, visit };
};

const seeds = Array.from({ length: VILLAGES }, (_, i) => FIRST_SEED + i * 104_729);
const average = (list: number[]) => list.reduce((sum, score) => sum + score, 0) / list.length;
const scoresOf = (player: Player) => seeds.map((seed) => play(player, seed));

const FIXED = combine([0, 1, 3, 5], [0, 1, 3, 5], [0, 1, 3, 5], [0, 1, 3, 5]);
const allFixed = (visit: (city: City) => PlaceId | null) => FIXED.map((controls) => ({
  name: `pay ${controls.repairPay}, bonus ${controls.reportBonus}, fine ${controls.breakdownFine}, shared ${controls.sharedBonus}`,
  scores: scoresOf((city) => ({ ...controls, visit: visit(city) })),
}));
const bestOf = (results: { name: string; scores: number[] }[]) => results.reduce((a, b) => (average(b.scores) > average(a.scores) ? b : a));

const dice = createRandom(1);
const level = () => randomInt(dice, 0, 5);
const fixed = allFixed(worstLooking);
const rows = [
  { label: "Random clicking", name: "", scores: scoresOf(() => ({
    repairPay: level(), reportBonus: level(), breakdownFine: level(), sharedBonus: level(), visit: PLACES[randomInt(dice, 0, 4)]!.id,
  })) },
  { label: "Best fixed, no visits", ...bestOf(allFixed(() => null)) },
  { label: "Best fixed, with visits", ...bestOf(fixed) },
  ...[1, 2, 3].map((days) => ({ label: `Thinks ${days} day${days > 1 ? "s" : ""} ahead`, name: "", scores: scoresOf(thinksAhead(days)) })),
];

console.log(`Score out of ${LAST_DAY * PLACES.length}, over ${VILLAGES} villages\n`);
console.log(`${"".padEnd(26)}average  lowest  highest`);
for (const { label, name, scores } of rows) {
  const [mean, low, high] = [average(scores), Math.min(...scores), Math.max(...scores)].map((score) => score.toFixed(0).padStart(7));
  console.log(`${label.padEnd(26)}${mean} ${low}  ${high}   ${name}`);
}

const wins = fixed.map(() => 0);
seeds.forEach((_, village) => {
  wins[fixed.reduce((best, { scores }, i) => (scores[village]! > fixed[best]!.scores[village]! ? i : best), 0)]! += 1;
});
console.log(`\nThe most common winning fixed setting wins ${((100 * Math.max(...wins)) / VILLAGES).toFixed(0)}% of villages.`);

const saved = seeds.filter((_, village) => [...fixed, ...rows].some(({ scores }) => scores[village]! >= GOAL)).length;
console.log(`At least one way of playing reached ${GOAL} in ${saved} of ${VILLAGES} villages.`);

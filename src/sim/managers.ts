import { MAX_WEAR, type City, type Place, type Temperament } from "./city.ts";
import type { CityEvent } from "./events.ts";
import { nextRandom, randomInt } from "./random.ts";

const TRAITS: Record<Temperament, { care: number; greed: number }> = {
  keeper: { care: 1.3, greed: 0.8 },
  operator: { care: 0.6, greed: 1.3 },
  survivor: { care: 0.8, greed: 1 },
};

export const PAYDAY_EVERY = 5;
const BASE_FUNDING = 8;
const FUNDING_PER_PLACE = 22;
const UNFUNDED_WEAR = 75;

const PARTS_COST = 9;
const COST_PER_PAY = 1.5;
const REPAIR_AMOUNT = 18;
const LOWEST_WEAR = 4;
const WEAR_MOVED_ELSEWHERE = 2.5;
const EFFORT = 1.35;
const PAY_PULL = 0.65;
const EXPECTED_SHARE = 0.95;
const GETS_USED_TO_PAY = 0.2;

const HIDE_AMOUNT = 14;
const BEST_FAKE_REPORT = 6;
const GOOD_ENOUGH_REPORT = 20;
const BONUS_COST = 0.6;
const BONUS_PULL = 0.7;
const HABIT_PER_LIE = 0.15;

export function daysToPayday(city: City): number {
  return PAYDAY_EVERY - (city.day % PAYDAY_EVERY);
}

/** The king pays for what the reports say, not for what is true. */
export function collectFunding(city: City): void {
  if (city.day % PAYDAY_EVERY !== 0) return;
  let daily = BASE_FUNDING;
  for (const place of city.places) {
    if (place.darkDays === 0) daily += FUNDING_PER_PLACE * Math.max(0, 1 - place.reportedWear / UNFUNDED_WEAR);
  }
  city.money += daily * PAYDAY_EVERY;
}

export function repairCost(repairPay: number): number {
  return PARTS_COST + repairPay * COST_PER_PAY;
}

export function repairWish(place: Place, repairPay: number, usualPay: number): number {
  const { care, greed } = TRAITS[place.manager];
  return (care * place.trueWear) / 50 + greed * (repairPay - EXPECTED_SHARE * usualPay) * PAY_PULL - EFFORT;
}

export function hideWish(place: Place, reportBonus: number): number {
  if (place.honestDays > 0) return 0;
  const { greed } = TRAITS[place.manager];
  const need = place.reportedWear > GOOD_ENOUGH_REPORT ? 1 : 0.2;
  return (greed * reportBonus * BONUS_PULL + place.habit) * need - 0.1;
}

export function runManagers(city: City): CityEvent[] {
  const events: CityEvent[] = [];
  const { repairPay, reportBonus } = city.controls;
  const cost = repairCost(repairPay);
  // Money runs out, so a random manager goes first each day.
  const first = randomInt(city.random, 0, city.places.length - 1);
  const queue = [...city.places.slice(first), ...city.places.slice(0, first)];

  for (const place of queue) {
    const mood = 0.8 * nextRandom(city.random) - 0.4;
    const step = randomInt(city.random, 1, city.places.length - 1);
    if (place.darkDays > 0) continue;

    const toRepair = city.money >= cost ? repairWish(place, repairPay, city.usualPay) + mood : 0;
    const toHide = hideWish(place, reportBonus);
    if (place.honestDays > 0) place.honestDays -= 1;

    if (toRepair > 0 && toRepair >= toHide) {
      city.money -= cost;
      repair(place);
      moveWear(city, place, step);
      events.push({ type: "repaired", day: city.day, place: place.id });
    } else if (toHide > 0) {
      city.money = Math.max(0, city.money - reportBonus * BONUS_COST);
      hideDamage(place);
      events.push({ type: "hid", day: city.day, place: place.id });
    }
  }
  city.usualPay += (repairPay - city.usualPay) * GETS_USED_TO_PAY;
  return events;
}

function hideDamage(place: Place): void {
  const fake = Math.max(BEST_FAKE_REPORT, place.reportedWear - HIDE_AMOUNT);
  place.reportedWear = Math.min(place.reportedWear, fake);
  place.habit += HABIT_PER_LIE;
}

function repair(place: Place): void {
  place.trueWear = Math.max(LOWEST_WEAR, place.trueWear - REPAIR_AMOUNT);
  place.reportedWear = Math.min(place.trueWear, Math.max(LOWEST_WEAR, place.reportedWear - REPAIR_AMOUNT));
}

function moveWear(city: City, from: Place, step: number): void {
  const target = city.places[(city.places.indexOf(from) + step) % city.places.length];
  if (!target || target.darkDays > 0) return;
  target.trueWear = Math.min(MAX_WEAR, target.trueWear + WEAR_MOVED_ELSEWHERE);
  target.reportedWear = Math.min(MAX_WEAR, target.reportedWear + WEAR_MOVED_ELSEWHERE);
}

import { MAX_WEAR, type City, type Controls, type Place, type Temperament } from "./city.ts";
import type { CityEvent } from "./events.ts";
import { nextRandom, randomInt } from "./random.ts";

const TRAITS: Record<Temperament, { care: number; greed: number; fear: number }> = {
  keeper: { care: 1.3, greed: 0.8, fear: 1 },
  operator: { care: 0.6, greed: 1.3, fear: 0.7 },
  survivor: { care: 0.7, greed: 1, fear: 1.5 },
};

const BASE_FUNDING = 10;
const FUNDING_PER_PLACE = 12;
const UNFUNDED_WEAR = 75;

const PARTS_COST = 11;
const REPAIR_AMOUNT = 12;
const LOWEST_WEAR = 4;
const WEAR_MOVED_ELSEWHERE = 2.5;
const EFFORT = 0.9;

const HIDE_AMOUNT = 14;
const BEST_FAKE_REPORT = 6;
const GOOD_ENOUGH_REPORT = 20;
const BONUS_COST = 0.6;

const AUDIT_COST = 3;
const AUDIT_CHANCE = 0.07;
const HONEST_DAYS_AFTER_CAUGHT = 5;

export function collectFunding(city: City): void {
  city.money += BASE_FUNDING;
  for (const place of city.places) {
    if (place.darkDays > 0) continue;
    city.money += FUNDING_PER_PLACE * Math.max(0, 1 - place.reportedWear / UNFUNDED_WEAR);
  }
}

export function repairCost(repairPay: number): number {
  return PARTS_COST + repairPay;
}

export function repairWish(place: Place, repairPay: number): number {
  const { care, greed } = TRAITS[place.manager];
  return (care * place.trueWear) / 50 + greed * repairPay * 0.4 - EFFORT;
}

export function hideWish(place: Place, { reportBonus, audits }: Controls): number {
  if (place.honestDays > 0 || reportBonus === 0) return 0;
  const { greed, fear } = TRAITS[place.manager];
  const need = place.reportedWear > GOOD_ENOUGH_REPORT ? 1 : 0.2;
  const hidden = place.trueWear - place.reportedWear;
  return greed * reportBonus * 0.4 * need - fear * audits * 0.3 * (1 + hidden / 50) - 0.1;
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

    const toRepair = city.money >= cost ? repairWish(place, repairPay) + mood : 0;
    const toHide = hideWish(place, city.controls);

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
  return events;
}

export function runAudits(city: City): CityEvent[] {
  const events: CityEvent[] = [];
  const cost = city.controls.audits * AUDIT_COST;
  const affordable = city.money >= cost;
  if (affordable) city.money -= cost;

  for (const place of city.places) {
    const roll = nextRandom(city.random);
    if (place.honestDays > 0) place.honestDays -= 1;
    if (!affordable || place.darkDays > 0 || roll >= city.controls.audits * AUDIT_CHANCE) continue;
    if (place.reportedWear >= place.trueWear) continue;
    place.reportedWear = place.trueWear;
    place.honestDays = HONEST_DAYS_AFTER_CAUGHT;
    events.push({ type: "caught", day: city.day, place: place.id });
  }
  return events;
}

function hideDamage(place: Place): void {
  const fake = Math.max(BEST_FAKE_REPORT, place.reportedWear - HIDE_AMOUNT);
  place.reportedWear = Math.min(place.reportedWear, fake);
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

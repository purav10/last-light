import { MAX_WEAR, type City, type Place } from "./city.ts";
import type { CityEvent, Move } from "./events.ts";
import {
  bestOption, GOOD_REPORT, HELP, optionsFor, PATCH, REPAIR, SABOTAGE, STEAL, type Around, type Option,
} from "./moves.ts";

export const PAYDAY_EVERY = 5;
export const BASE_FUNDING = 12;
export const FUNDING_PER_PLACE = 13;
export const UNFUNDED_WEAR = 75;
/** People who can be fined want this much more a day, for every level of fine. */
export const DANGER_PAY = 2;
const PAINTED_REPORT = 21;

const clamp = (wear: number) => Math.max(0, Math.min(MAX_WEAR, wear));

export function daysToPayday(city: City): number {
  return PAYDAY_EVERY - (city.day % PAYDAY_EVERY);
}

/** What the king would pay if today were payday. He pays for reports, not for the truth. */
export function fundingFor(city: City): number {
  const daily = city.places.reduce((sum, place) =>
    sum + (place.darkDays > 0 ? 0 : FUNDING_PER_PLACE * Math.max(0, 1 - place.reportedWear / UNFUNDED_WEAR)), BASE_FUNDING);
  return Math.round(daily * PAYDAY_EVERY);
}

export function collectFunding(city: City): void {
  if (city.day % PAYDAY_EVERY === 0) city.money += fundingFor(city);
}

const standing = (city: City) => city.places.filter(({ darkDays }) => darkDays === 0);

export interface Decision {
  place: Place;
  options: Option[];
  chosen: Option;
}

/** Managers decide one after another, and each sees what the last one did. The first to choose moves along daily. */
export function runManagers(city: City, onDecision?: (decision: Decision) => void): CityEvent[] {
  const events: CityEvent[] = [];
  const worst = standing(city).sort((a, b) => b.trueWear - a.trueWear)[0];
  let helped = false;
  reward(city, city.controls.breakdownFine * DANGER_PAY);

  for (let turn = 0; turn < city.places.length; turn++) {
    const place = city.places[(city.day + turn) % city.places.length]!;
    if (place.darkDays > 0) continue;
    const best = standing(city).filter((other) => other !== place).sort((a, b) => a.trueWear - b.trueWear)[0];
    const around = { worst, best, helped };
    const options = optionsFor(city, place, around);
    const chosen = bestOption(options);
    onDecision?.({ place, options, chosen });

    const event = (type: CityEvent["type"], more?: Partial<CityEvent>) => events.push({ type, day: city.day, place: place.id, ...more });
    if (chosen.move === "help") {
      helped = true;
      event("help", { other: worst!.id });
    } else if (chosen.move === "steal") event("steal", { other: best!.id });
    else if (chosen.move === "repair") event("repair", { wear: place.trueWear });
    else if (chosen.move !== "idle") event(chosen.move);
    else if (scaredOff(options)) event("refused");

    act(city, place, chosen.move, around);
    payReport(city, place);
    if (place.honestDays > 0) place.honestDays -= 1;
  }
  return events;
}

/** They would have repaired it, had they not been afraid of the blame. */
function scaredOff(options: Option[]): boolean {
  const idle = options.find(({ move }) => move === "idle");
  const repair = options.find(({ move }) => move === "repair");
  const blame = repair?.reasons.find(({ label }) => label === "Blamed anyway");
  return Boolean(idle && repair && blame && repair.coins - blame.coins > idle.coins);
}

function act(city: City, place: Place, move: Move, { worst, best }: Around): void {
  const loseGuilt = () => { place.guilt = Math.max(0, place.guilt - 1); };
  switch (move) {
    case "repair":
      buy(city, REPAIR.parts, city.controls.repairPay);
      place.trueWear = clamp(place.trueWear - REPAIR.wear);
      place.reportedWear = Math.min(place.trueWear, clamp(place.reportedWear - REPAIR.wear));
      break;
    case "patch":
      buy(city, PATCH.parts, city.controls.repairPay);
      place.trueWear = clamp(place.trueWear - PATCH.wear);
      place.reportedWear = clamp(place.reportedWear - REPAIR.wear);
      place.looseOn.push(city.day + PATCH.looseAfter);
      break;
    case "sabotage":
      buy(city, SABOTAGE.parts, city.controls.repairPay);
      place.trueWear = clamp(place.trueWear + SABOTAGE.wear);
      place.reportedWear = clamp(place.reportedWear + SABOTAGE.wear);
      loseGuilt();
      break;
    case "steal":
      place.trueWear = clamp(place.trueWear - STEAL.wear);
      place.reportedWear = Math.min(place.trueWear, clamp(place.reportedWear - STEAL.wear));
      best!.trueWear = clamp(best!.trueWear + STEAL.harm);
      loseGuilt();
      break;
    case "paint":
      place.reportedWear = Math.min(place.reportedWear, PAINTED_REPORT);
      loseGuilt();
      break;
    case "help":
      buy(city, HELP.parts, 0);
      worst!.trueWear = clamp(worst!.trueWear - HELP.wear);
      worst!.reportedWear = Math.min(worst!.reportedWear, worst!.trueWear);
      break;
  }
}

function buy(city: City, parts: number, wage: number): void {
  city.money -= parts + wage;
  city.earned += wage;
}

function payReport(city: City, place: Place): void {
  if (place.reportedWear <= GOOD_REPORT) reward(city, city.controls.reportBonus);
}

export function reward(city: City, coins: number): void {
  const paid = Math.min(city.money, coins);
  city.money -= paid;
  city.earned += paid;
}

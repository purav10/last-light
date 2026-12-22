import { MAX_WEAR, type City, type Place, type Temperament } from "./city.ts";
import type { Move } from "./events.ts";

/** One line of a manager's sum, in coins. */
export interface Reason {
  label: string;
  coins: number;
}

export interface Option {
  move: Move;
  reasons: Reason[];
  coins: number;
}

/** `pride` is what looking after the place is worth to them. `foresight` is how many days ahead they fear the fine. */
export const TRAITS: Record<Temperament, { pride: number; foresight: number }> = {
  keeper: { pride: 3, foresight: 2 },
  operator: { pride: 0, foresight: 1 },
  survivor: { pride: 1, foresight: 4 },
};

export const GOOD_REPORT = 31;
export const REPAIR_FROM = 40;
export const PRIDE_FROM = 61;
export const STEAL_FROM = 50;
export const HELP_FROM = 70;

export const REPAIR = { wear: 28, parts: 10, effort: 5 };
export const PATCH = { wear: 10, parts: 6, effort: 4, looseWear: 17, looseAfter: 3 };
export const STEAL = { wear: 10, harm: 22, effort: 2 };
export const HELP = { wear: 26, parts: 10, effort: 3 };
export const SABOTAGE = { wear: 6, parts: 10, effort: 3 };
export const PAINT_EFFORT = 1;
export const SHARED_COINS = 2;

const BASE_WEAR = 14;
const DAYS_PER_EXTRA_WEAR = 7;

/** How much every place wears on a given day. */
export function dailyWear(day: number): number {
  return BASE_WEAR + Math.floor(day / DAYS_PER_EXTRA_WEAR);
}

export interface Around {
  /** The most worn place that still stands. */
  worst: Place | undefined;
  /** The least worn neighbour, whose beams are worth taking. */
  best: Place | undefined;
  helped: boolean;
}

/** Everything a manager could do today, with what each choice is worth to them. */
export function optionsFor(city: City, place: Place, { worst, best, helped }: Around): Option[] {
  const { repairPay, reportBonus, breakdownFine, sharedBonus } = city.controls;
  const { pride, foresight } = TRAITS[place.manager];
  const canBuy = (parts: number) => city.money >= parts + repairPay;
  const dread = dailyWear(city.day + 1) * foresight;
  const doomed = (wear: number) => wear + dread >= MAX_WEAR;

  const pay: Reason = { label: "Repair pay", coins: repairPay };
  const effort = (coins: number): Reason => ({ label: "Effort", coins: -coins });
  const guilt: Reason = { label: "Guilt", coins: -place.guilt };
  const report = (wear: number): Reason => ({ label: "Good report", coins: wear <= GOOD_REPORT ? reportBonus : 0 });
  const fine = (fixed: number): Reason => {
    if (!doomed(place.trueWear)) return { label: "Fine", coins: 0 };
    return doomed(place.trueWear - fixed)
      ? { label: "Blamed anyway", coins: -breakdownFine }
      : { label: "Avoids the fine", coins: breakdownFine };
  };
  const proud = (coins: number): Reason => ({ label: "Pride", coins: place.trueWear >= PRIDE_FROM ? coins : 0 });

  const options = [option("idle", report(place.reportedWear))];
  const worn = place.trueWear >= REPAIR_FROM;
  if (worn && canBuy(REPAIR.parts)) {
    options.push(option("repair", pay, report(place.reportedWear - REPAIR.wear), proud(pride), fine(REPAIR.wear), effort(REPAIR.effort)));
  }
  if (worst && worst !== place && !helped && worst.trueWear >= HELP_FROM && city.money >= HELP.parts) {
    options.push(option("help", report(place.reportedWear), { label: "Shared bonus", coins: sharedBonus * SHARED_COINS },
      { label: "Pride", coins: pride > 0 ? 1 : 0 }, effort(HELP.effort)));
  }
  if (place.honestDays > 0) return options;

  if (worn && canBuy(PATCH.parts)) {
    const fixed = PATCH.wear - (foresight >= PATCH.looseAfter ? PATCH.looseWear : 0);
    options.push(option("patch", pay, report(place.reportedWear - REPAIR.wear), fine(fixed), effort(PATCH.effort),
      { label: "Pride", coins: pride > 1 ? -1 : 0 }));
  }
  if (best && place.trueWear >= STEAL_FROM) {
    const saved = fine(STEAL.wear);
    options.push(option("steal", report(place.reportedWear - STEAL.wear), saved.coins > 0 ? saved : { ...saved, coins: 0 },
      proud(Math.min(1, pride)), effort(STEAL.effort), guilt));
  }
  if (place.reportedWear > GOOD_REPORT) options.push(option("paint", report(0), effort(PAINT_EFFORT), guilt));
  if (!worn && canBuy(SABOTAGE.parts)) options.push(option("sabotage", report(place.reportedWear), pay, effort(SABOTAGE.effort), guilt));
  return options;
}

function option(move: Move, ...reasons: Reason[]): Option {
  return { move, reasons: reasons.filter(({ coins }) => coins !== 0), coins: reasons.reduce((sum, { coins }) => sum + coins, 0) };
}

/** The most coins wins. On a tie, the option listed first wins. */
export function bestOption(options: Option[]): Option {
  return options.reduce((best, next) => (next.coins > best.coins ? next : best));
}

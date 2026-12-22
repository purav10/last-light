import { PLACES, type Controls, type PlaceId, type Temperament } from "../sim/city.ts";
import type { Move } from "../sim/events.ts";

export const placeName = (id: PlaceId) => PLACES.find((place) => place.id === id)?.name ?? id;

export const MOVES: Record<Move, { name: string; plan: string }> = {
  idle: { name: "Do nothing", plan: "Will do nothing" },
  repair: { name: "Mend it", plan: "Will mend it" },
  patch: { name: "Quick patch", plan: "Will patch it" },
  paint: { name: "Paint over it", plan: "Will paint over it" },
  steal: { name: "Take a neighbour's beams", plan: "Will rob a neighbour" },
  sabotage: { name: "Break it on purpose", plan: "Will break it" },
  help: { name: "Help a neighbour", plan: "Will help a neighbour" },
};

export const PEOPLE: Record<Temperament, { name: string; nature: string }> = {
  keeper: { name: "Keeper", nature: "Proud of the place. Hates lying." },
  operator: { name: "Operator", nature: "Only counts coins." },
  survivor: { name: "Survivor", nature: "Fears the fine days ahead." },
};

export const CONTROLS: { id: keyof Controls; name: string; hint: string }[] = [
  { id: "repairPay", name: "Repair pay", hint: "For each repair they claim" },
  { id: "reportBonus", name: "Report bonus", hint: "Each day a report says 69% or more" },
  { id: "breakdownFine", name: "Breakdown fine", hint: "Danger pay costs you 2 a day per coin" },
  { id: "sharedBonus", name: "Shared bonus", hint: "2 each per coin, if all five work" },
];

export const signed = (coins: number) => (coins > 0 ? `+${coins}` : coins < 0 ? `−${-coins}` : "0");

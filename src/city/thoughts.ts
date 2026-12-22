import { PLACES, type City, type Place, type PlaceId, type Temperament } from "../sim/city.ts";
import type { CityEvent } from "../sim/events.ts";
import { repairCost } from "../sim/managers.ts";
import { actFor, type Act } from "./acts.ts";

const LINES: Record<Exclude<Act, "idle" | "panic">, Record<Temperament, string>> = {
  hide: {
    keeper: "Just until I can fix it properly.",
    operator: "A little magic is cheaper than bricks.",
    survivor: "Nobody needs to know.",
  },
  repair: {
    keeper: "I can't leave it like this.",
    operator: "You're paying? I'm fixing.",
    survivor: "If this breaks, they'll blame me.",
  },
  caught: {
    keeper: "I was going to tell you!",
    operator: "Define “fine”.",
    survivor: "It was like that when I got here!",
  },
};

export interface Thought {
  place: PlaceId;
  text: string;
}

/** Picks the single most interesting thought of the day, so bubbles never crowd the city. */
export function thoughtFor(city: City, today: CityEvent[]): Thought | null {
  const start = city.day % PLACES.length;
  const places = [...city.places.slice(start), ...city.places.slice(0, start)];
  for (const act of ["caught", "hide"] as const) {
    const place = places.find((candidate) => actFor(candidate, today) === act);
    if (place) return { place: place.id, text: LINES[act][place.manager] };
  }
  const neglected = places.find((place) => actFor(place, today) === "idle" && place.trueWear > 55);
  if (neglected) return { place: neglected.id, text: complaint(neglected, city) };
  const repairing = places.find((place) => actFor(place, today) === "repair");
  return repairing ? { place: repairing.id, text: LINES.repair[repairing.manager] } : null;
}

function complaint(place: Place, city: City): string {
  if (city.money < repairCost(city.controls.repairPay)) return "There's no gold for parts.";
  if (city.controls.repairPay > 0 && city.usualPay > city.controls.repairPay * 0.85) return "That pay used to feel generous.";
  return place.manager === "keeper" ? "I'll get to it tomorrow." : "I'm not paid enough for this.";
}

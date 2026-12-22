import { createCity, type City, type Controls, type PlaceId } from "../sim/city.ts";
import { LAST_DAY, passDay } from "../sim/day.ts";
import type { CityEvent } from "../sim/events.ts";
import { headlineFor, type Headline } from "./headlines.ts";

export type Phase = "setup" | "playing" | "paused" | "over";

export interface GameState {
  seed: number;
  city: City;
  phase: Phase;
  today: CityEvent[];
  history: CityEvent[];
  headline: Headline | null;
}

export type GameAction =
  | { type: "play" }
  | { type: "pause" }
  | { type: "nextDay" }
  | { type: "closeHeadline" }
  | { type: "setControl"; control: keyof Controls; level: number }
  | { type: "visit"; place: PlaceId }
  | { type: "restart"; seed: number };

export function newGame(seed: number): GameState {
  const city = createCity(seed);
  city.controls = { repairPay: 1, reportBonus: 0 };
  return { seed, city, phase: "setup", today: [], history: [], headline: null };
}

export function updateGame(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case "play":
      return state.phase === "over" ? state : { ...state, phase: "playing" };
    case "pause":
      return state.phase === "playing" ? { ...state, phase: "paused" } : state;
    case "setControl": {
      if (state.phase === "over") return state;
      const controls = { ...state.city.controls, [action.control]: action.level };
      return { ...state, city: { ...state.city, controls } };
    }
    case "visit": {
      if (state.phase === "over") return state;
      const visit = state.city.visit === action.place ? null : action.place;
      return { ...state, city: { ...state.city, visit } };
    }
    case "nextDay": {
      if (state.phase !== "playing") return state;
      const city = structuredClone(state.city);
      const today = passDay(city);
      const phase = city.day >= LAST_DAY ? "over" : "playing";
      const headline = headlineFor(city, state.history, today);
      return { ...state, city, phase, today, history: [...state.history, ...today], headline };
    }
    case "closeHeadline":
      return { ...state, headline: null };
    case "restart":
      return newGame(action.seed);
  }
}

export function seedForDate(date: Date): number {
  return Number(date.toISOString().slice(0, 10).replaceAll("-", ""));
}

import { casesProved, type CaseBook } from "../sim/cases.ts";
import { createCity, type City, type Controls, type PlaceId } from "../sim/city.ts";
import { LAST_DAY, passDay } from "../sim/day.ts";
import type { CityEvent } from "../sim/events.ts";
import type { Decision } from "../sim/managers.ts";
import { headlinesFor, type Headline } from "./headlines.ts";

export type Phase = "setup" | "playing" | "paused" | "over";

export type Choice = Controls & { visit: PlaceId | null };

export interface GameState {
  seed: number;
  city: City;
  phase: Phase;
  today: CityEvent[];
  history: CityEvent[];
  /** What everyone weighed up today. */
  decisions: Decision[];
  /** What the player chose on each day. With the seed, it is enough to replay the whole game. */
  choices: Choice[];
  /** The score after each day, starting with day 0. */
  scores: number[];
  cases: CaseBook;
  headlines: Headline[];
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
  city.controls = { repairPay: 2, reportBonus: 0, breakdownFine: 0, sharedBonus: 0 };
  return { seed, city, phase: "setup", today: [], history: [], decisions: [], choices: [], scores: [0], cases: {}, headlines: [] };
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
      const choices = [...state.choices, { ...city.controls, visit: city.visit }];
      const decisions: Decision[] = [];
      const today = passDay(city, (decision) => decisions.push(structuredClone(decision)));
      const phase = city.day >= LAST_DAY ? "over" : "playing";
      const found = casesProved(city, state.history, today).filter((id) => state.cases[id] === undefined);
      const cases = { ...state.cases, ...Object.fromEntries(found.map((id) => [id, city.day])) };
      const headlines = phase === "over" ? [] : headlinesFor(city, state.history, today, found);
      return { ...state, city, phase, today, history: [...state.history, ...today], decisions, choices, scores: [...state.scores, city.score], cases, headlines };
    }
    case "closeHeadline":
      return { ...state, headlines: state.headlines.slice(1) };
    case "restart":
      return newGame(action.seed);
  }
}

export function seedForDate(date: Date): number {
  return Number(date.toISOString().slice(0, 10).replaceAll("-", ""));
}

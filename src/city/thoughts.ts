import { PLACES, type City, type PlaceId, type Temperament } from "../sim/city.ts";
import type { CityEvent, Move } from "../sim/events.ts";
import type { Decision } from "../sim/managers.ts";
import { REPAIR } from "../sim/moves.ts";
import { actFor, type Act } from "./acts.ts";

const CAUGHT: Record<Temperament, string> = {
  keeper: "I was going to tell you!",
  operator: "Define “fine”.",
  survivor: "It was like that when I got here!",
};

const SHORT: Record<Move, string> = {
  idle: "Do nothing", repair: "Mend it", patch: "Patch it", paint: "Paint it", steal: "Steal beams", sabotage: "Break it", help: "Help out",
};

const INTERESTING: Act[] = ["sabotage", "steal", "hide", "scared", "patch", "help"];
const NEGLECTED_FROM = 55;

export interface Thought {
  place: PlaceId;
  text: string;
}

/** Picks one manager a day and shows their real sum, so bubbles never crowd the village. */
export function thoughtFor(city: City, today: CityEvent[], decisions: Decision[]): Thought | null {
  const start = city.day % PLACES.length;
  const places = [...city.places.slice(start), ...city.places.slice(0, start)];
  const caught = places.find((place) => actFor(place, today) === "caught");
  if (caught) return { place: caught.id, text: CAUGHT[caught.manager] };

  const doing = (act: Act) => places.find((place) => actFor(place, today) === act);
  const neglected = places.find((place) => actFor(place, today) === "idle" && place.trueWear > NEGLECTED_FROM);
  const speaker = INTERESTING.map(doing).find(Boolean) ?? neglected ?? doing("repair");
  const decision = decisions.find(({ place }) => place.id === speaker?.id);
  if (!speaker || !decision) return null;
  if (speaker === neglected && city.money < REPAIR.parts + city.controls.repairPay) return { place: speaker.id, text: "There's no gold for parts." };
  return { place: speaker.id, text: sumOf(decision) };
}

function sumOf({ options, chosen }: Decision): string {
  const honest: Move = chosen.move === "repair" ? "idle" : "repair";
  const other = options.find(({ move }) => move === honest && move !== chosen.move)
    ?? options.filter((option) => option !== chosen && option.move !== chosen.move).sort((a, b) => b.coins - a.coins)[0];
  const tell = (option: { move: Move; coins: number }) => `${SHORT[option.move]}: ${String(option.coins).replace("-", "−")}`;
  return other ? `${tell(other)}. ${tell(chosen)}.` : `${tell(chosen)}.`;
}

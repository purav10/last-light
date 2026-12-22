import { PLACES, type City, type PlaceId } from "../sim/city.ts";
import { MOVES, placeName } from "../game/words.ts";
import type { CityEvent, Move } from "../sim/events.ts";
import { findPlace, isWorking } from "../sim/failure.ts";
import { stormAhead } from "../sim/storms.ts";

const LOW = 35;

interface Props {
  id: PlaceId;
  city: City;
  today: CityEvent[];
  /** What the manager will do, if their report is true. */
  plan?: Move;
  hovered: boolean;
  disabled: boolean;
  onHover: (on: boolean) => void;
  onVisit: () => void;
}

const days = (count: number) => (count === 1 ? "1 day" : `${count} days`);

/** One line at most: the best reason to go there, or not to. */
function noteFor({ id, city, today, plan }: Pick<Props, "id" | "city" | "today" | "plan">): string | null {
  const place = findPlace(city, id);
  const happened = (type: CityEvent["type"]) => today.some((event) => event.type === type && event.place === id);
  const storm = stormAhead(city);
  if (city.visit === id) return "You go here next";
  if (happened("caught") && place.darkDays === 0) return "They lied. This is the truth.";
  if (happened("visited") && place.darkDays === 0) return "True. You saw it yourself.";
  if (storm?.place === id) return storm.day - city.day === 1 ? "Storm tomorrow" : `Storm in ${days(storm.day - city.day)}`;
  if (place.darkDays > 0) return `Back in ${days(place.darkDays)}`;
  const missing = PLACES.find((info) => info.id === id)?.needs.find((need) => !isWorking(city, need));
  if (missing) return `Needs the ${placeName(missing).toLowerCase()}`;
  return plan ? MOVES[plan].plan : null;
}

export function PlaceSign({ id, city, today, plan, hovered, disabled, onHover, onVisit }: Props) {
  const place = findPlace(city, id);
  const chosen = city.visit === id;
  const condition = Math.round(100 - place.reportedWear);
  const state = place.darkDays > 0 ? "broken" : isWorking(city, id) ? "working" : "cut-off";
  const status = state === "broken" ? "Broken" : state === "cut-off" ? "Stopped" : `${condition}%`;
  const caught = state !== "broken" && today.some((event) => event.type === "caught" && event.place === id);
  const note = noteFor({ id, city, today, plan });

  return (
    <button className="sign" data-place={id} data-state={state} data-caught={caught} data-low={condition < LOW}
      aria-pressed={chosen} data-pointed={hovered} disabled={disabled} onClick={onVisit}
      onPointerEnter={() => onHover(true)} onPointerLeave={() => onHover(false)}
      onFocus={() => onHover(true)} onBlur={() => onHover(false)}>
      <span>{placeName(id)}</span> <strong key={caught ? "true" : "said"}>{status}</strong>
      {note && <small>{note}</small>}
    </button>
  );
}

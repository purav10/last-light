import { PLACES, type City, type PlaceId } from "../sim/city.ts";
import type { CityEvent } from "../sim/events.ts";
import { findPlace } from "../sim/failure.ts";

const nameOf = (id: PlaceId) => PLACES.find((place) => place.id === id)?.name.toLowerCase() ?? id;

function lastVisit(city: City, today: CityEvent[]): string | null {
  const visit = today.find(({ type }) => type === "visited" || type === "caught");
  if (!visit) return null;
  const place = findPlace(city, visit.place);
  if (place.darkDays > 0) return `You helped rebuild the ${nameOf(visit.place)}.`;
  const condition = `${Math.round(100 - place.trueWear)}%`;
  return visit.type === "caught"
    ? `The ${nameOf(visit.place)} was lying. It's really at ${condition}.`
    : `The ${nameOf(visit.place)} told you the truth: ${condition}.`;
}

export function VisitCard({ city, today }: { city: City; today: CityEvent[] }) {
  const found = lastVisit(city, today);
  return (
    <section className="visit" aria-live="polite" data-chosen={city.visit !== null}>
      <h2>{city.visit ? `Next you visit the ${nameOf(city.visit)}` : "Who needs you today?"}</h2>
      <p>{found ?? "Click a place to visit it. You'll see the truth, help with repairs, and nobody there lies for three days."}</p>
    </section>
  );
}

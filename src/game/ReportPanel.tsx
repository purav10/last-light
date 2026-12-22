import { PLACES, type PlaceId } from "../sim/city.ts";
import type { CityEvent } from "../sim/events.ts";

const nameOf = (id: PlaceId) => PLACES.find((place) => place.id === id)?.name ?? id;

const NEWS: Partial<Record<CityEvent["type"], string>> = {
  loosened: "lost its quick patch",
  storm: "was hit by the storm",
  caught: "was caught lying",
  failed: "broke down",
  restored: "is running again",
};

/** Only the news worth remembering. Everything else can be seen in the village. */
export function ReportPanel({ history }: { history: CityEvent[] }) {
  const news = history.filter(({ type }) => NEWS[type]).slice(-3).reverse();
  if (news.length === 0) return null;
  return (
    <ol className="news" aria-label="News">
      {news.map((event) => (
        <li key={`${event.day}-${event.place}-${event.type}`} data-type={event.type}>
          <time>Day {event.day}</time> {nameOf(event.place)} {NEWS[event.type]}
        </li>
      ))}
    </ol>
  );
}

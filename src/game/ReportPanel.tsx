import { PLACES, type City, type PlaceId } from "../sim/city.ts";
import type { CityEvent } from "../sim/events.ts";
import { findPlace, isWorking } from "../sim/failure.ts";

const nameOf = (id: PlaceId) => PLACES.find((place) => place.id === id)?.name ?? id;

const NEWS: Record<CityEvent["type"], string> = {
  storm: "Hit by a storm.",
  visited: "The mayor came by.",
  repaired: "Repairs finished.",
  hid: "Everything is in good order.",
  caught: "Auditors found hidden damage!",
  failed: "Broken down.",
  restored: "Running again.",
};

export function ReportPanel({ city, history }: { city: City; history: CityEvent[] }) {
  const news = history.slice(-7).reverse();
  return (
    <section className="panel reports" aria-labelledby="reports-title">
      <h2 id="reports-title">What they tell you</h2>
      <ul className="conditions">
        {PLACES.map(({ id, name }) => {
          const place = findPlace(city, id);
          const condition = Math.round(100 - place.reportedWear);
          const status = place.darkDays > 0 ? "Broken" : isWorking(city, id) ? `${condition}%` : "Cut off";
          return (
            <li key={id} data-down={!isWorking(city, id)}>
              <span>{name}</span>
              <strong>{status}</strong>
              <i style={{ transform: `scaleX(${place.darkDays > 0 ? 0 : condition / 100})` }} />
            </li>
          );
        })}
      </ul>
      <ol className="news">
        {news.length === 0 && <li><p>Set your three controls, then start the first day.</p></li>}
        {news.map((event) => (
          <li key={`${event.day}-${event.place}-${event.type}`} data-type={event.type === "hid" ? "repaired" : event.type}>
            <time>Day {event.day}</time>
            <p><b>{nameOf(event.place)}</b> {NEWS[event.type]}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

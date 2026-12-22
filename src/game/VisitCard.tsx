import type { City, PlaceId } from "../sim/city.ts";
import type { CityEvent } from "../sim/events.ts";
import { findPlace } from "../sim/failure.ts";
import type { Decision } from "../sim/managers.ts";
import { REPAIR_FROM } from "../sim/moves.ts";
import { MOVES, PEOPLE, placeName, signed } from "./words.ts";

const SHOWN = 3;

function lastVisit(city: City, today: CityEvent[]): string | null {
  const visit = today.find(({ type }) => type === "visited" || type === "caught");
  if (!visit) return null;
  const place = findPlace(city, visit.place);
  const name = placeName(visit.place).toLowerCase();
  if (place.darkDays > 0) return `You helped rebuild the ${name}.`;
  const condition = `${100 - place.trueWear}%`;
  return visit.type === "caught" ? `The ${name} was lying. It's really at ${condition}.` : `The ${name} told you the truth: ${condition}.`;
}

interface Props {
  city: City;
  today: CityEvent[];
  plans: Decision[];
  pointed: PlaceId | null;
}

/** Shows how one manager will do their sums tomorrow, if their report is true. */
export function VisitCard({ city, today, plans, pointed }: Props) {
  const shown = pointed ?? city.visit;
  if (!shown) {
    return (
      <section className="visit" aria-live="polite">
        <h2>Who needs you today?</h2>
        <p>{lastVisit(city, today) ?? "Pick one place to visit. You'll see the truth, mend 25%, and nobody there cheats for three days."}</p>
      </section>
    );
  }
  const { manager } = findPlace(city, shown);
  const plan = plans.find(({ place }) => place.id === shown);
  const tooPoor = plan && plan.place.trueWear >= REPAIR_FROM && !plan.options.some(({ move }) => move === "repair");
  const options = plan ? [plan.chosen, ...plan.options.filter(({ move }) => move !== plan.chosen.move).sort((a, b) => b.coins - a.coins)] : [];
  return (
    <section className="visit" data-chosen={city.visit === shown}>
      <h2>{city.visit === shown ? `You visit the ${placeName(shown).toLowerCase()}` : placeName(shown)}</h2>
      <p>{PEOPLE[manager].name}. {PEOPLE[manager].nature}</p>
      {plan ? (
        <>
          <ol className="sums" aria-label="Tomorrow's sums, if the report is true">
            {options.slice(0, SHOWN).map(({ move, coins }) => (
              <li key={move}><span>{MOVES[move].name}</span> <b>{signed(coins)}</b></li>
            ))}
          </ol>
          <p className="why">{tooPoor ? "There won't be enough gold to mend it." : plan.chosen.reasons.length ? plan.chosen.reasons.map(({ label, coins }) => `${label} ${signed(coins)}`).join(", ") : "Nothing else is worth the effort."}</p>
        </>
      ) : <p>Nobody can work here until it is rebuilt.</p>}
    </section>
  );
}

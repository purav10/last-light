import type { City } from "../sim/city.ts";
import { GOAL, LAST_DAY } from "../sim/day.ts";
import { daysToPayday } from "../sim/managers.ts";

export function Purse({ city }: { city: City }) {
  const wait = daysToPayday(city);
  const more = city.day < LAST_DAY;
  return (
    <dl className="purse">
      <div>
        <dt>Gold</dt>
        <dd>{city.money}</dd>
        {more && <dd className="note">{wait === 1 ? "The king pays tomorrow" : `The king pays in ${wait} days`}</dd>}
      </div>
      <div>
        <dt>Score</dt>
        <dd key={city.score} className="ticking">{city.score}</dd>
        <dd className="note">{city.score >= GOAL ? "The village is saved" : `${GOAL} saves the village`}</dd>
      </div>
    </dl>
  );
}

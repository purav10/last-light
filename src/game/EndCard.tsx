import { PLACES, type City } from "../sim/city.ts";
import { LAST_DAY } from "../sim/day.ts";

export function EndCard({ city, onRestart }: { city: City; onRestart: (another: boolean) => void }) {
  return (
    <section className="panel end" role="dialog" aria-labelledby="end-title">
      <h2 id="end-title">Your term is over</h2>
      <p className="score"><strong>{city.score}</strong> of {LAST_DAY * PLACES.length}</p>
      <p>One point for every place that was working, every day.</p>
      <div>
        <button className="primary" autoFocus onClick={() => onRestart(false)}>Play this village again</button>
        <button onClick={() => onRestart(true)}>Try another village</button>
      </div>
    </section>
  );
}

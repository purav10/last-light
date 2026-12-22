import { useEffect, useState } from "react";
import { PLACES, type City } from "../sim/city.ts";
import { LAST_DAY } from "../sim/day.ts";

interface Props {
  city: City;
  seed: number;
  onRestart: (another: boolean) => void;
}

const bestKey = (seed: number) => `last-light:best:${seed}`;

function readBest(seed: number): number | null {
  try {
    const saved = localStorage.getItem(bestKey(seed));
    return saved === null ? null : Number(saved);
  } catch {
    return null;
  }
}

export function EndCard({ city, seed, onRestart }: Props) {
  const [best] = useState(() => readBest(seed));

  useEffect(() => {
    try {
      if (best === null || city.score > best) localStorage.setItem(bestKey(seed), String(city.score));
    } catch {
      // Private windows can refuse storage. The game still works without a best score.
    }
  }, [best, city.score, seed]);

  return (
    <section className="end" role="dialog" aria-labelledby="end-title">
      <h2 id="end-title">The light is gone</h2>
      <p className="score"><strong>{city.score}</strong> of {LAST_DAY * PLACES.length}</p>
      <p>
        {best === null ? "One point for every place that worked, every day."
          : city.score > best ? `Your best yet in this village. It was ${best}.`
          : `Your best in this village is ${best}.`}
      </p>
      <div>
        <button className="primary" autoFocus onClick={() => onRestart(false)}>Try this village again</button>
        <button className="quiet" onClick={() => onRestart(true)}>A new village</button>
      </div>
    </section>
  );
}

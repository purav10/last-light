import { useEffect, useMemo, useState } from "react";
import { CASES } from "../sim/cases.ts";
import { PLACES } from "../sim/city.ts";
import { GOAL, LAST_DAY } from "../sim/day.ts";
import type { GameState } from "./game-state.ts";
import { LeadLine } from "./LeadChart.tsx";
import { turningPoint } from "./pace.ts";
import { bestWhatIf } from "./what-if.ts";
import { CONTROLS, placeName } from "./words.ts";

const bestKey = (seed: number) => `last-light:best:2:${seed}`;

function readBest(seed: number): number | null {
  try {
    const saved = localStorage.getItem(bestKey(seed));
    return saved === null ? null : Number(saved);
  } catch {
    return null;
  }
}

interface Props {
  game: GameState;
  onRestart: (another: boolean) => void;
  onCases: () => void;
}

export function EndCard({ game: { city, seed, choices, cases, scores, history }, onRestart, onCases }: Props) {
  const [best] = useState(() => readBest(seed));
  const idea = useMemo(() => bestWhatIf(seed, choices), [seed, choices]);
  const saved = city.score >= GOAL;
  const turn = turningPoint(scores, history);
  const broken = turn?.broken[0];
  const lie = city.places.reduce((most, place) => Math.max(most, place.trueWear - place.reportedWear), 0);

  useEffect(() => {
    try {
      if (best === null || city.score > best) localStorage.setItem(bestKey(seed), String(city.score));
    } catch {
      // Private windows can refuse storage. The game still works without a best score.
    }
  }, [best, city.score, seed]);

  return (
    <section className="end" role="dialog" aria-labelledby="end-title">
      <h2 id="end-title">{saved ? "The village is saved" : "The light is gone"}</h2>
      <dl className="ledger">
        <div><dt>The managers earned</dt><dd>{city.earned}</dd></div>
        <div data-good={saved}><dt>The village got</dt><dd>{city.score}</dd></div>
      </dl>
      <LeadLine scores={scores} />
      {turn && (
        <p className="turn">{saved ? "You went ahead for good" : "You fell behind for good"} on day {turn.day}{!saved && broken && `, with the ${placeName(broken).toLowerCase()} broken`}.</p>
      )}
      <p>{saved ? `You needed ${GOAL} of ${LAST_DAY * PLACES.length}.` : `${GOAL - city.score} short of the ${GOAL} that saves it.`}
        {lie > 0 && ` On the last day, someone was still hiding ${lie}% of damage.`}
        {best !== null && ` Your best here ${city.score > best ? "was" : "is"} ${best}.`}</p>
      {idea && (
        <p className="idea"><b>What if?</b> {CONTROLS.find(({ id }) => id === idea.control)?.name} {Math.abs(idea.step)}{" "}
          {idea.step > 0 ? "higher" : "lower"} all month, with everything else the same, scores {idea.score}.</p>
      )}
      <div>
        <button className="primary" autoFocus onClick={() => onRestart(false)}>Try this village again</button>
        <button className="quiet" onClick={() => onRestart(true)}>A new village</button>
      </div>
      <button className="link" onClick={onCases}>{Object.keys(cases).length} of {CASES.length} case files this time</button>
    </section>
  );
}

"use client";

import { useEffect, useMemo, useState } from "react";
import { ControlPanel } from "../game/ControlPanel.tsx";
import { MOVES, PEOPLE, signed } from "../game/words.ts";
import type { Temperament } from "../sim/city.ts";
import { claimed, LESSONS, NEIGHBOUR, runTrial, SUBJECT, type Trial } from "./lab.ts";
import { Scene } from "./Scene.tsx";

const SHOT = { between: [SUBJECT, NEIGHBOUR] as (typeof SUBJECT | typeof NEIGHBOUR)[], across: 17, tall: 17 };
const REPLAY_MS = 7500;

/** The real rules for one manager on one day, acted out by the real village. */
export function Lab() {
  const [trial, setTrial] = useState<Trial>(LESSONS[0]!.trial);
  const [round, setRound] = useState(0);
  const outcome = useMemo(() => runTrial(trial, round), [trial, round]);
  const { chosen, options } = outcome.decision;
  const ranked = [chosen, ...options.filter((option) => option !== chosen && option.move !== chosen.move).sort((a, b) => b.coins - a.coins)];
  const { truth, report } = claimed(outcome);
  const lesson = LESSONS.find((each) => each.trial === trial);

  useEffect(() => {
    const timer = setInterval(() => setRound((now) => now + 1), REPLAY_MS);
    return () => clearInterval(timer);
  }, [trial]);

  const change = (part: Partial<Trial>) => {
    setTrial({ ...trial, ...part });
    setRound(round + 1);
  };

  return (
    <div className="lab">
      <div className="stage">
        <Scene order={3} city={outcome.city} today={outcome.today} intro shot={SHOT} />
        <dl className="claims" data-lying={report > truth}>
          <div><dt>The market reports</dt><dd>{report}%</dd></div>
          <div><dt>The truth</dt><dd>{truth}%</dd></div>
        </dl>
      </div>
      <div className="bench">
        <div className="picks" role="group" aria-label="Show me">
          {LESSONS.map((each) => (
            <button key={each.move} aria-pressed={each.trial === trial} onClick={() => { setTrial(each.trial); setRound(round + 1); }}>
              {MOVES[each.move].name}
            </button>
          ))}
        </div>
        <p className="lesson" aria-live="polite">{lesson?.lesson ?? `They will ${MOVES[chosen.move].name.toLowerCase()}.`}</p>
        <ol className="working" aria-label="Their sums">
          {ranked.map(({ move, reasons, coins }) => (
            <li key={move}>
              <span>{MOVES[move].name}</span>
              <small>{reasons.length ? reasons.map((reason) => `${reason.label} ${signed(reason.coins)}`).join(", ") : "No pay, no effort"}</small>
              <b>{signed(coins)}</b>
            </li>
          ))}
        </ol>
        <div className="who" role="radiogroup" aria-label="Who runs the market">
          {(Object.keys(PEOPLE) as Temperament[]).map((id) => (
            <label key={id}><input type="radio" name="who" checked={trial.manager === id} onChange={() => change({ manager: id })} />{PEOPLE[id].name}</label>
          ))}
        </div>
        <div className="state">
          <label>
            <span>The market starts the day at <b>{trial.health}%</b></span>
            <input type="range" min={5} max={95} step={5} value={trial.health} onChange={(event) => change({ health: Number(event.target.value) })} />
          </label>
          <label className="tick">
            <input type="checkbox" checked={trial.neighbourWorn} onChange={(event) => change({ neighbourWorn: event.target.checked })} />
            The watermill is falling apart
          </label>
        </div>
        <ControlPanel controls={trial.controls} onChange={(control, level) => change({ controls: { ...trial.controls, [control]: level } })} />
      </div>
    </div>
  );
}

import { LAST_DAY } from "../sim/day.ts";
import type { CityEvent } from "../sim/events.ts";
import type { Phase } from "./game-state.ts";

const BUTTON: Record<Phase, string> = { setup: "Start day 1", playing: "Pause", paused: "Resume", over: "Finished" };

interface Props {
  day: number;
  phase: Phase;
  speed: number;
  history: CityEvent[];
  onSpeed: (speed: number) => void;
  onToggle: () => void;
}

export function Timeline({ day, phase, speed, history, onSpeed, onToggle }: Props) {
  const badDays = new Set(history.filter(({ type }) => type === "failed").map((event) => event.day));
  return (
    <section className="panel timeline" aria-label="Time">
      <button className="primary" onClick={onToggle} disabled={phase === "over"}>{BUTTON[phase]}</button>
      <div className="days">
        <p>Day <b>{day}</b> of {LAST_DAY}</p>
        <ol aria-hidden>
          {Array.from({ length: LAST_DAY }, (_, i) => (
            <li key={i} data-past={i < day} data-bad={badDays.has(i + 1)} />
          ))}
        </ol>
      </div>
      <div className="speeds" role="group" aria-label="Speed">
        {[1, 2, 4].map((value) => (
          <button key={value} aria-pressed={speed === value} onClick={() => onSpeed(value)}>{value}×</button>
        ))}
      </div>
    </section>
  );
}

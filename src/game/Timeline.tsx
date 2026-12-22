import type { Phase } from "./game-state.ts";

const BUTTON: Record<Phase, string> = { setup: "Start day 1", playing: "Pause", paused: "Carry on", over: "Finished" };

interface Props {
  phase: Phase;
  speed: number;
  onSpeed: (speed: number) => void;
  onToggle: () => void;
}

export function Timeline({ phase, speed, onSpeed, onToggle }: Props) {
  return (
    <section className="timeline" aria-label="Time">
      <button className={phase === "playing" ? "quiet" : "primary"} onClick={onToggle} disabled={phase === "over"}>{BUTTON[phase]}</button>
      <div className="speeds" role="group" aria-label="Speed">
        {[1, 2, 4].map((value) => (
          <button key={value} aria-pressed={speed === value} onClick={() => onSpeed(value)}>{value}×</button>
        ))}
      </div>
    </section>
  );
}

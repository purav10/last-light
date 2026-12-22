import type { Controls } from "../sim/city.ts";
import { CONTROLS } from "./words.ts";

const LEVELS = [0, 1, 2, 3, 4, 5];

interface Props {
  controls: Controls;
  onChange: (control: keyof Controls, level: number) => void;
}

export function ControlPanel({ controls, onChange }: Props) {
  return (
    <section className="controls" aria-label="What you pay for">
      {CONTROLS.map(({ id, name, hint }) => (
        <fieldset key={id} data-control={id}>
          <legend>{name} <output>{controls[id]}</output></legend>
          <p>{hint}</p>
          <div className="coins">
            {LEVELS.map((level) => (
              <label key={level} data-none={level === 0} data-paid={level > 0 && level <= controls[id]}>
                <input type="radio" name={id} checked={controls[id] === level} onChange={() => onChange(id, level)}
                  aria-label={level === 0 ? "Nothing" : `${level} of 5`} />
                <span aria-hidden>{level === 0 ? "None" : ""}</span>
              </label>
            ))}
          </div>
        </fieldset>
      ))}
    </section>
  );
}

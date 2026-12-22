import type { Controls } from "../sim/city.ts";

const CONTROLS: { id: keyof Controls; name: string; hint: string }[] = [
  { id: "repairPay", name: "Repair pay", hint: "Managers repair more, but each repair costs you more." },
  { id: "reportBonus", name: "Report bonus", hint: "Good reports bring funding. Nobody promised they'd be true." },
  { id: "audits", name: "Audits", hint: "Inspectors may catch a false report. They charge every day." },
];

interface Props {
  controls: Controls;
  disabled: boolean;
  onChange: (control: keyof Controls, level: number) => void;
}

export function ControlPanel({ controls, disabled, onChange }: Props) {
  return (
    <section className="panel controls" aria-labelledby="controls-title">
      <h2 id="controls-title">What you pay for</h2>
      {CONTROLS.map(({ id, name, hint }) => (
        <fieldset key={id} disabled={disabled}>
          <legend>{name}</legend>
          <div className="levels">
            {[0, 1, 2, 3, 4, 5].map((level) => (
              <label key={level} data-filled={level > 0 && level <= controls[id]}>
                <input type="radio" name={id} checked={controls[id] === level} onChange={() => onChange(id, level)} />
                <span>{level}</span>
              </label>
            ))}
          </div>
          <p>{hint}</p>
        </fieldset>
      ))}
    </section>
  );
}

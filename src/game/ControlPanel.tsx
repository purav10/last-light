import type { Controls } from "../sim/city.ts";

const CONTROLS: { id: keyof Controls; name: string; hint: string }[] = [
  { id: "repairPay", name: "Pay for repairs", hint: "A raise works for a few days. Then they get used to it." },
  { id: "reportBonus", name: "Pay for good reports", hint: "The king loves them. But lying becomes a habit." },
];
const LEVELS = [0, 1, 2, 3, 4, 5];

interface Props {
  controls: Controls;
  disabled: boolean;
  onChange: (control: keyof Controls, level: number) => void;
}

export function ControlPanel({ controls, disabled, onChange }: Props) {
  return (
    <section className="controls" aria-label="What you pay for">
      {CONTROLS.map(({ id, name, hint }) => (
        <fieldset key={id} disabled={disabled}>
          <legend>{name}</legend>
          <div className="coins">
            {LEVELS.map((level) => (
              <label key={level} data-none={level === 0} data-paid={level > 0 && level <= controls[id]}>
                <input type="radio" name={id} checked={controls[id] === level} onChange={() => onChange(id, level)}
                  aria-label={level === 0 ? "Nothing" : `${level} of 5`} />
                <span aria-hidden>{level === 0 ? "None" : ""}</span>
              </label>
            ))}
          </div>
          <p>{hint}</p>
        </fieldset>
      ))}
    </section>
  );
}

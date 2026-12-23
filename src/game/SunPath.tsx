import { LAST_DAY } from "../sim/day.ts";
import type { CityEvent } from "../sim/events.ts";
import { PAYDAY_EVERY } from "../sim/managers.ts";

const WIDTH = 460;
const RISE = 34;
const FLOOR = 46;
// Rounded, because the server and the browser can disagree on the last digit.
const round = (value: number) => Math.round(value * 10) / 10;
const at = (day: number) => {
  const share = day / LAST_DAY;
  return { x: round(14 + share * (WIDTH - 28)), y: round(FLOOR - Math.sin(Math.PI * (0.18 + share * 0.82)) * RISE) };
};
const line = Array.from({ length: 61 }, (_, i) => at(i / 2)).map(({ x, y }) => `${x},${y}`).join(" ");
const days = Array.from({ length: LAST_DAY }, (_, i) => i + 1);

/** The whole game on one line: the sun is today, coins are paydays, red marks are breakdowns. */
export function SunPath({ day, history }: { day: number; history: CityEvent[] }) {
  const badDays = new Set(history.filter(({ type }) => type === "failed").map((event) => event.day));
  const sun = at(day);
  return (
    <figure className="sun-path">
      <svg viewBox={`0 0 ${WIDTH} 60`} aria-hidden>
        <polyline points={line} />
        {days.map((each) => {
          const { x, y } = at(each);
          if (badDays.has(each)) return <circle key={each} className="bad" cx={x} cy={y} r={4} />;
          if (each % PAYDAY_EVERY === 0) return <circle key={each} className="payday" cx={x} cy={y} r={4.5} data-past={each <= day} />;
          return <circle key={each} cx={x} cy={y} r={1.6} />;
        })}
        <g className="sun" style={{ transform: `translate(${sun.x}px, ${sun.y}px)` }}><circle r={15} /><circle r={9.5} /></g>
      </svg>
      <figcaption>Day {day} of {LAST_DAY}</figcaption>
    </figure>
  );
}

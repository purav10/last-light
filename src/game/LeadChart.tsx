import { useId } from "react";
import { PLACES, type City } from "../sim/city.ts";
import { LAST_DAY } from "../sim/day.ts";
import { brokenIn, leadsOf, paceOn } from "./pace.ts";
import { placeName } from "./words.ts";

const WIDTH = 220;
const HEIGHT = 62;
const EDGE = 6;
/** Small leads should look small, so the chart always shows at least this much on both sides. */
const LEAST = 5;

const named = new Intl.ListFormat("en", { type: "conjunction" });

/** Above the line the village is on its way to being saved, below it the village is being lost. */
export function LeadLine({ scores, next }: { scores: number[]; next?: number | null }) {
  const id = useId();
  const leads = leadsOf(scores);
  const today = leads.length - 1;
  const hope = next == null ? null : next - paceOn(today + 1);
  const top = Math.max(LEAST, hope ?? 0, ...leads);
  const bottom = Math.min(-LEAST, hope ?? 0, ...leads);
  const height = (lead: number) => EDGE + ((top - lead) / (top - bottom)) * (HEIGHT - 2 * EDGE);
  const zero = height(0);
  const at = (day: number, lead: number) => `${(5 + (day / LAST_DAY) * (WIDTH - 10)).toFixed(1)},${height(lead).toFixed(1)}`;
  const line = leads.map((lead, day) => at(day, lead)).join(" ");
  const [x, y] = at(today, leads[today]!).split(",");
  return (
    <svg className="lead-line" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} aria-hidden>
      {(["ahead", "behind"] as const).map((side) => (
        <g key={side} className={side}>
          <clipPath id={`${id}${side}`}><rect y={side === "ahead" ? 0 : zero} width={WIDTH} height={side === "ahead" ? zero : HEIGHT - zero} /></clipPath>
          <g clipPath={`url(#${id}${side})`}>
            <polygon points={`${at(0, 0)} ${line} ${at(today, 0)}`} />
            <polyline points={line} />
          </g>
        </g>
      ))}
      <line x1={0} x2={WIDTH} y1={zero} y2={zero} />
      {hope !== null && <polyline className="next" points={`${x},${y} ${at(today + 1.6, hope)}`} />}
      <circle className={leads[today]! < 0 ? "behind" : "ahead"} cx={x} cy={y} r={4.5} />
    </svg>
  );
}

function today(city: City, scores: number[]): string {
  if (city.day === 0) return "Stay above the line to save the village";
  const working = city.score - (scores.at(-2) ?? 0);
  if (working === PLACES.length) return "All five worked today";
  if (working === 0) return "Nothing worked today";
  const broken = brokenIn(city).map((place) => placeName(place).toLowerCase());
  const worked = `${working} of ${PLACES.length} worked today`;
  return broken.length ? `${worked}. Broken: ${named.format(broken)}` : worked;
}

export function LeadChart({ city, scores, next }: { city: City; scores: number[]; next: number | null }) {
  const lead = city.score - paceOn(city.day);
  const expected = next === null ? null : next - city.score;
  return (
    <section className="lead-chart" data-behind={lead < 0} aria-label="Your pace">
      <h2>{lead === 0 ? "On pace" : <><b>{lead > 0 ? "+" : "−"}{Math.abs(lead)}</b> {lead > 0 ? "ahead" : "behind"}</>}</h2>
      <LeadLine scores={scores} next={next} />
      <p>{today(city, scores)}</p>
      {expected !== null && city.day > 0 && (
        <p className="tomorrow" data-low={expected < 4}>Tomorrow <b>{expected} of {PLACES.length}</b><span>, if nobody lies</span></p>
      )}
    </section>
  );
}

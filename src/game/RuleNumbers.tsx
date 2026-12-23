import { GUILT, PLACES, type Temperament } from "../sim/city.ts";
import { GOAL } from "../sim/day.ts";
import { EASY_DAYS } from "./pace.ts";
import { DARK_DAYS, HIDDEN_DAMAGE_SHARE, KNOCK_ON_WEAR, RESTORED_WEAR } from "../sim/failure.ts";
import { BASE_FUNDING, DANGER_PAY, FUNDING_PER_PLACE, PAYDAY_EVERY, UNFUNDED_WEAR } from "../sim/managers.ts";
import { dailyWear, GOOD_REPORT, HELP, HELP_FROM, PATCH, PRIDE_FROM, REPAIR, REPAIR_FROM, SABOTAGE, STEAL, STEAL_FROM, TRAITS, PAINT_EFFORT } from "../sim/moves.ts";
import { STORM_WEAR } from "../sim/storms.ts";
import { HONEST_DAYS_AFTER_VISIT, VISIT_REPAIR } from "../sim/visits.ts";
import { MOVES, PEOPLE } from "./words.ts";

const health = (wear: number) => `${100 - wear}%`;

const ROWS: [name: string, when: string, effect: string, parts: number, effort: number, dishonest: boolean][] = [
  [MOVES.repair.name, `${health(REPAIR_FROM)} or less`, `+${REPAIR.wear}%`, REPAIR.parts, REPAIR.effort, false],
  [MOVES.help.name, `Neighbour at ${health(HELP_FROM)} or less`, `Neighbour +${HELP.wear}%`, HELP.parts, HELP.effort, false],
  [MOVES.patch.name, `${health(REPAIR_FROM)} or less`, `+${PATCH.wear}%, reports +${REPAIR.wear}%. After ${PATCH.looseAfter} days, −${PATCH.looseWear}%`, PATCH.parts, PATCH.effort, false],
  [MOVES.steal.name, `${health(STEAL_FROM)} or less`, `+${STEAL.wear}%, neighbour −${STEAL.harm}% in secret`, 0, STEAL.effort, true],
  [MOVES.paint.name, `Report under ${health(GOOD_REPORT)}`, "Only the report improves", 0, PAINT_EFFORT, true],
  [MOVES.sabotage.name, `Over ${health(REPAIR_FROM)}`, `−${SABOTAGE.wear}%, and repair pay`, SABOTAGE.parts, SABOTAGE.effort, true],
];

/** Every number in the game, read from the rules themselves so it can never go out of date. */
export function RuleNumbers() {
  return (
    <>
      <p>There are no dice. Each manager adds up what every choice is worth in coins and takes the best one. You can do the same sums.</p>
      <ul>
        <li>Score a point a day for each working place. <b>{GOAL} points saves the village.</b></li>
        <li>The graph compares you with the pace that just reaches {GOAL}: {PLACES.length} points a day for the first {EASY_DAYS} days, then between 3 and 4.</li>
        <li>Every place loses {dailyWear(1)}% a day, and 1% more each week. At 0% it breaks for {DARK_DAYS} days, then returns at {health(RESTORED_WEAR)}.</li>
        <li>A breakdown costs the places that need it {KNOCK_ON_WEAR}%, plus {HIDDEN_DAMAGE_SHARE * 100}% of any damage that was hidden.</li>
        <li>Your visit shows the truth, mends {VISIT_REPAIR}%, and stops tricks for {HONEST_DAYS_AFTER_VISIT} days. At a broken place it saves a day.</li>
        <li>Every {PAYDAY_EVERY} days the king pays {BASE_FUNDING * PAYDAY_EVERY} gold, plus up to {FUNDING_PER_PLACE * PAYDAY_EVERY} a place. It falls to nothing when a report says {health(UNFUNDED_WEAR)}.</li>
        <li>Storms take {STORM_WEAR}%. You get two days of warning.</li>
        <li>Each coin of fine costs you {DANGER_PAY} gold a day in danger pay.</li>
        <li>The plan on each sign assumes the report is true. If they do something else, the report was a lie.</li>
      </ul>
      <h3>What they can do</h3>
      <div className="table">
        <table>
          <thead><tr><th>Choice</th><th>When</th><th>What happens</th><th>Parts</th><th>Effort</th></tr></thead>
          <tbody>
            {ROWS.map(([name, when, effect, parts, effort, dishonest]) => (
              <tr key={name}><th>{name}</th><td>{when}</td><td>{effect}</td><td>{parts || "Free"}</td><td>−{effort}{dishonest && " and guilt"}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
      <h3>Who they are</h3>
      <div className="table">
        <table>
          <thead><tr><th>Manager</th><th>Pride</th><th>Guilt</th><th>Fears the fine</th></tr></thead>
          <tbody>
            {(Object.keys(PEOPLE) as Temperament[]).map((id) => (
              <tr key={id}><th>{PEOPLE[id].name}</th><td>{TRAITS[id].pride ? `+${TRAITS[id].pride}` : "None"}</td><td>−{GUILT[id]}</td>
                <td>{TRAITS[id].foresight === 1 ? "1 day ahead" : `${TRAITS[id].foresight} days ahead`}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>Pride counts for mending at {health(PRIDE_FROM)} or less. Guilt drops by 1 with every trick, until you visit or the place breaks.</p>
    </>
  );
}

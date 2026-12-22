import type { City } from "./city.ts";
import { GOAL, LAST_DAY } from "./day.ts";
import type { CityEvent } from "./events.ts";
import { daysToPayday } from "./managers.ts";
import { HONEST_DAYS_AFTER_VISIT } from "./visits.ts";

export const CASES = [
  { id: "fresh-paint", name: "Fresh Paint", story: "The same cracks were painted over three times.", twin: "Greenwashing" },
  { id: "loose-boards", name: "Loose Boards", story: "A quick patch fell off after three days, and left things worse.", twin: "Shipping known bugs" },
  { id: "broken-to-fix", name: "Broken to Fix", story: "They broke something healthy, to be paid for mending it.", twin: "The cobra effect" },
  { id: "borrowed-beams", name: "Borrowed Beams", story: "One place was fixed with beams from another.", twin: "Pushing costs onto another team" },
  { id: "hands-off", name: "Hands Off", story: "It was too late to save, so nobody dared to be the last to touch it.", twin: "Doctors who avoid risky patients" },
  { id: "last-minute", name: "Last Minute", story: "Nobody touched it until the fine was one day away.", twin: "Deadline-driven work" },
  { id: "somebody-else", name: "Somebody Else's Job", story: "Everyone would have shared the reward. Everyone waited for someone else.", twin: "The bystander effect" },
  { id: "payday-polish", name: "Payday Polish", story: "The day before payday, the reports suddenly sparkled.", twin: "End-of-quarter numbers" },
  { id: "best-behaviour", name: "Best Behaviour", story: "Honest for three days after your visit. Not for four.", twin: "Tidying up for the inspector" },
  { id: "long-fall", name: "The Long Fall", story: "The damage was a secret until it took the neighbours down too.", twin: "Ignored warnings" },
  { id: "golden-ruin", name: "Golden Ruin", story: "The managers got rich. The village did not survive it.", twin: "Bonuses at a failing bank" },
  { id: "last-light", name: "Last Light", story: "You paid for what you wanted, and you got it.", twin: "Good leadership" },
] as const;

export type CaseId = (typeof CASES)[number]["id"];

const PAINTED_OFTEN = 3;
const LAST_MINUTE_FROM = 85;
const DEEP_SECRET = 25;
const RICH = 250;
const RUINED = 100;

/** The tricks that today's events prove. `history` must not include today. */
export function casesProved(city: City, history: CityEvent[], today: CityEvent[]): CaseId[] {
  const { day, controls } = city;
  const of = (type: CityEvent["type"]) => today.filter((event) => event.type === type);
  const painted = of("paint");
  const everPainted = (event: CityEvent) => history.filter(({ type, place }) => type === "paint" && place === event.place).length;
  const lastVisit = (event: CityEvent) =>
    history.findLast(({ type, place }) => (type === "visited" || type === "caught") && place === event.place)?.day;

  const proved: Record<CaseId, boolean> = {
    "fresh-paint": painted.some((event) => everPainted(event) + 1 >= PAINTED_OFTEN),
    "loose-boards": of("loosened").length > 0,
    "broken-to-fix": of("sabotage").length > 0,
    "borrowed-beams": of("steal").length > 0,
    "hands-off": of("refused").length > 0,
    "last-minute": controls.breakdownFine > 0 && of("repair").some(({ wear = 0 }) => wear >= LAST_MINUTE_FROM),
    "somebody-else": controls.sharedBonus > 0 && of("failed").length > 0 && of("help").length === 0,
    "payday-polish": painted.length >= 2 && daysToPayday(city) === 1,
    "best-behaviour": painted.some((event) => lastVisit(event) === day - HONEST_DAYS_AFTER_VISIT),
    "long-fall": of("failed").some(({ wear = 0 }) => wear > DEEP_SECRET),
    "golden-ruin": day === LAST_DAY && city.earned > RICH && city.score < RUINED,
    "last-light": day === LAST_DAY && city.score >= GOAL,
  };
  return CASES.map(({ id }) => id).filter((id) => proved[id]);
}

/** The day each case was first proved. */
export type CaseBook = Partial<Record<CaseId, number>>;

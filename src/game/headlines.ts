import { CASES, type CaseId } from "../sim/cases.ts";
import { PLACES, type City, type PlaceId } from "../sim/city.ts";
import type { CityEvent } from "../sim/events.ts";
import { DARK_DAYS, isWorking } from "../sim/failure.ts";

export interface Headline {
  title: string;
  story: string;
  place?: PlaceId;
  /** Set when the news is a case file. */
  caseId?: CaseId;
}

const PROOF: Partial<Record<CaseId, CityEvent["type"]>> = {
  "fresh-paint": "paint",
  "loose-boards": "loosened",
  "broken-to-fix": "sabotage",
  "borrowed-beams": "steal",
  "hands-off": "refused",
  "last-minute": "repair",
  "somebody-else": "failed",
  "payday-polish": "paint",
  "best-behaviour": "paint",
  "long-fall": "failed",
};

/** Case files, plus the first breakdown and the first lie. Everything else can be seen in the village. */
export function headlinesFor(city: City, earlier: CityEvent[], today: CityEvent[], found: CaseId[]): Headline[] {
  const headlines = CASES.filter(({ id }) => found.includes(id)).map(({ id, name, story }): Headline => ({
    title: name, story, caseId: id, place: today.find(({ type }) => type === PROOF[id])?.place,
  }));
  const first = (type: CityEvent["type"]) =>
    earlier.some((event) => event.type === type) ? undefined : today.find((event) => event.type === type);
  const nameOf = (event: CityEvent) => (PLACES.find(({ id }) => id === event.place)?.name ?? event.place).toLowerCase();

  const failed = first("failed");
  if (failed) {
    const lost = PLACES.filter(({ id }) => !isWorking(city, id)).length;
    const story = lost > 1 ? `${lost} places have stopped. One breakdown takes others with it.` : `It will take ${DARK_DAYS} days to rebuild.`;
    headlines.unshift({ title: `Breakdown: ${nameOf(failed)}`, story, place: failed.place });
  }
  const caught = first("caught");
  if (caught) {
    headlines.unshift({ title: `Caught lying: ${nameOf(caught)}`, story: "You looked behind the report and found the damage.", place: caught.place });
  }
  return headlines;
}

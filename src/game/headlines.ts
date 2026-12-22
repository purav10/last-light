import { PLACES, type City } from "../sim/city.ts";
import type { CityEvent } from "../sim/events.ts";
import { isWorking } from "../sim/failure.ts";

export interface Headline {
  title: string;
  story: string;
}

/** The paper only covers firsts, so it stays an event. */
export function headlineFor(city: City, earlier: CityEvent[], today: CityEvent[]): Headline | null {
  const first = (type: CityEvent["type"]) =>
    earlier.some((event) => event.type === type) ? undefined : today.find((event) => event.type === type);
  const nameOf = (event: CityEvent) => PLACES.find(({ id }) => id === event.place)?.name ?? event.place;

  const failed = first("failed");
  if (failed) {
    const lost = PLACES.filter(({ id }) => !isWorking(city, id)).length;
    return {
      title: `Breakdown: ${nameOf(failed).toLowerCase()}`,
      story: lost > 1 ? `${lost} places are dark tonight. One failure takes others with it.` : "Crews say it will take four days.",
    };
  }
  const caught = first("caught");
  if (caught) return { title: `Caught lying: ${nameOf(caught).toLowerCase()}`, story: "Auditors tore down the banner and found the damage behind it." };
  const hid = first("hid");
  if (hid) return { title: `${nameOf(hid)}: “All fine!”`, story: "A cheerful new banner went up. Nobody saw any repairs." };
  return null;
}

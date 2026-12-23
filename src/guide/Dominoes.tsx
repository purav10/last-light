"use client";

import { useMemo, useState } from "react";
import { createCity, PLACES, type City, type PlaceId } from "../sim/city.ts";
import type { CityEvent } from "../sim/events.ts";
import { DARK_DAYS, isWorking } from "../sim/failure.ts";
import { placeName } from "../game/words.ts";
import { Scene } from "./Scene.tsx";

const SHOT = { across: 33, tall: 21 };

/** Break any place and see what it takes down with it. */
export function Dominoes() {
  const [broken, setBroken] = useState<PlaceId | null>(null);
  const [day, setDay] = useState(1);
  const [pointed, setPointed] = useState<PlaceId | null>(null);
  const city = useMemo((): City => {
    const fresh = createCity(1);
    const places = fresh.places.map((place) => ({ ...place, trueWear: 15, reportedWear: 15, darkDays: place.id === broken ? DARK_DAYS : 0 }));
    return { ...fresh, day, places, storms: [] };
  }, [broken, day]);
  const today = useMemo((): CityEvent[] => (broken ? [{ type: "failed", day, place: broken }] : []), [broken, day]);
  const working = PLACES.filter(({ id }) => isWorking(city, id)).length;
  const stopped = PLACES.filter(({ id }) => id !== broken && !isWorking(city, id)).map(({ id }) => `the ${placeName(id).toLowerCase()}`);

  const choose = (id: PlaceId | null) => {
    setBroken(id);
    setDay(day === 1 ? 2 : 1);
  };

  return (
    <div className="dominoes">
      <Scene order={1} city={city} today={today} shot={SHOT} canVisit pointed={pointed} onPoint={setPointed}
        onVisit={(id) => choose(id === broken ? null : id)} />
      <div className="tally" aria-live="polite">
        <b data-bad={working < PLACES.length}>{working}</b>
        <p>
          <strong>{working === 1 ? "point" : "points"} today</strong>
          {broken === null ? "Everything works. Pick a place to break it."
            : stopped.length === 0 ? `Only the ${placeName(broken).toLowerCase()} ${broken === "homes" ? "stop" : "stops"}.`
            : `The ${placeName(broken).toLowerCase()} takes ${list(stopped)} with it.`}
        </p>
        <button className="quiet" onClick={() => choose(null)} disabled={broken === null}>Rebuild</button>
      </div>
    </div>
  );
}

const list = (names: string[]) => (names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`);

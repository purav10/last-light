"use client";

import dynamic from "next/dynamic";
import { useRef, type RefObject } from "react";
import { PEOPLE } from "../game/words.ts";
import { GUILT, type Temperament } from "../sim/city.ts";
import { TRAITS } from "../sim/moves.ts";
import { HONEST_DAYS_AFTER_VISIT, VISIT_REPAIR } from "../sim/visits.ts";
import type { Role } from "./CastScene.tsx";
import { useStage } from "./stage.ts";

const CastScene = dynamic(() => import("./CastScene.tsx").then((module) => module.CastScene), { ssr: false });

const STORIES: Record<Temperament, string> = {
  keeper: "Mends because the place is theirs. The last to lie, and the least of your worries.",
  operator: "No pride, hardly any guilt. Does exactly what you pay for, and nothing you forgot to.",
  survivor: "Sees a breakdown coming four days away. A fine moves them more than anyone.",
};

const count = (value: number, unit: string) => (value === 1 ? `1 ${unit}` : `${value} ${unit}s`);

/** Bars out of four, because no trait is ever higher. */
const MOST = 4;

export function Cast() {
  const { ref, built, awake, onReady } = useStage<HTMLDivElement>(2);
  const panels: Record<Role, RefObject<HTMLDivElement | null>> = {
    mayor: useRef(null), keeper: useRef(null), operator: useRef(null), survivor: useRef(null),
  };
  return (
    <div ref={ref} className="cast">
      <article data-role="mayor">
        <div ref={panels.mayor} className="figure" />
        <div>
          <h3>You, the mayor</h3>
          <p>You set the pay. Then you visit one place a day, because a report is only what they say.</p>
          <ul>
            <li>See its true condition</li>
            <li>Mend {VISIT_REPAIR}% yourself</li>
            <li>Stop all tricks there for {HONEST_DAYS_AFTER_VISIT} days</li>
          </ul>
        </div>
      </article>
      {(Object.keys(STORIES) as Temperament[]).map((id) => (
        <article key={id} data-role={id}>
          <div ref={panels[id]} className="figure" />
          <div>
            <h3>The {PEOPLE[id].name.toLowerCase()}</h3>
            <p>{STORIES[id]}</p>
            <dl>
              <Trait name="Pride" value={TRAITS[id].pride} says={count(TRAITS[id].pride, "coin")} />
              <Trait name="Guilt" value={GUILT[id]} says={count(GUILT[id], "coin")} />
              <Trait name="Foresight" value={TRAITS[id].foresight} says={count(TRAITS[id].foresight, "day")} />
            </dl>
          </div>
        </article>
      ))}
      {built && <CastScene panels={panels} asleep={!awake} onReady={onReady} />}
    </div>
  );
}

function Trait({ name, value, says }: { name: string; value: number; says: string }) {
  return (
    <div>
      <dt>{name}</dt>
      <dd><span aria-hidden>{Array.from({ length: MOST }, (_, i) => <i key={i} data-on={i < value} />)}</span>{says}</dd>
    </div>
  );
}

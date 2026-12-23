"use client";

import dynamic from "next/dynamic";
import { useMemo, type ComponentProps } from "react";
import { createCity } from "../sim/city.ts";
import { useStage } from "./stage.ts";

const CityView = dynamic(() => import("../city/CityView.tsx").then((module) => module.CityView), { ssr: false });

type Props = Pick<ComponentProps<typeof CityView>, "city" | "today" | "intro" | "shot" | "canVisit" | "pointed" | "onPoint" | "onVisit">;

const NOBODY: never[] = [];

/** The real village. `order` is its place among the 3D scenes on the page. */
export function Scene({ order, ...props }: Props & { order: number }) {
  const { ref, built, awake, onReady } = useStage<HTMLDivElement>(order);
  return (
    <div ref={ref} className="scene">
      {built && <CityView {...props} decisions={NOBODY} plans={NOBODY} rate={1} asleep={!awake} onReady={onReady} />}
    </div>
  );
}

export function HeroScene() {
  const city = useMemo(() => ({ ...createCity(1), storms: [] }), []);
  return <Scene order={0} city={city} today={NOBODY} intro />;
}

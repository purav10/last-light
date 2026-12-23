"use client";

import dynamic from "next/dynamic";
import { useMemo, type ComponentProps } from "react";
import { createCity } from "../sim/city.ts";
import { useInView } from "./use-in-view.ts";

const CityView = dynamic(() => import("../city/CityView.tsx").then((module) => module.CityView), { ssr: false });

type Props = Pick<ComponentProps<typeof CityView>, "city" | "today" | "intro" | "shot" | "canVisit" | "pointed" | "onPoint" | "onVisit">;

const NOBODY: never[] = [];

/** The real village, drawn only while it is on screen. */
export function Scene(props: Props) {
  const { ref, near, visible } = useInView<HTMLDivElement>();
  return (
    <div ref={ref} className="scene">
      {near && <CityView {...props} decisions={NOBODY} plans={NOBODY} rate={1} asleep={!visible} />}
    </div>
  );
}

export function HeroScene() {
  const city = useMemo(() => ({ ...createCity(1), storms: [] }), []);
  return <Scene city={city} today={NOBODY} intro />;
}

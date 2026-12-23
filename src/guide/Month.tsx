"use client";

import { useEffect, useState } from "react";
import { useCalm } from "../city/calm.ts";
import { SunPath } from "../game/SunPath.tsx";
import { LAST_DAY } from "../sim/day.ts";
import { useInView } from "./use-in-view.ts";

const DAY_MS = 420;
const NOTHING: never[] = [];

/** The sun crosses the sky once, then starts the month again. */
export function Month() {
  const { ref, visible } = useInView<HTMLDivElement>();
  const calm = useCalm();
  const [day, setDay] = useState(12);
  useEffect(() => {
    if (!visible || calm) return;
    const timer = setInterval(() => setDay((now) => (now % LAST_DAY) + 1), DAY_MS);
    return () => clearInterval(timer);
  }, [visible, calm]);
  return <div ref={ref} className="arc"><SunPath day={day} history={NOTHING} /></div>;
}

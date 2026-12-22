"use client";

import { useCallback, useEffect, useMemo, useReducer, useRef, useState, type CSSProperties } from "react";
import { CityView } from "../city/CityView.tsx";
import type { PlaceId } from "../sim/city.ts";
import { CASES, type CaseId } from "../sim/cases.ts";
import { LAST_DAY } from "../sim/day.ts";
import { forecast } from "../sim/forecast.ts";
import { readCaseBook, saveCaseBook } from "./case-book.ts";
import { CaseBookSheet } from "./CaseBookSheet.tsx";
import { ControlPanel } from "./ControlPanel.tsx";
import { EndCard } from "./EndCard.tsx";
import { newGame, seedForDate, updateGame } from "./game-state.ts";
import { HeadlineCard } from "./HeadlineCard.tsx";
import { Purse } from "./Purse.tsx";
import { ReportPanel } from "./ReportPanel.tsx";
import { RulesSheet } from "./RulesSheet.tsx";
import { SunPath } from "./SunPath.tsx";
import { Timeline } from "./Timeline.tsx";
import { TitleCard } from "./TitleCard.tsx";
import { VisitCard } from "./VisitCard.tsx";

const DAY_LENGTH_MS = 6000;
const TICK_MS = 50;
const HEADLINE_MS = 5000;
const SLOW_MOTION = 0.12;
const EVENING_FROM = 26;

export function Game() {
  const [game, dispatch] = useReducer(updateGame, null, () => newGame(seedForDate(new Date())));
  const [speed, setSpeed] = useState(1);
  const [round, setRound] = useState(0);
  const [intro, setIntro] = useState(true);
  const elapsed = useRef(0);
  const [dockHeight, setDockHeight] = useState(0);
  const [pointed, setPointed] = useState<PlaceId | null>(null);
  const [sheet, setSheet] = useState<"rules" | "cases" | null>(null);
  const [oldCases, setOldCases] = useState(readCaseBook);
  const { city, phase } = game;
  const headline = game.headlines[0] ?? null;
  const plans = useMemo(() => (city.day < LAST_DAY ? forecast(city) : []), [city]);
  const found = CASES.map(({ id }) => id).filter((id) => oldCases.includes(id) || game.cases[id] !== undefined);
  const running = phase === "playing" && !headline;

  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => {
      elapsed.current += TICK_MS * speed;
      if (elapsed.current < DAY_LENGTH_MS) return;
      elapsed.current = 0;
      dispatch({ type: "nextDay" });
    }, TICK_MS);
    return () => clearInterval(timer);
  }, [running, speed]);

  useEffect(() => {
    if (!headline || phase === "paused") return;
    const timer = setTimeout(() => dispatch({ type: "closeHeadline" }), HEADLINE_MS);
    return () => clearTimeout(timer);
  }, [headline, phase]);

  const toggle = () => {
    // Day 1 starts at once instead of after an empty wait.
    if (phase === "setup") elapsed.current = DAY_LENGTH_MS;
    dispatch({ type: phase === "playing" ? "pause" : "play" });
  };

  const open = (which: "rules" | "cases") => {
    dispatch({ type: "pause" });
    setSheet(which);
  };

  const restart = (another: boolean) => {
    setOldCases(found);
    elapsed.current = 0;
    setRound(round + 1);
    dispatch({ type: "restart", seed: another ? Math.floor(Math.random() * 1e9) : game.seed });
  };

  useEffect(() => {
    const proved = Object.keys(game.cases) as CaseId[];
    if (proved.length > 0) saveCaseBook([...new Set([...oldCases, ...proved])]);
  }, [game.cases, oldCases]);

  useEffect(() => {
    const pauseWhenHidden = () => document.hidden && dispatch({ type: "pause" });
    document.addEventListener("visibilitychange", pauseWhenHidden);
    return () => document.removeEventListener("visibilitychange", pauseWhenHidden);
  }, []);

  const measureDock = useCallback((dock: HTMLDivElement | null) => {
    if (!dock) return;
    const observer = new ResizeObserver(() => setDockHeight(dock.offsetHeight));
    observer.observe(dock);
    return () => observer.disconnect();
  }, []);

  return (
    <main className="game" style={{ "--dock": `${dockHeight}px` } as CSSProperties} data-news={headline !== null && phase !== "over"} data-evening={city.day >= EVENING_FROM}>
      <CityView
        key={round}
        city={city}
        today={game.today}
        decisions={game.decisions}
        plans={plans}
        rate={phase === "paused" ? 0 : headline ? SLOW_MOTION : phase === "playing" ? speed : 1}
        intro={intro}
        covered={dockHeight}
        focus={phase === "over" ? null : headline?.place}
        canVisit={!intro && phase !== "over"}
        pointed={pointed}
        onPoint={setPointed}
        onVisit={(place) => dispatch({ type: "visit", place })}
      />
      {intro ? <TitleCard onBegin={() => setIntro(false)} /> : (
        <>
          <header className="sky">
            <div>
              <h1>Last Light</h1>
              <nav>
                <button className="link" onClick={() => open("rules")}>The rules</button>
                <button className="link" onClick={() => open("cases")}>Case files {found.length}/{CASES.length}</button>
              </nav>
            </div>
            <SunPath day={city.day} history={game.history} />
            <Purse city={city} />
          </header>
          <ReportPanel history={game.history} />
          {headline && phase !== "over" && (
            <HeadlineCard headline={headline} day={city.day} onClose={() => dispatch({ type: "closeHeadline" })} />
          )}
          {phase === "over" ? <EndCard game={game} onRestart={restart} onCases={() => open("cases")} /> : (
            <div className="dock" ref={measureDock}>
              <ControlPanel
                controls={city.controls}
                onChange={(control, level) => dispatch({ type: "setControl", control, level })}
              />
              <VisitCard city={city} today={game.today} plans={plans} pointed={pointed} />
              <Timeline phase={phase} speed={speed} onSpeed={setSpeed} onToggle={toggle} />
            </div>
          )}
          {sheet === "rules" && <RulesSheet onClose={() => setSheet(null)} />}
          {sheet === "cases" && <CaseBookSheet found={found} onClose={() => setSheet(null)} />}
        </>
      )}
    </main>
  );
}

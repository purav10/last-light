"use client";

import { useCallback, useEffect, useReducer, useRef, useState, type CSSProperties } from "react";
import { CityView } from "../city/CityView.tsx";
import { ControlPanel } from "./ControlPanel.tsx";
import { EndCard } from "./EndCard.tsx";
import { newGame, seedForDate, updateGame } from "./game-state.ts";
import { HeadlineCard } from "./HeadlineCard.tsx";
import { Purse } from "./Purse.tsx";
import { ReportPanel } from "./ReportPanel.tsx";
import { SunPath } from "./SunPath.tsx";
import { Timeline } from "./Timeline.tsx";
import { TitleCard } from "./TitleCard.tsx";
import { VisitCard } from "./VisitCard.tsx";

const DAY_LENGTH_MS = 6000;
const TICK_MS = 50;
const HEADLINE_MS = 4200;
const SLOW_MOTION = 0.12;
const EVENING_FROM = 26;

export function Game() {
  const [game, dispatch] = useReducer(updateGame, null, () => newGame(seedForDate(new Date())));
  const [speed, setSpeed] = useState(1);
  const [round, setRound] = useState(0);
  const [intro, setIntro] = useState(true);
  const elapsed = useRef(0);
  const [dockHeight, setDockHeight] = useState(0);
  const { city, phase, headline } = game;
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

  const restart = (another: boolean) => {
    elapsed.current = 0;
    setRound(round + 1);
    dispatch({ type: "restart", seed: another ? Math.floor(Math.random() * 1e9) : game.seed });
  };

  useEffect(() => {
    const pauseWhenHidden = () => document.hidden && dispatch({ type: "pause" });
    document.addEventListener("visibilitychange", pauseWhenHidden);
    return () => document.removeEventListener("visibilitychange", pauseWhenHidden);
  }, []);

  const news = headline && ["failed", "caught", "hid"].map((type) => game.today.find((event) => event.type === type)).find(Boolean);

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
        rate={phase === "paused" ? 0 : headline ? SLOW_MOTION : phase === "playing" ? speed : 1}
        intro={intro}
        covered={dockHeight}
        focus={phase === "over" ? null : news?.place}
        canVisit={!intro && phase !== "over"}
        onVisit={(place) => dispatch({ type: "visit", place })}
      />
      {intro ? <TitleCard onBegin={() => setIntro(false)} /> : (
        <>
          <header className="sky">
            <h1>Last Light</h1>
            <SunPath day={city.day} history={game.history} />
            <Purse city={city} />
          </header>
          <ReportPanel history={game.history} />
          {headline && phase !== "over" && (
            <HeadlineCard headline={headline} day={city.day} onClose={() => dispatch({ type: "closeHeadline" })} />
          )}
          {phase === "over" ? <EndCard city={city} seed={game.seed} onRestart={restart} /> : (
            <div className="dock" ref={measureDock}>
              <ControlPanel
                controls={city.controls}
                disabled={false}
                onChange={(control, level) => dispatch({ type: "setControl", control, level })}
              />
              <VisitCard city={city} today={game.today} />
              <Timeline phase={phase} speed={speed} onSpeed={setSpeed} onToggle={toggle} />
            </div>
          )}
        </>
      )}
    </main>
  );
}

"use client";

import { useEffect, useReducer, useRef, useState } from "react";
import { CityView } from "../city/CityView.tsx";
import { ControlPanel } from "./ControlPanel.tsx";
import { EndCard } from "./EndCard.tsx";
import { newGame, seedForDate, updateGame } from "./game-state.ts";
import { HeadlineCard } from "./HeadlineCard.tsx";
import { ReportPanel } from "./ReportPanel.tsx";
import { Timeline } from "./Timeline.tsx";

const DAY_LENGTH_MS = 6000;
const TICK_MS = 50;
const HEADLINE_MS = 4200;
const SLOW_MOTION = 0.12;

export function Game() {
  const [game, dispatch] = useReducer(updateGame, null, () => newGame(seedForDate(new Date())));
  const [speed, setSpeed] = useState(1);
  const [round, setRound] = useState(0);
  const elapsed = useRef(0);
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

  return (
    <main className="game">
      <header className="masthead">
        <h1>Last Light</h1>
        <dl>
          <div><dt>Money</dt><dd>{Math.floor(city.money)}</dd></div>
          <div><dt>Score</dt><dd>{city.score}</dd></div>
        </dl>
      </header>
      <ControlPanel
        controls={city.controls}
        disabled={phase === "over"}
        onChange={(control, level) => dispatch({ type: "setControl", control, level })}
      />
      <CityView
        key={round}
        city={city}
        today={game.today}
        rate={phase === "paused" ? 0 : headline ? SLOW_MOTION : phase === "playing" ? speed : 1}
      />
      {headline && phase !== "over" && (
        <HeadlineCard headline={headline} day={city.day} onClose={() => dispatch({ type: "closeHeadline" })} />
      )}
      <ReportPanel city={city} history={game.history} />
      <Timeline
        day={city.day}
        phase={phase}
        speed={speed}
        history={game.history}
        onSpeed={setSpeed}
        onToggle={toggle}
      />
      {phase === "over" && <EndCard city={city} onRestart={restart} />}
    </main>
  );
}

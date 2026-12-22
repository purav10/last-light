"use client";

import { useEffect, useReducer, useState } from "react";
import { CityView } from "../city/CityView.tsx";
import { ControlPanel } from "./ControlPanel.tsx";
import { EndCard } from "./EndCard.tsx";
import { newGame, seedForDate, updateGame } from "./game-state.ts";
import { ReportPanel } from "./ReportPanel.tsx";
import { Timeline } from "./Timeline.tsx";

const DAY_LENGTH_MS = 6000;

export function Game() {
  const [game, dispatch] = useReducer(updateGame, null, () => newGame(seedForDate(new Date())));
  const [speed, setSpeed] = useState(1);
  const { city, phase } = game;

  useEffect(() => {
    if (phase !== "playing") return;
    const timer = setInterval(() => dispatch({ type: "nextDay" }), DAY_LENGTH_MS / speed);
    return () => clearInterval(timer);
  }, [phase, speed]);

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
        city={city}
        today={game.today}
        rate={phase === "paused" ? 0 : phase === "playing" ? speed : 1}
        dayLength={DAY_LENGTH_MS / 1000}
      />
      <ReportPanel city={city} history={game.history} />
      <Timeline
        day={city.day}
        phase={phase}
        speed={speed}
        history={game.history}
        onSpeed={setSpeed}
        onToggle={() => dispatch({ type: phase === "playing" ? "pause" : "play" })}
      />
      {phase === "over" && (
        <EndCard city={city} onRestart={(another) =>
          dispatch({ type: "restart", seed: another ? Math.floor(Math.random() * 1e9) : game.seed })} />
      )}
    </main>
  );
}

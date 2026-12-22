"use client";

import dynamic from "next/dynamic";

export const GameLoader = dynamic(() => import("./Game.tsx").then((module) => module.Game), {
  ssr: false,
  loading: () => <p className="loading">Waking the village…</p>,
});

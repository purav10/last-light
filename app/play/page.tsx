import type { Metadata } from "next";
import { GameLoader } from "../../src/game/GameLoader.tsx";

export const metadata: Metadata = { title: "Play Last Light" };

export default function PlayPage() {
  return <GameLoader />;
}

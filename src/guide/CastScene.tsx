"use client";

import { PerspectiveCamera, View } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import { Suspense, useCallback, useRef, type RefObject } from "react";
import type { PerspectiveCamera as Lens } from "three";
import { Cape } from "../city/Cape.tsx";
import { useCalm } from "../city/calm.ts";
import type { PersonName } from "../city/models.ts";
import { newBody } from "../city/motion.ts";
import { Person, type Clip, type Performance } from "../city/Person.tsx";
import { THINGS } from "../city/Things.tsx";
import { WarmUp } from "../city/WarmUp.tsx";

export type Role = Extract<PersonName, "mayor" | "keeper" | "operator" | "survivor">;

const HABITS: Record<Role, { turn: number; clips: [Clip, number][] }> = {
  mayor: { turn: 0.35, clips: [["Idle_Talking_Loop", 5], ["Idle_Loop", 3]] },
  keeper: { turn: 0.75, clips: [["TreeChopping_Loop", 6], ["Idle_Loop", 2]] },
  operator: { turn: -0.2, clips: [["Idle_FoldArms_Loop", 5], ["Idle_Talking_Loop", 4]] },
  survivor: { turn: -0.35, clips: [["Idle_No_Loop", 4], ["Idle_Loop", 3]] },
};

const STANDING = { ...newBody([0, 0]), speed: 0.7 };

/** One canvas behind all four panels, with each person drawn inside their own. */
export function CastScene({ panels, asleep, onReady }: { panels: Record<Role, RefObject<HTMLDivElement | null>>; asleep: boolean; onReady: () => void }) {
  const calm = useCalm();
  const dressed = useRef(0);
  const onDressed = useCallback(() => {
    dressed.current += 1;
    if (dressed.current === Object.keys(HABITS).length) onReady();
  }, [onReady]);
  return (
    <Canvas className="cast-canvas" flat dpr={[1, 1.5]} frameloop={asleep ? "never" : "always"} aria-hidden>
      {(Object.keys(HABITS) as Role[]).map((role) => (
        <View key={role} track={panels[role] as RefObject<HTMLElement>}>
          <Portrait />
          <hemisphereLight args={["#ffffff", "#e6dcc8", 2]} />
          <directionalLight position={[-3, 5, 4]} intensity={1.7} color="#fff4dc" />
          <Suspense fallback={null}><Figure role={role} calm={calm} /><WarmUp onReady={onDressed} /></Suspense>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, 0]} scale={[0.62, 0.42, 1]}>
            <circleGeometry args={[1, 40]} />
            <meshBasicMaterial color="#1b1f14" transparent opacity={0.2} />
          </mesh>
        </View>
      ))}
    </Canvas>
  );
}

function Portrait() {
  const lens = useRef<Lens>(null);
  useFrame(() => lens.current?.lookAt(0, 1.03, 0));
  return <PerspectiveCamera ref={lens} makeDefault fov={26.5} position={[0, 1.5, 5.3]} />;
}

function Figure({ role, calm }: { role: Role; calm: boolean }) {
  const { turn, clips } = HABITS[role];
  const performance = useRef<Performance>({ clip: clips[0]![0], speed: 1 });
  const clock = useRef(0);
  useFrame((_, delta) => {
    if (calm) {
      performance.current = { clip: role === "operator" ? "Idle_FoldArms_Loop" : "Idle_Loop", speed: 0 };
      return;
    }
    clock.current += Math.min(delta, 0.1);
    let left = clock.current % clips.reduce((sum, [, seconds]) => sum + seconds, 0);
    const now = clips.find(([, seconds]) => (left -= seconds) < 0) ?? clips[0]!;
    performance.current = { clip: now[0], speed: 1 };
  });
  return (
    <group rotation={[0, turn, 0]}>
      <Person name={role} performance={performance} tool={role === "keeper" && THINGS.hammer} />
      {role === "mayor" && <Cape body={STANDING} calm={calm} />}
    </group>
  );
}

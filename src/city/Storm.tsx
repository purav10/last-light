import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, type RefObject } from "react";
import { MathUtils, type Group } from "three";
import type { PlaceId } from "../sim/city.ts";
import { onScreen, POSITIONS } from "./layout.ts";

const DROPS = 26;
const PUFFS = [[0, 0.35, 0, 1.45], [1.5, 0, -0.9, 1.05], [-1.4, 0, 0.9, 1.1], [0.9, -0.05, 0.9, 1], [-0.8, 0, -0.9, 0.95], [2.4, -0.2, -1.8, 0.6], [-2.3, -0.2, 1.8, 0.65]] as const;
const HEIGHTS: Record<PlaceId, number> = { windmill: 8, watermill: 7.2, market: 5.8, infirmary: 8, homes: 6.4 };

/** The cloud waits behind the threatened place and drifts over it as the day comes closer. */
export function Storm({ place, daysAway, time, rate, calm }: {
  place: PlaceId; daysAway: number; time: RefObject<number>; rate: number; calm: boolean;
}) {
  const cloud = useRef<Group>(null);
  const rain = useRef<Group>(null);
  const clock = useRef(0);
  const away = useRef(calm ? daysAway : daysAway + 2);
  const [x, z] = POSITIONS[place];
  const height = HEIGHTS[place];
  const drops = useMemo(() => Array.from({ length: DROPS }, (_, i) => ({
    x: Math.cos(i * 2.4) * Math.sqrt(i / DROPS) * 3, z: Math.sin(i * 2.4) * Math.sqrt(i / DROPS) * 2.4, start: (i * 0.37) % 1,
  })), []);

  useFrame((_, frame) => {
    const delta = Math.min(frame, 0.1);
    clock.current += calm ? 0 : delta * Math.min(1, rate);
    away.current = MathUtils.damp(away.current, daysAway, 1.6, delta);
    const [dx, dz] = onScreen(away.current * 1.3, 2.4 - away.current * 2);
    cloud.current?.position.set(x + dx, height + Math.sin(clock.current * 0.9) * 0.15, z + dz);
    if (!rain.current) return;
    rain.current.visible = daysAway === 0 && time.current < 3.4;
    rain.current.children.forEach((drop, i) => {
      drop.position.y = -((clock.current * 1.9 + drops[i]!.start) % 1) * height;
    });
  });

  return (
    <group ref={cloud}>
      {PUFFS.map(([px, py, pz, size], i) => (
        <mesh key={i} position={[px, py, pz]} scale={[size, size * 0.72, size]} castShadow>
          <icosahedronGeometry args={[1, 2]} />
          <meshStandardMaterial color="#8b98aa" roughness={1} transparent opacity={daysAway > 0 ? 0.55 : 0.92} />
        </mesh>
      ))}
      <group ref={rain} visible={false}>
        {drops.map((drop, i) => (
          <mesh key={i} position={[drop.x, 0, drop.z]}>
            <boxGeometry args={[0.05, 0.85, 0.05]} />
            <meshBasicMaterial color="#7fa6bd" />
          </mesh>
        ))}
      </group>
    </group>
  );
}

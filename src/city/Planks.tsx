import { useFrame } from "@react-three/fiber";
import { useRef, type RefObject } from "react";
import type { Group } from "three";
import { Box } from "./shapes.tsx";

const FALL_AT = 0.3;
const FLOOR = 0.12;
const PLANKS: { at: [number, number, number]; tilt: number }[] = [
  { at: [0.1, 1.45, 1.05], tilt: 0.35 },
  { at: [0.45, 1.05, 1.1], tilt: -0.3 },
  { at: [-0.25, 0.8, 1.15], tilt: 0.12 },
];

/** Nailed on by a quick patch, for anyone paying attention. They drop when the patch gives way. */
export function Planks({ patched, falling, time, calm }: { patched: boolean; falling: boolean; time: RefObject<number>; calm: boolean }) {
  const planks = useRef<Group>(null);
  useFrame(() => {
    if (!planks.current) return;
    const t = time.current - FALL_AT;
    planks.current.visible = patched || (falling && !calm && t < 2.5);
    planks.current.children.forEach((plank, i) => {
      const { at, tilt } = PLANKS[i]!;
      const drop = falling && !patched ? Math.max(0, t - i * 0.12) : 0;
      plank.position.set(at[0], Math.max(FLOOR, at[1] - 9 * drop * drop), at[2] + Math.min(drop, 0.5) * 1.4);
      plank.rotation.set(-Math.min(drop * 5, Math.PI / 2), 0, tilt);
    });
  });
  return (
    <group ref={planks} visible={false}>
      {PLANKS.map((_, i) => <group key={i}><Box at={[0, 0, 0]} size={[1.5, 0.24, 0.1]} color="#e0b06c" /></group>)}
    </group>
  );
}

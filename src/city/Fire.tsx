import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import { MathUtils, type Group, type PointLight } from "three";
import type { Vector } from "./shapes.tsx";

const FLAMES = [
  { x: 0, z: 0, size: 1, color: "#ff7a1f" },
  { x: 0.28, z: 0.12, size: 0.7, color: "#ff5a1f" },
  { x: -0.27, z: 0.1, size: 0.75, color: "#ff5a1f" },
  { x: 0.02, z: 0.22, size: 0.6, color: "#ffd23f" },
  { x: 0.13, z: 0.28, size: 0.38, color: "#fff1a0" },
];

/** `strength` runs from 0 (out) to 1 (blazing). */
export function Fire({ at, strength, rate, calm }: { at: Vector; strength: number; rate: number; calm: boolean }) {
  const flames = useRef<Group>(null);
  const light = useRef<PointLight>(null);
  const clock = useRef(at[0] * 3);
  const shown = useRef(0);

  useFrame((_, frame) => {
    const delta = Math.min(frame, 0.1);
    clock.current += calm ? 0 : delta * Math.min(1, rate);
    shown.current = MathUtils.damp(shown.current, strength, strength === 0 ? 14 : 4, delta);
    if (light.current) light.current.intensity = shown.current * 16;
    if (!flames.current) return;
    flames.current.visible = shown.current > 0.02;
    flames.current.scale.setScalar(Math.max(0.001, 0.35 + shown.current) * Math.min(1, shown.current * 12));
    flames.current.children.forEach((flame, i) => {
      const { size } = FLAMES[i]!;
      const lick = Math.sin(clock.current * (6 + i * 1.3) + i * 2) * 0.17;
      flame.scale.set(size * (1 - lick * 0.6), size * (1 + lick), size * (1 - lick * 0.6));
      flame.position.y = size * (1 + lick) * 0.55;
      flame.rotation.z = Math.sin(clock.current * 4 + i) * 0.12;
    });
  });

  return (
    <group position={at}>
      <group ref={flames}>
        {FLAMES.map(({ x, z, color }, i) => (
          <mesh key={i} position={[x, 0, z]}>
            <coneGeometry args={[0.36, 1.15, 7]} />
            <meshBasicMaterial color={color} toneMapped={false} />
          </mesh>
        ))}
      </group>
      <pointLight ref={light} position={[0, 0.9, 0.7]} color="#ff8a3a" distance={6} decay={1.6} intensity={0} />
    </group>
  );
}

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, type RefObject } from "react";
import { MeshStandardMaterial, type Group } from "three";

const LIFETIME = 3.5;

interface Props {
  at: [number, number, number];
  color: string;
  rate: number;
  thick?: boolean;
}

export function Smoke({ at, color, rate, thick = false }: Props) {
  const puffs = useRef<Group>(null);
  const clock = useRef(0);
  const count = thick ? 9 : 5;
  const materials = useMemo(
    () => Array.from({ length: count }, () =>
      new MeshStandardMaterial({ color, transparent: true, opacity: 0, depthWrite: false, roughness: 1 })),
    [color, count],
  );

  useFrame((_, delta) => {
    clock.current += Math.min(delta, 0.1) * rate;
    puffs.current?.children.forEach((puff, i) => {
      const age = (clock.current / LIFETIME + i / count) % 1;
      puff.position.set(Math.sin(i * 2.4) * 0.25 + age * 0.9, age * (thick ? 3.6 : 2.2), Math.cos(i * 1.9) * 0.25);
      puff.scale.setScalar((thick ? 0.45 : 0.22) + age * (thick ? 0.8 : 0.45));
      materials[i]!.opacity = Math.sin(age * Math.PI) * (thick ? 0.75 : 0.4);
    });
  });

  return (
    <group ref={puffs} position={at}>
      {materials.map((material, i) => (
        <mesh key={i} material={material}>
          <icosahedronGeometry args={[1, 1]} />
        </mesh>
      ))}
    </group>
  );
}

const PUFFS = 16;

export function Burst({ time }: { time: RefObject<number> }) {
  const puffs = useRef<Group>(null);
  const material = useMemo(
    () => new MeshStandardMaterial({ color: "#c9b9c4", transparent: true, depthWrite: false, roughness: 1 }),
    [],
  );
  useFrame(() => {
    const t = Math.min(1, time.current / 1.3);
    const spread = 1 - (1 - t) ** 3;
    material.opacity = 0.85 * (1 - t);
    if (!puffs.current) return;
    puffs.current.visible = t < 1;
    puffs.current.children.forEach((puff, i) => {
      const angle = (i / PUFFS) * Math.PI * 2;
      const reach = 1.4 + spread * (2 + (i % 3) * 0.4);
      puff.position.set(Math.cos(angle) * reach, 0.3 + spread * (0.5 + (i % 4) * 0.35), Math.sin(angle) * reach);
      puff.scale.setScalar(0.3 + spread * 0.55);
    });
  });
  return (
    <group ref={puffs}>
      {Array.from({ length: PUFFS }, (_, i) => (
        <mesh key={i} material={material}>
          <icosahedronGeometry args={[1, 1]} />
        </mesh>
      ))}
    </group>
  );
}

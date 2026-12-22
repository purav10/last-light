import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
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
    clock.current += delta * rate;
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

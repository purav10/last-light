import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import { MathUtils, type Group, type MeshBasicMaterial } from "three";
import type { PlaceId } from "../sim/city.ts";
import { POSITIONS } from "./layout.ts";

/** The ring on the grass that says "you can go here" and "you are going here". */
export function Spot({ place, chosen, hinted, calm }: { place: PlaceId; chosen: boolean; hinted: boolean; calm: boolean }) {
  const ring = useRef<Group>(null);
  const paint = useRef<MeshBasicMaterial>(null);
  const clock = useRef(0);
  const [x, z] = POSITIONS[place];

  useFrame((_, frame) => {
    if (!ring.current || !paint.current) return;
    const delta = Math.min(frame, 0.1);
    clock.current += calm ? 0 : delta;
    paint.current.opacity = MathUtils.damp(paint.current.opacity, chosen ? 1 : hinted ? 0.7 : 0, 12, delta);
    ring.current.visible = paint.current.opacity > 0.02;
    const size = chosen ? 1 + Math.sin(clock.current * 3) * 0.015 : 0.96;
    ring.current.scale.setScalar(MathUtils.damp(ring.current.scale.x, size, 14, delta));
    paint.current.color.set(chosen ? "#f2a516" : "#ffffff");
  });

  return (
    <group ref={ring} position={[x + 0.2, 0.045, z + 0.5]} scale={0.8} visible={false}>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[4.5, 4.78, 72]} />
        <meshBasicMaterial ref={paint} transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  );
}

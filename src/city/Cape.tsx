import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { BufferAttribute, DoubleSide, PlaneGeometry, type Mesh } from "three";
import type { Body } from "./motion.ts";

const ROWS = 6;
const LENGTH = 1.02;
const TOP = 1.47;
const BACK = -0.17;
const STIFFNESS = 60;
const DAMPING = 9;

/** Cloth on a spring: it trails behind a run and swings past when they stop. */
export function Cape({ body, calm }: { body: Body; calm: boolean }) {
  const mesh = useRef<Mesh>(null);
  const shape = useMemo(() => new PlaneGeometry(1, 1, 4, ROWS), []);
  const sway = useRef({ angle: 0.08, velocity: 0, time: 0 });

  useFrame((_, frame) => {
    const delta = Math.min(frame, 0.04);
    const now = sway.current;
    now.time += delta;
    const flutter = calm ? 0 : Math.sin(now.time * 9) * 0.05 * Math.min(1, body.speed / 3);
    const goal = 0.08 + Math.min(1.05, body.speed * 0.2) + flutter;
    now.velocity += ((goal - now.angle) * STIFFNESS - now.velocity * DAMPING) * delta;
    now.angle = calm ? 0.08 : now.angle + now.velocity * delta;

    const points = shape.getAttribute("position") as BufferAttribute;
    let [y, z] = [TOP, BACK];
    for (let row = 0; row <= ROWS; row++) {
      const share = row / ROWS;
      for (let column = 0; column <= 4; column++) {
        const across = column / 4 - 0.5;
        const width = 0.4 + share * 0.28;
        points.setXYZ(row * 5 + column, across * width, y, z + Math.abs(across) * 0.12 - Math.cos(across * 12 + now.time * 3) * 0.02 * share);
      }
      const tilt = now.angle * (0.45 + share * 0.75) + (calm ? 0 : Math.sin(now.time * 7 - row) * 0.03 * Math.min(1, body.speed));
      y -= Math.cos(tilt) * (LENGTH / ROWS);
      z -= Math.sin(tilt) * (LENGTH / ROWS);
    }
    points.needsUpdate = true;
    shape.computeVertexNormals();
  });

  return (
    <mesh ref={mesh} geometry={shape} castShadow frustumCulled={false}>
      <meshStandardMaterial color="#a32131" roughness={0.95} side={DoubleSide} />
    </mesh>
  );
}

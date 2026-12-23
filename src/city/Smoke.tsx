import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef, type RefObject } from "react";
import { Color, IcosahedronGeometry, MathUtils, MeshBasicMaterial, MeshStandardMaterial, Object3D, type InstancedMesh, type Mesh, type MeshBasicMaterial as Basic } from "three";
import type { Vector } from "./shapes.tsx";

const BALL = new IcosahedronGeometry(1, 2);
const CLOUD = new MeshStandardMaterial({ roughness: 1 });
const GLOW = new MeshBasicMaterial({ toneMapped: false });

interface PuffsProps {
  count: number;
  colors: readonly string[];
  clock: RefObject<number>;
  glowing?: boolean;
  /** Puts puff `i` where it belongs at time `t`. A scale of 0 hides it. */
  place: (puff: Object3D, i: number, t: number) => void;
}

/** Solid balls that grow and shrink. They never fade, because see-through smoke looks cheap in bright daylight. */
function Puffs({ count, colors, clock, glowing = false, place }: PuffsProps) {
  const mesh = useRef<InstancedMesh>(null);
  const puff = useMemo(() => new Object3D(), []);
  const paints = useMemo(() => colors.map((color) => new Color(color)), [colors]);
  useLayoutEffect(() => {
    for (let i = 0; i < count; i++) mesh.current?.setColorAt(i, paints[i % paints.length]!);
  }, [count, paints]);
  useFrame(() => {
    if (!mesh.current) return;
    for (let i = 0; i < count; i++) {
      place(puff, i, clock.current);
      puff.scale.clampScalar(0.0001, 10);
      puff.updateMatrix();
      mesh.current.setMatrixAt(i, puff.matrix);
    }
    mesh.current.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={mesh} args={[BALL, glowing ? GLOW : CLOUD, count]} frustumCulled={false} />;
}

const LIFETIME = 3.2;
const DARK = ["#4a4750", "#5d5963", "#3d3b44"];
const LIGHT = ["#8a8690", "#9d99a1"];

export function Smoke({ at, rate, thick = false }: { at: Vector; rate: number; thick?: boolean }) {
  const clock = useRef(LIFETIME);
  const count = thick ? 10 : 6;
  useFrame((_, delta) => { clock.current += Math.min(delta, 0.1) * rate; });
  return (
    <group position={at}>
      <Puffs count={count} colors={thick ? DARK : LIGHT} clock={clock} place={(puff, i, t) => {
        const age = (t / LIFETIME + i / count) % 1;
        const size = Math.sin(Math.min(1, age * 1.25 + 0.08) * Math.PI * 0.94) ** 0.8;
        puff.position.set(Math.sin(i * 2.4) * 0.22 + age * age * 1.3, age * (thick ? 3.2 : 2), Math.cos(i * 1.9) * 0.22);
        puff.scale.setScalar(Math.max(0, size) * (thick ? 0.62 : 0.26) * (0.8 + (i % 3) * 0.2));
      }} />
    </group>
  );
}

const DUST = ["#e9dcc3", "#d8c7a8", "#f3ead6", "#c9b795"];
const FLAME = ["#ff8a1f", "#ffd23f", "#ff5a1f", "#fff1a0"];
const RING_SECONDS = 0.45;

/** Flash, ring and dust. `clock` counts seconds since the burst, and is negative before it. */
export function Burst({ clock }: { clock: RefObject<number> }) {
  const ring = useRef<Mesh>(null);
  useFrame(() => {
    if (!ring.current) return;
    const t = clock.current / RING_SECONDS;
    ring.current.visible = t > 0 && t < 1;
    ring.current.scale.setScalar(1.2 + (1 - (1 - t) ** 2) * 4);
    (ring.current.material as Basic).opacity = 0.75 * (1 - t);
  });
  return (
    <>
      <mesh ref={ring} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.06, 0]} visible={false}>
        <ringGeometry args={[0.8, 1, 48]} />
        <meshBasicMaterial color="#fff6df" transparent depthWrite={false} />
      </mesh>
      <Puffs glowing count={9} colors={FLAME} clock={clock} place={(puff, i, t) => {
        const age = MathUtils.clamp(t / (0.3 + (i % 3) * 0.07), 0, 1);
        const angle = i * 2.4;
        const reach = 0.3 + age * (0.7 + (i % 3) * 0.35);
        puff.position.set(Math.cos(angle) * reach, 1 + (i % 4) * 0.45 + age * 0.9, Math.sin(angle) * reach);
        puff.scale.setScalar(Math.sin(age * Math.PI) * (1.05 - (i % 3) * 0.2));
      }} />
      <Puffs count={26} colors={DUST} clock={clock} place={(puff, i, t) => {
        const age = MathUtils.clamp((t - (i % 5) * 0.025) / (0.8 + (i % 4) * 0.13), 0, 1);
        const low = i < 16;
        const angle = i * 2.4 + (low ? 0 : 0.6);
        const spread = 1 - (1 - age) ** 3;
        const reach = low ? 0.9 + spread * (1.7 + (i % 3) * 0.55) : spread * (0.6 + (i % 3) * 0.4);
        puff.position.set(Math.cos(angle) * reach, low ? 0.25 + spread * 0.35 : 0.8 + spread * (1.2 + (i % 4) * 0.5), Math.sin(angle) * reach);
        const size = Math.min(1, age * 7) * (1 - age ** 1.7);
        puff.scale.setScalar(size * (0.55 + (i % 4) * 0.16));
      }} />
    </>
  );
}

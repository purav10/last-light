import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, type ReactNode } from "react";
import { MathUtils, MeshStandardMaterial, type Group, type PointLight } from "three";
import type { Place, PlaceInfo } from "../sim/city.ts";
import { POSITIONS } from "./layout.ts";
import { Box, Tube } from "./shapes.tsx";
import { Smoke } from "./Smoke.tsx";

const STONE = "#c9b394";
const BRICK = "#a7654d";
const ROOF = "#5c4a5c";
const CONCRETE = "#a59d9c";
const DIM_FROM_WEAR = 50;
const DIMMEST_AT_WEAR = 85;

interface Props {
  info: PlaceInfo;
  place: Place;
  working: boolean;
  rate: number;
  calm: boolean;
}

export function Building({ info, place, working, rate, calm }: Props) {
  const body = useRef<Group>(null);
  const lamp = useRef<PointLight>(null);
  const clock = useRef(0);
  const shake = useRef(0);
  const wasBroken = useRef(false);
  const glass = useMemo(
    () => new MeshStandardMaterial({ color: "#3a3550", emissive: "#ffae3d", emissiveIntensity: 0 }),
    [],
  );
  const broken = place.darkDays > 0;

  useFrame((_, delta) => {
    // Capped so that fast-forward never strobes.
    clock.current += delta * Math.min(rate, 1);
    if (broken && !wasBroken.current) shake.current = 0.7;
    wasBroken.current = broken;

    const danger = MathUtils.clamp((place.trueWear - DIM_FROM_WEAR) / (DIMMEST_AT_WEAR - DIM_FROM_WEAR), 0, 1);
    const wave = Math.sin(clock.current * 7) * Math.sin(clock.current * 2.3 + info.name.length);
    const flicker = !calm && wave > 0.15 ? 0.15 : 1;
    const brightness = working ? (1 - danger * 0.65) * MathUtils.lerp(1, flicker, danger) : 0;
    glass.emissiveIntensity = MathUtils.damp(glass.emissiveIntensity, brightness * 1.7, 14, delta);
    if (lamp.current) lamp.current.intensity = glass.emissiveIntensity * 14;

    shake.current = Math.max(0, shake.current - delta);
    if (body.current) {
      body.current.position.x = calm ? 0 : Math.sin(shake.current * 60) * shake.current * 0.14;
      const lean = info.id === "homes" ? 0 : (place.trueWear / 100) * 0.035;
      body.current.rotation.z = MathUtils.damp(body.current.rotation.z, lean, 3, delta);
    }
  });

  const [x, z] = POSITIONS[info.id];
  return (
    <group position={[x, 0, z]}>
      <group ref={body}>{SHAPES[info.id](glass)}</group>
      <pointLight ref={lamp} position={[0, 1.6, 3]} color="#ffae3d" distance={7} decay={1.6} intensity={0} />
      {info.id === "power" && working && (
        <>
          <Smoke at={[-1.4, 5.3, -0.8]} color="#cfc6d8" rate={rate} />
          <Smoke at={[0.2, 4.7, -0.8]} color="#cfc6d8" rate={rate} />
        </>
      )}
      {broken && <Smoke at={[0, 2.2, 0]} color="#2b2533" rate={rate} thick />}
    </group>
  );
}

type Glass = MeshStandardMaterial;

function Windows({ glass, from, columns, rows, gap = 0.62, side = false }: {
  glass: Glass; from: [number, number, number]; columns: number; rows: number; gap?: number; side?: boolean;
}) {
  return Array.from({ length: columns * rows }, (_, i) => {
    const across = (i % columns) * gap;
    const up = Math.floor(i / columns) * 0.72;
    const [x, y, z] = from;
    return (
      <mesh key={i} material={glass} position={side ? [x, y + up, z - across] : [x + across, y + up, z]}>
        <boxGeometry args={side ? [0.05, 0.42, 0.32] : [0.32, 0.42, 0.05]} />
      </mesh>
    );
  });
}

function House({ at, color, glass }: { at: [number, number]; color: string; glass: Glass }) {
  return (
    <group position={[at[0], 0, at[1]]}>
      <Box at={[0, 0.6, 0]} size={[1.35, 1.2, 1.35]} color={color} />
      <mesh position={[0, 1.6, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
        <coneGeometry args={[1.15, 0.85, 4]} />
        <meshStandardMaterial color={ROOF} roughness={0.9} flatShading />
      </mesh>
      <Windows glass={glass} from={[-0.31, 0.7, 0.69]} columns={2} rows={1} />
      <Windows glass={glass} from={[0.69, 0.7, 0.31]} columns={2} rows={1} side />
    </group>
  );
}

const SHAPES: Record<PlaceInfo["id"], (glass: Glass) => ReactNode> = {
  power: (glass) => (
    <>
      <Box at={[0, 1.2, 0.4]} size={[4.8, 2.4, 3.4]} color={BRICK} />
      <Box at={[0, 2.5, 0.4]} size={[5, 0.2, 3.6]} color={ROOF} />
      <Box at={[1.5, 3, 0.2]} size={[1.4, 0.9, 1.6]} color={CONCRETE} />
      <Tube at={[-1.4, 2.6, -0.8]} radius={0.55} top={0.38} height={5.2} color={STONE} />
      <Tube at={[0.2, 2.3, -0.8]} radius={0.55} top={0.38} height={4.6} color={STONE} />
      <Tube at={[-1.4, 4.6, -0.8]} radius={0.45} top={0.42} height={0.4} color={BRICK} />
      <Tube at={[0.2, 4, -0.8]} radius={0.45} top={0.42} height={0.4} color={BRICK} />
      <Windows glass={glass} from={[-1.86, 0.8, 2.11]} columns={7} rows={2} />
      <Windows glass={glass} from={[2.41, 0.8, 1.6]} columns={4} rows={2} side />
    </>
  ),
  water: (glass) => (
    <>
      {[[-0.8, -1.6], [0.8, -1.6], [-0.8, 0], [0.8, 0]].map(([x, z]) => (
        <Tube key={`${x}${z}`} at={[x!, 1.4, z!]} radius={0.11} height={2.8} color={ROOF} />
      ))}
      <Tube at={[0, 3.4, -0.8]} radius={1.4} height={1.6} color="#6f9aa3" />
      <mesh position={[0, 4.6, -0.8]} castShadow>
        <coneGeometry args={[1.55, 0.8, 24]} />
        <meshStandardMaterial color={ROOF} roughness={0.9} />
      </mesh>
      <Tube at={[-1.7, 0.45, 1.5]} radius={1.05} height={0.9} color={CONCRETE} />
      <mesh position={[-1.7, 0.92, 1.5]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.88, 28]} />
        <meshStandardMaterial color="#3f8fa3" roughness={0.25} />
      </mesh>
      <Box at={[1.3, 0.8, 1.5]} size={[2.4, 1.6, 1.7]} color={STONE} />
      <Box at={[1.3, 1.7, 1.5]} size={[2.6, 0.2, 1.9]} color={ROOF} />
      <Windows glass={glass} from={[0.5, 0.9, 2.37]} columns={3} rows={1} gap={0.75} />
      <Windows glass={glass} from={[2.52, 0.9, 1.8]} columns={2} rows={1} side />
    </>
  ),
  trams: (glass) => (
    <>
      <Box at={[0, 0.12, 0]} size={[4.6, 0.24, 4.6]} color={CONCRETE} />
      <Box at={[-0.4, 1, -0.2]} size={[3, 1.6, 2.4]} color={STONE} />
      <Box at={[-0.4, 1.9, -0.2]} size={[3.4, 0.2, 2.8]} color="#7d3f3a" />
      <Box at={[1.5, 1.7, -0.9]} size={[0.9, 3, 0.9]} color={BRICK} />
      <mesh position={[1.5, 3.5, -0.9]} rotation={[0, Math.PI / 4, 0]} castShadow>
        <coneGeometry args={[0.78, 0.7, 4]} />
        <meshStandardMaterial color={ROOF} flatShading />
      </mesh>
      <mesh material={glass} position={[1.5, 2.7, -0.44]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.29, 0.29, 0.05, 24]} />
      </mesh>
      <Windows glass={glass} from={[-1.55, 0.95, 1.01]} columns={4} rows={1} gap={0.75} />
      <Windows glass={glass} from={[1.11, 0.95, 0.65]} columns={2} rows={1} side />
    </>
  ),
  hospital: (glass) => (
    <>
      <Box at={[-0.6, 1.45, -0.7]} size={[3.8, 2.9, 2.2]} color="#d8cdbd" />
      <Box at={[1.5, 0.95, 0.7]} size={[2, 1.9, 3.4]} color="#c8bcae" />
      <Box at={[-0.6, 3, -0.7]} size={[4, 0.18, 2.4]} color="#4f7d78" />
      <Box at={[1.5, 1.98, 0.7]} size={[2.2, 0.16, 3.6]} color="#4f7d78" />
      <Box at={[-1.9, 3.5, -0.4]} size={[0.26, 0.9, 0.2]} color="#4f9d90" />
      <Box at={[-1.9, 3.5, -0.4]} size={[0.9, 0.26, 0.2]} color="#4f9d90" />
      <Windows glass={glass} from={[-2.1, 0.7, 0.41]} columns={4} rows={3} />
      <Windows glass={glass} from={[2.51, 0.7, 2]} columns={5} rows={2} side />
      <Windows glass={glass} from={[1.05, 0.7, 2.41]} columns={2} rows={2} gap={0.8} />
    </>
  ),
  homes: (glass) => (
    <>
      <House at={[-1.8, -1.6]} color={STONE} glass={glass} />
      <House at={[0.3, -1.8]} color={BRICK} glass={glass} />
      <House at={[2.2, -1.3]} color="#8d9a8c" glass={glass} />
      <House at={[-1.9, 1]} color="#b98a63" glass={glass} />
      <House at={[0.2, 1.4]} color="#8d9a8c" glass={glass} />
      <House at={[2.1, 1.2]} color={STONE} glass={glass} />
    </>
  ),
};

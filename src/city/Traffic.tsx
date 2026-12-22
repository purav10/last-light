import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, type ReactNode, type RefObject } from "react";
import { MathUtils, Vector3, type CurvePath, type Group } from "three";
import type { PlaceId } from "../sim/city.ts";
import { timingFor, VAN_ARRIVES } from "./acts.ts";
import { crewRoute, OUTER_RING, RING } from "./layout.ts";
import { easeInOut, loopRoute, smoothRoute } from "./route.ts";
import { Box, paint, Tube } from "./shapes.tsx";

const spot = new Vector3();
const direction = new Vector3();

function moveAlong(vehicle: Group, route: CurvePath<Vector3>, share: number, backwards = false) {
  const at = MathUtils.clamp(share, 0, 1);
  route.getPointAt(at, spot);
  route.getTangentAt(at, direction);
  vehicle.position.set(spot.x, 0, spot.z);
  vehicle.rotation.y = Math.atan2(direction.x, direction.z) + (backwards ? Math.PI : 0);
}

const Glow = ({ at, size, on }: { at: [number, number, number]; size: [number, number, number]; on: boolean }) => (
  <mesh position={at}>
    <boxGeometry args={size} />
    <meshStandardMaterial color="#4a4260" emissive="#ffd071" emissiveIntensity={on ? 1.7 : 0} />
  </mesh>
);

function Wheels({ width, length, size = 0.15 }: { width: number; length: number; size?: number }) {
  return [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]) => (
    <Tube key={`${x}${z}`} at={[(x! * width) / 2, size, (z! * length) / 2]} radius={size} height={0.12}
      color="#2c2538" rotation={[0, 0, Math.PI / 2]} />
  ));
}

function Loop({ route, start, seconds, speed, bounce = 0, children }: {
  route: CurvePath<Vector3>; start: number; seconds: number; speed: number; bounce?: number; children: ReactNode;
}) {
  const vehicle = useRef<Group>(null);
  const share = useRef(start);
  const current = useRef(speed);
  useFrame((_, frame) => {
    const delta = Math.min(frame, 0.1);
    current.current = MathUtils.damp(current.current, speed, 2, delta);
    share.current = (share.current + (delta * current.current) / seconds) % 1;
    if (!vehicle.current) return;
    moveAlong(vehicle.current, route, share.current);
    vehicle.current.position.y = Math.abs(Math.sin(share.current * seconds * 9)) * bounce;
  });
  return <group ref={vehicle}>{children}</group>;
}

export function Trams({ running, rate }: { running: boolean; rate: number }) {
  const route = useMemo(() => loopRoute(RING, 1.5), []);
  return [0, 0.085, 0.5, 0.585].map((start, i) => (
    <Loop key={start} route={route} start={start} seconds={15} speed={running ? rate : 0}>
      <Box at={[0, 0.68, 0]} size={[0.92, 0.92, 2]} color="#d9483b" />
      <Box at={[0, 1.18, 0]} size={[0.8, 0.14, 1.8]} color="#fbeed2" />
      <Box at={[0, 0.42, 0]} size={[0.96, 0.14, 2.02]} color="#fbeed2" />
      <Glow at={[0, 0.82, 0]} size={[0.95, 0.34, 1.6]} on={running} />
      {i % 2 === 1 && <Glow at={[0, 0.58, 1]} size={[0.3, 0.17, 0.05]} on={running} />}
    </Loop>
  ));
}

const CAR_COLORS = ["#79c0b4", "#f0a04b", "#a78bd0", "#f3e2b3", "#e77f79", "#79a6d8"];

export function Cars({ rate }: { rate: number }) {
  const route = useMemo(() => loopRoute(OUTER_RING, 1.8), []);
  return CAR_COLORS.map((color, i) => (
    <Loop key={color} route={route} start={(i * 0.173) % 1} seconds={30} speed={rate} bounce={0.025}>
      <Box at={[0, 0.34, 0]} size={[0.66, 0.32, 1.24]} color={color} />
      <Box at={[0, 0.6, -0.1]} size={[0.56, 0.3, 0.66]} color="#fbeed2" />
      <Wheels width={0.64} length={0.78} />
      <Glow at={[0, 0.34, 0.62]} size={[0.5, 0.1, 0.04]} on />
    </Loop>
  ));
}

export function RepairCrew({ to, time }: { to: PlaceId; time: RefObject<number> }) {
  const van = useRef<Group>(null);
  const body = useRef<Group>(null);
  const sparks = useRef<Group>(null);
  const route = useMemo(() => smoothRoute(crewRoute(to)), [to]);
  const { work, end } = timingFor("repair", to);

  useFrame(() => {
    const t = time.current;
    const arrive = MathUtils.clamp(t / VAN_ARRIVES, 0, 1);
    const leave = MathUtils.clamp((t - end) / VAN_ARRIVES, 0, 1);
    if (van.current && body.current) {
      const size = Math.min(1, t * 6, (1 - leave) * 8);
      van.current.visible = size > 0.01;
      van.current.scale.setScalar(Math.max(0.001, size) * 1.15);
      moveAlong(van.current, route, easeInOut(arrive) - easeInOut(leave), true);
      if (leave === 0) van.current.rotation.y += Math.PI;
      const moving = (arrive < 1 ? arrive : leave) * Math.PI * 2;
      body.current.rotation.x = -Math.sin(moving) * 0.1;
      body.current.position.y = arrive === 1 && leave === 0 ? 0 : Math.abs(Math.sin(t * 16)) * 0.035;
    }
    if (sparks.current) {
      sparks.current.visible = t > work && t < end;
      const age = ((t * 2.7) % 1) - 0.9;
      const life = (age < 0 ? age + 1 : age) * 2;
      sparks.current.children.forEach((spark, i) => {
        const angle = i * 2.4;
        spark.position.set(Math.cos(angle) * life * 0.9, 0.3 + Math.sin(Math.min(1, life) * Math.PI) * 0.9, Math.sin(angle) * life * 0.9);
        spark.scale.setScalar(Math.max(0.001, 1 - life));
      });
    }
  });

  return (
    <group ref={van}>
      <group ref={body}>
        <Box at={[0, 0.68, -0.18]} size={[0.84, 0.86, 1.3]} color="#ffc53d" />
        <Box at={[0, 0.5, 0.66]} size={[0.78, 0.52, 0.5]} color="#fbeed2" />
        <Box at={[0, 1.16, -0.18]} size={[0.14, 0.1, 1.1]} color="#8a5a3c" />
        <Glow at={[0, 0.42, 0.92]} size={[0.6, 0.12, 0.04]} on />
      </group>
      <Wheels width={0.82} length={1.1} size={0.18} />
      <group ref={sparks} position={[0, 0.8, 1.3]} visible={false}>
        {Array.from({ length: 9 }, (_, i) => (
          <mesh key={i}>
            <octahedronGeometry args={[0.1]} />
            <meshBasicMaterial color="#ffe37a" />
          </mesh>
        ))}
      </group>
    </group>
  );
}

const COATS = ["#e77f79", "#79a6d8", "#f0c04b", "#8cc08a", "#c493cf", "#f3e2b3", "#e9965a", "#79c0b4"];

export function Townspeople({ rate }: { rate: number }) {
  const inner = useMemo(() => loopRoute(5.1, 0.5), []);
  const outer = useMemo(() => loopRoute(9.9, 0.7), []);
  return COATS.map((coat, i) => (
    <Loop key={coat} route={i % 2 ? inner : outer} start={(i * 0.137) % 1} seconds={i % 2 ? 58 + i * 3 : 105 + i * 4}
      speed={rate} bounce={0.12}>
      <mesh position={[0, 0.36, 0]} material={paint(coat)} castShadow>
        <capsuleGeometry args={[0.15, 0.24, 6, 12]} />
      </mesh>
      <mesh position={[0, 0.68, 0]} material={paint(i % 3 ? "#f3cfa6" : "#a86f4d")} castShadow>
        <sphereGeometry args={[0.15, 14, 10]} />
      </mesh>
    </Loop>
  ));
}

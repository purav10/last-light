import { useFrame } from "@react-three/fiber";
import { useRef, type ReactNode } from "react";
import { MathUtils, type Group } from "three";
import type { PlaceId } from "../sim/city.ts";
import { alongRoute, CAR_ROUTE, crewRoute, TRAM_ROUTE, type Point } from "./layout.ts";
import { Box } from "./shapes.tsx";

function place(vehicle: Group, route: Point[], share: number) {
  const { x, z, angle } = alongRoute(route, share);
  vehicle.position.set(x, 0, z);
  vehicle.rotation.y = angle;
}

function Loop({ route, start, seconds, speed, children }: {
  route: Point[]; start: number; seconds: number; speed: number; children: ReactNode;
}) {
  const vehicle = useRef<Group>(null);
  const share = useRef(start);
  const current = useRef(speed);
  useFrame((_, delta) => {
    current.current = MathUtils.damp(current.current, speed, 3, delta);
    share.current = (share.current + (delta * current.current) / seconds) % 1;
    if (vehicle.current) place(vehicle.current, route, share.current);
  });
  return <group ref={vehicle}>{children}</group>;
}

const Glow = ({ at, size, on }: { at: [number, number, number]; size: [number, number, number]; on: boolean }) => (
  <mesh position={at}>
    <boxGeometry args={size} />
    <meshStandardMaterial color="#3a3550" emissive="#ffc261" emissiveIntensity={on ? 1.8 : 0} />
  </mesh>
);

export function Trams({ running, rate }: { running: boolean; rate: number }) {
  return [0, 0.5].map((start) => (
    <Loop key={start} route={TRAM_ROUTE} start={start} seconds={16} speed={running ? rate : 0}>
      <Box at={[0, 0.62, 0]} size={[0.8, 0.85, 2.1]} color="#b5452f" />
      <Box at={[0, 1.1, 0]} size={[0.7, 0.12, 1.9]} color="#efe0c2" />
      <Glow at={[0, 0.75, 0]} size={[0.84, 0.32, 1.7]} on={running} />
      <Glow at={[0, 0.5, 1.06]} size={[0.3, 0.16, 0.04]} on={running} />
    </Loop>
  ));
}

const CAR_COLORS = ["#7e9a96", "#c98a4b", "#8b7aa0", "#b9b09a", "#7e9a96"];

export function Cars({ rate }: { rate: number }) {
  return CAR_COLORS.map((color, i) => (
    <Loop key={i} route={CAR_ROUTE} start={(i * 0.21) % 1} seconds={34} speed={rate}>
      <Box at={[0, 0.27, 0]} size={[0.5, 0.26, 1]} color={color} />
      <Box at={[0, 0.48, -0.08]} size={[0.44, 0.22, 0.5]} color={color} />
      <Glow at={[0, 0.27, 0.51]} size={[0.4, 0.09, 0.03]} on />
    </Loop>
  ));
}

export function RepairCrew({ to, rate, dayLength }: { to: PlaceId; rate: number; dayLength: number }) {
  const van = useRef<Group>(null);
  const sparks = useRef<Group>(null);
  const clock = useRef(0);
  const route = crewRoute(to);

  useFrame((_, delta) => {
    clock.current += delta * rate;
    const day = clock.current / dayLength;
    const arriving = day < 0.35;
    const working = day >= 0.35 && day < 0.6;
    if (van.current) {
      van.current.visible = day < 0.95;
      place(van.current, route, arriving ? day / 0.35 : working ? 1 : 1 - (day - 0.6) / 0.35);
      if (day >= 0.6) van.current.rotation.y += Math.PI;
    }
    if (sparks.current) {
      sparks.current.visible = working;
      const end = alongRoute(route, 1);
      sparks.current.position.set(end.x * 1.15, 0.5, end.z);
      sparks.current.children.forEach((spark, i) => {
        const age = (clock.current * 1.6 + i / 8) % 1;
        spark.position.set(Math.sin(i * 2.4) * age * 0.9, Math.sin(age * Math.PI) * 1.3, Math.cos(i * 2.4) * age * 0.9);
      });
    }
  });

  return (
    <>
      <group ref={van}>
        <Box at={[0, 0.5, -0.12]} size={[0.68, 0.66, 1.15]} color="#f0b43c" />
        <Box at={[0, 0.38, 0.62]} size={[0.62, 0.42, 0.38]} color="#efe0c2" />
        <Glow at={[0, 0.34, 0.83]} size={[0.5, 0.1, 0.03]} on />
      </group>
      <group ref={sparks} visible={false}>
        {Array.from({ length: 8 }, (_, i) => (
          <mesh key={i}>
            <boxGeometry args={[0.1, 0.1, 0.1]} />
            <meshBasicMaterial color="#ffe08a" />
          </mesh>
        ))}
      </group>
    </>
  );
}

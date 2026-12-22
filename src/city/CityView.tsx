import { OrthographicCamera } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useRef, useSyncExternalStore, type RefObject } from "react";
import { Vector3 } from "three";
import { PLACES, type City } from "../sim/city.ts";
import type { CityEvent } from "../sim/events.ts";
import { findPlace, isWorking } from "../sim/failure.ts";
import { Building } from "./Building.tsx";
import { BOARD, OUTER_RING, POSITIONS, RING, SIGN_POSITIONS } from "./layout.ts";
import { Box } from "./shapes.tsx";
import { SupplyLines } from "./Supply.tsx";
import { Cars, RepairCrew, Trams } from "./Traffic.tsx";

interface Props {
  city: City;
  today: CityEvent[];
  rate: number;
  dayLength: number;
}

const motionQuery = () => window.matchMedia("(prefers-reduced-motion: reduce)");
const watchMotion = (onChange: () => void) => {
  const query = motionQuery();
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
};

export function CityView({ city, today, rate, dayLength }: Props) {
  const calm = useSyncExternalStore(watchMotion, () => motionQuery().matches);
  const motion = calm ? 0 : rate;
  const signs = useRef<HTMLDivElement>(null);
  const dark = PLACES.filter(({ id }) => !isWorking(city, id)).map(({ name }) => name);

  return (
    <div className="city" role="img" aria-label={dark.length ? `The city. Dark: ${dark.join(", ")}.` : "The city. Every light is on."}>
      <Canvas shadows="percentage" dpr={[1, 2]}>
        <Camera />
        <PlaceSigns signs={signs} />
        <hemisphereLight args={["#8d8fd0", "#4a3550", 1.5]} />
        <directionalLight
          position={[-9, 18, 12]} intensity={1.7} color="#ffd0a8" castShadow
          shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} shadow-normalBias={0.04}
          shadow-camera-left={-19} shadow-camera-right={19} shadow-camera-top={19} shadow-camera-bottom={-19}
        />
        <Ground />
        {PLACES.map((info) => (
          <Building key={info.id} info={info} place={findPlace(city, info.id)}
            working={isWorking(city, info.id)} rate={rate} calm={calm} />
        ))}
        <SupplyLines isFlowing={(id) => isWorking(city, id)} rate={motion} />
        <Trams running={isWorking(city, "trams")} rate={motion} />
        <Cars rate={motion} />
        {!calm && today.filter(({ type }) => type === "repaired").map(({ day, place }) => (
          <RepairCrew key={`${day}-${place}`} to={place} rate={rate} dayLength={dayLength} />
        ))}
      </Canvas>
      <div ref={signs} aria-hidden>
        {PLACES.map(({ id, name }) => {
          const broken = findPlace(city, id).darkDays > 0;
          const state = broken ? "broken" : isWorking(city, id) ? "working" : "cut-off";
          return <span key={id} className="sign" data-state={state}>{name}</span>;
        })}
      </div>
    </div>
  );
}

function Camera() {
  const { width, height } = useThree((state) => state.size);
  return (
    <OrthographicCamera
      makeDefault position={[30, 27, 30]} near={1} far={120}
      zoom={Math.min(width / 38, height / 29)}
      onUpdate={(camera) => camera.lookAt(0, 1.2, 0)}
    />
  );
}

const projected = new Vector3();

function PlaceSigns({ signs }: { signs: RefObject<HTMLDivElement | null> }) {
  useFrame(({ camera, size }) => {
    PLACES.forEach(({ id }, i) => {
      const sign = signs.current?.children[i];
      if (!(sign instanceof HTMLElement)) return;
      projected.set(...SIGN_POSITIONS[id]).project(camera);
      const x = ((projected.x + 1) / 2) * size.width;
      const y = ((1 - projected.y) / 2) * size.height;
      sign.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
    });
  });
  return null;
}

const ROAD = "#363a58";

function Ground() {
  const ring = (half: number, width: number) => [
    <Box key={`${half}n`} at={[0, 0.02, -half]} size={[half * 2 + width, 0.05, width]} color={ROAD} />,
    <Box key={`${half}s`} at={[0, 0.02, half]} size={[half * 2 + width, 0.05, width]} color={ROAD} />,
    <Box key={`${half}w`} at={[-half, 0.02, 0]} size={[width, 0.05, half * 2 + width]} color={ROAD} />,
    <Box key={`${half}e`} at={[half, 0.02, 0]} size={[width, 0.05, half * 2 + width]} color={ROAD} />,
  ];
  const reach = OUTER_RING - RING;
  const middle = (OUTER_RING + RING) / 2;
  return (
    <>
      <Box at={[0, -0.6, 0]} size={[BOARD, 1.2, BOARD]} color="#5a6079" />
      {ring(RING, 1.5)}
      {ring(OUTER_RING, 1.3)}
      {[-1, 1].map((side) => (
        <group key={side}>
          <Box at={[0, 0.02, side * middle]} size={[1.4, 0.05, reach]} color={ROAD} />
          <Box at={[side * middle, 0.02, 0]} size={[reach, 0.05, 1.4]} color={ROAD} />
          <Box at={[0, 0.021, side * 7.2]} size={[9, 0.05, 1.1]} color={ROAD} />
        </group>
      ))}
      {PLACES.filter(({ id }) => id !== "trams").map(({ id }) => {
        const [x, z] = POSITIONS[id];
        return <Box key={id} at={[x, 0.03, z]} size={[6, 0.08, 6]} color="#6d7083" />;
      })}
      {TREES.map(([x, z]) => (
        <mesh key={`${x}${z}`} position={[x, 0.75, z]} castShadow>
          <coneGeometry args={[0.45, 1.5, 7]} />
          <meshStandardMaterial color="#4c6a5c" flatShading />
        </mesh>
      ))}
    </>
  );
}

const TREES: [number, number][] = [
  [-2, -9.4], [2, -9.6], [2.1, 9.4], [-2.2, 9.5], [9.5, 2], [9.4, -2.2], [-9.5, 2.1], [-9.3, -2],
  [6, 2], [5.8, -2.1], [-6, -2.1], [-5.8, 2], [2, 5.5], [-2, -5.6],
];

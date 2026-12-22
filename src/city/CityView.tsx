import { MapControls, OrthographicCamera } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useMemo, useRef, useSyncExternalStore, type ReactNode, type RefObject } from "react";
import { MathUtils, Vector3, type Group } from "three";
import { PLACES, type City, type PlaceId } from "../sim/city.ts";
import type { CityEvent } from "../sim/events.ts";
import { findPlace, isWorking } from "../sim/failure.ts";
import { actFor } from "./acts.ts";
import { Building } from "./Building.tsx";
import { Ground } from "./Ground.tsx";
import { POSITIONS, SIGN_POSITIONS, STAGES } from "./layout.ts";
import { Manager } from "./Manager.tsx";
import { SupplyLines } from "./Supply.tsx";
import { thoughtFor } from "./thoughts.ts";
import { Cars, RepairCrew, Townspeople, Trams } from "./Traffic.tsx";

interface Props {
  city: City;
  today: CityEvent[];
  rate: number;
}

const motionQuery = () => window.matchMedia("(prefers-reduced-motion: reduce)");
const watchMotion = (onChange: () => void) => {
  const query = motionQuery();
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
};

export function CityView({ city, today, rate }: Props) {
  const calm = useSyncExternalStore(watchMotion, () => motionQuery().matches);
  const motion = calm ? 0 : rate;
  const time = useRef(0);
  const signs = useRef<HTMLDivElement>(null);
  const speech = useRef<HTMLDivElement>(null);
  const failed = today.filter(({ type }) => type === "failed").map(({ place }) => place);
  const dark = PLACES.filter(({ id }) => !isWorking(city, id)).map(({ name }) => name);
  const thought = useMemo(() => thoughtFor(city, today), [city, today]);

  return (
    <div className="city">
      <Canvas shadows="percentage" dpr={[1, 1.5]} role="img"
        aria-label={dark.length ? `The city. Dark: ${dark.join(", ")}.` : "The city. Every light is on."}>
        <DayClock day={city.day} rate={rate} time={time} />
        <Camera />
        <PlaceSigns signs={signs} />
        <Speech bubble={speech} speaker={thought?.place ?? null} />
        <hemisphereLight args={["#c6c4ff", "#8a5a72", 1.9]} />
        <directionalLight
          position={[-9, 18, 12]} intensity={2.1} color="#ffd9b0" castShadow
          shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} shadow-normalBias={0.04}
          shadow-camera-left={-19} shadow-camera-right={19} shadow-camera-top={19} shadow-camera-bottom={-19}
        />
        <Shaken strong={failed.length > 0 && !calm} time={time}>
          <Ground powered={isWorking(city, "power")} />
          {PLACES.map((info) => {
            const place = findPlace(city, info.id);
            const act = actFor(place, today);
            return (
              <group key={info.id}>
                <Building info={info} place={place} act={act} working={isWorking(city, info.id)}
                  justFailed={failed.includes(info.id)} time={time} rate={rate} calm={calm} />
                <Manager place={place} act={act} time={time} calm={calm} />
              </group>
            );
          })}
          <SupplyLines isFlowing={(id) => isWorking(city, id)} rate={motion} />
          <Trams running={isWorking(city, "trams")} rate={motion} />
          <Cars rate={motion} />
          <Townspeople rate={motion} />
          {!calm && city.places.filter((place) => actFor(place, today) === "repair").map(({ id }) => (
            <RepairCrew key={`${city.day}-${id}`} to={id} time={time} />
          ))}
        </Shaken>
      </Canvas>
      <div ref={signs} aria-hidden>
        {PLACES.map(({ id, name }) => {
          const working = isWorking(city, id);
          const state = findPlace(city, id).darkDays > 0 ? "broken" : working ? "working" : "cut-off";
          return (
            <div key={id} className="marker">
              <span className="sign" data-state={state}>{name}</span>
              {working && city.day > 0 && <b key={`+${city.day}`} className="point">+1</b>}
            </div>
          );
        })}
      </div>
      <div ref={speech} className="marker" aria-hidden>
        {thought && <q key={city.day} className="thought">{thought.text}</q>}
      </div>
    </div>
  );
}

function DayClock({ day, rate, time }: { day: number; rate: number; time: RefObject<number> }) {
  const shown = useRef(day);
  useFrame((_, delta) => {
    if (shown.current !== day) {
      shown.current = day;
      time.current = 0;
    }
    time.current += Math.min(delta, 0.1) * rate;
  }, -1);
  return null;
}

function Shaken({ strong, time, children }: { strong: boolean; time: RefObject<number>; children: ReactNode }) {
  const world = useRef<Group>(null);
  useFrame(() => {
    const t = time.current;
    const force = strong ? Math.max(0, 0.7 - t) * 0.22 : 0;
    world.current?.position.set(Math.sin(t * 61) * force, Math.sin(t * 47) * force, 0);
  });
  return <group ref={world}>{children}</group>;
}

function Camera() {
  const { width, height } = useThree((state) => state.size);
  const panels = width > 1000 ? 590 : 0;
  const zoom = Math.min((width - panels) / 27, height / 23);
  return (
    <>
      <OrthographicCamera makeDefault position={[40, 37.2, 40]} near={1} far={160} zoom={zoom} />
      <MapControls target={[0, 1.2, 0]} enableRotate={false} enableZoom={panels > 0} enablePan={panels > 0}
        minZoom={zoom * 0.7} maxZoom={zoom * 3} zoomSpeed={0.8} />
    </>
  );
}

const projected = new Vector3();

function Speech({ bubble, speaker }: { bubble: RefObject<HTMLDivElement | null>; speaker: PlaceId | null }) {
  useFrame(({ camera, size }) => {
    if (!bubble.current || !speaker) return;
    const [x, z] = POSITIONS[speaker];
    const { rest, work } = STAGES[speaker];
    projected.set(x + (rest[0] + work[0]) / 2, 2.5, z + (rest[1] + work[1]) / 2).project(camera);
    const margin = (size.width > 1000 ? 306 : 8) + (bubble.current.firstElementChild?.clientWidth ?? 0) / 2;
    const left = MathUtils.clamp(((projected.x + 1) / 2) * size.width, margin, size.width - margin);
    bubble.current.style.transform = `translate(${left}px, ${((1 - projected.y) / 2) * size.height}px)`;
  });
  return null;
}

function PlaceSigns({ signs }: { signs: RefObject<HTMLDivElement | null> }) {
  useFrame(({ camera, size }) => {
    PLACES.forEach(({ id }, i) => {
      const sign = signs.current?.children[i];
      if (!(sign instanceof HTMLElement)) return;
      projected.set(...SIGN_POSITIONS[id]).project(camera);
      const x = ((projected.x + 1) / 2) * size.width;
      const y = ((1 - projected.y) / 2) * size.height;
      sign.style.transform = `translate(${x}px, ${y}px)`;
    });
  });
  return null;
}

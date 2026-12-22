import { MapControls, OrthographicCamera } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Suspense, useMemo, useRef, useSyncExternalStore, type ReactNode, type RefObject } from "react";
import { Color, MathUtils, Vector3, type DirectionalLight, type Group, type HemisphereLight } from "three";
import { LAST_DAY } from "../sim/day.ts";
import { PLACES, type City, type PlaceId } from "../sim/city.ts";
import type { CityEvent } from "../sim/events.ts";
import { findPlace, isWorking } from "../sim/failure.ts";
import { actFor } from "./acts.ts";
import { Building } from "./Building.tsx";
import { Ground } from "./Ground.tsx";
import { POSITIONS, REST, SIGN_HEIGHTS, WORK } from "./layout.ts";
import { Manager } from "./Manager.tsx";
import { SupplyLines } from "./Supply.tsx";
import { thoughtFor } from "./thoughts.ts";
import { Villagers } from "./Villagers.tsx";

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
      <Canvas flat shadows="percentage" dpr={[1, 1.5]} role="img"
        aria-label={dark.length ? `The village. Stopped: ${dark.join(", ")}.` : "The village. Everything is working."}>
        <DayClock day={city.day} rate={rate} time={time} />
        <Camera />
        <PlaceSigns signs={signs} />
        <Speech bubble={speech} speaker={thought?.place ?? null} />
        <Daylight day={city.day} />
        <Suspense fallback={null}>
          <Shaken strong={failed.length > 0 && !calm} time={time}>
            <Ground />
            {PLACES.map(({ id }) => {
              const place = findPlace(city, id);
              const act = actFor(place, today);
              return (
                <group key={id}>
                  <Building place={place} day={city.day} act={act} working={isWorking(city, id)}
                    justFailed={failed.includes(id)} time={time} rate={rate} calm={calm} />
                  <Manager place={place} act={act} time={time} rate={rate} calm={calm} />
                </group>
              );
            })}
            <SupplyLines isFlowing={(id) => isWorking(city, id)} rate={motion} />
            <Villagers trading={isWorking(city, "market")} rate={motion} />
          </Shaken>
        </Suspense>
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

const NOON = { sun: new Color("#fff3da"), sky: new Color("#ffffff"), ground: new Color("#b7c98a") };
const LAST_LIGHT = { sun: new Color("#ff8a4c"), sky: new Color("#7f86d8"), ground: new Color("#5a4a78") };

/** The sun sinks over the 30 days, so the final day is the last light. */
function Daylight({ day }: { day: number }) {
  const sun = useRef<DirectionalLight>(null);
  const sky = useRef<HemisphereLight>(null);
  const shown = useRef(day / LAST_DAY);
  useFrame((_, delta) => {
    shown.current = MathUtils.damp(shown.current, day / LAST_DAY, 1.5, Math.min(delta, 0.1));
    const dusk = shown.current ** 1.6;
    if (!sun.current || !sky.current) return;
    sun.current.color.lerpColors(NOON.sun, LAST_LIGHT.sun, dusk);
    sun.current.intensity = MathUtils.lerp(2.1, 1.25, dusk);
    sun.current.position.set(-9 - dusk * 9, 20 - dusk * 9, 13);
    sky.current.color.lerpColors(NOON.sky, LAST_LIGHT.sky, dusk);
    sky.current.groundColor.lerpColors(NOON.ground, LAST_LIGHT.ground, dusk);
    sky.current.intensity = MathUtils.lerp(1.65, 0.95, dusk);
  });
  return (
    <>
      <hemisphereLight ref={sky} />
      <directionalLight ref={sun} castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} shadow-normalBias={0.05}
        shadow-camera-left={-21} shadow-camera-right={21} shadow-camera-top={21} shadow-camera-bottom={-21} shadow-camera-far={70} />
    </>
  );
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
    projected.set(x + (REST[0] + WORK[0]) / 2, 2.9, z + (REST[1] + WORK[1]) / 2).project(camera);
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
      const [px, pz] = POSITIONS[id];
      projected.set(px, SIGN_HEIGHTS[id], pz).project(camera);
      const x = ((projected.x + 1) / 2) * size.width;
      const y = ((1 - projected.y) / 2) * size.height;
      sign.style.transform = `translate(${x}px, ${y}px)`;
    });
  });
  return null;
}

import { OrthographicCamera } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Suspense, useMemo, useRef, type ReactNode, type RefObject } from "react";
import { Color, MathUtils, Vector3, type DirectionalLight, type Group, type HemisphereLight, type OrthographicCamera as Ortho } from "three";
import { LAST_DAY } from "../sim/day.ts";
import { PLACES, type City, type PlaceId } from "../sim/city.ts";
import type { CityEvent } from "../sim/events.ts";
import type { Decision } from "../sim/managers.ts";
import { findPlace, isWorking } from "../sim/failure.ts";
import { stormAhead } from "../sim/storms.ts";
import { actFor, targetFor } from "./acts.ts";
import { Building } from "./Building.tsx";
import { useCalm } from "./calm.ts";
import { WarmUp } from "./WarmUp.tsx";
import { SHAKE } from "./wreck.ts";
import { Ground } from "./Ground.tsx";
import { LABEL_SPOT, onScreen, POSITIONS, REST, WORK } from "./layout.ts";
import { Manager } from "./Manager.tsx";
import { Mayor } from "./Mayor.tsx";
import { PlaceSign } from "./PlaceSign.tsx";
import { Spot } from "./Spot.tsx";
import { Storm } from "./Storm.tsx";
import { thoughtFor } from "./thoughts.ts";
import { Villagers } from "./Villagers.tsx";

/** A fixed view of part of the village, in place of the one that makes room for the controls. */
export interface Shot {
  /** The middle of these places is the middle of the picture. Leave it out for the whole village. */
  between?: PlaceId[];
  across: number;
  tall: number;
}

interface Props {
  city: City;
  today: CityEvent[];
  /** What the managers weighed up today. */
  decisions: Decision[];
  /** What they would do tomorrow if every report were true. */
  plans: Decision[];
  rate: number;
  /** Shows only the village, without signs, behind the title. */
  intro?: boolean;
  /** The place the camera leans towards while the news is read out. */
  focus?: PlaceId | null;
  /** Height of the controls covering the bottom of the view, in pixels. */
  covered?: number;
  shot?: Shot;
  /** Stops drawing, for when nobody can see it. */
  asleep?: boolean;
  /** Built out of sight: buildings are already standing, and `onReady` tells when it can be shown without a hitch. */
  onReady?: () => void;
  canVisit?: boolean;
  pointed?: PlaceId | null;
  onPoint?: (place: PlaceId | null) => void;
  onVisit?: (place: PlaceId) => void;
}

const didVisit = ({ type }: CityEvent) => type === "visited" || type === "caught";

export function CityView({ city, today, decisions, plans, rate, intro = false, focus = null, covered = 0, shot, asleep = false, onReady, canVisit = false, pointed = null, onPoint, onVisit }: Props) {
  const calm = useCalm();
  const time = useRef(0);
  const signs = useRef<HTMLDivElement>(null);
  const speech = useRef<HTMLDivElement>(null);
  const failed = today.filter(({ type }) => type === "failed").map(({ place }) => place);
  const stopped = PLACES.filter(({ id }) => !isWorking(city, id)).map(({ name }) => name);
  const working = Object.fromEntries(PLACES.map(({ id }) => [id, isWorking(city, id)])) as Record<PlaceId, boolean>;
  const thought = useMemo(() => thoughtFor(city, today, decisions), [city, today, decisions]);
  const visited = today.find(didVisit);
  const storm = today.some(({ type }) => type === "storm") ? city.storms.find(({ day }) => day === city.day) : stormAhead(city);
  const choose = (id: PlaceId) => canVisit && onVisit?.(id);

  return (
    <div className="city" data-pointing={canVisit && pointed !== null}>
      <Canvas flat frameloop={asleep ? "never" : "always"} shadows="percentage" dpr={[1, 1.5]} role="img"
        aria-label={stopped.length ? `The village. Stopped: ${stopped.join(", ")}.` : "The village. Everything is working."}>
        <DayClock day={city.day} rate={rate} time={time} />
        <Camera intro={intro} focus={focus} covered={covered} shot={shot} calm={calm} />
        <PlaceSigns signs={signs} />
        <Speech bubble={speech} speaker={thought?.place ?? null} />
        <Daylight day={city.day} />
        <Suspense fallback={null}>
          <Shaken day={failed.length > 0 && !calm ? city.day : null}>
            <Ground />
            {PLACES.map(({ id }) => {
              const place = findPlace(city, id);
              const act = actFor(place, today);
              return (
                <group key={id}>
                  <group
                    onClick={() => choose(id)}
                    onPointerOver={(event) => { event.stopPropagation(); onPoint?.(id); }}
                    onPointerOut={() => onPoint?.(null)}
                  >
                    <Building place={place} day={city.day} act={act} working={isWorking(city, id)}
                      failing={failed.indexOf(id)} loosened={today.some((event) => event.type === "loosened" && event.place === id)} time={time} rate={rate} calm={calm} settled={onReady !== undefined} />
                  </group>
                  <Manager place={place} day={city.day} act={act} target={targetFor(place, today)} justFailed={failed.includes(id)} rate={rate} calm={calm} />
                  <Spot place={id} chosen={city.visit === id} hinted={canVisit && pointed === id} calm={calm} />
                </group>
              );
            })}
            <Villagers working={working} rate={Math.min(rate, 2)} calm={calm} />
            <Mayor place={city.visit ?? visited?.place ?? null} visiting={!city.visit && visited !== undefined} calm={calm} />
            {storm && <Storm key={storm.day} place={storm.place} daysAway={storm.day - city.day} time={time} rate={rate} calm={calm} />}
          </Shaken>
          <WarmUp onReady={onReady} />
        </Suspense>
      </Canvas>
      <div ref={signs} className="signs" data-hidden={intro} inert={intro}>
        {PLACES.map(({ id }) => (
          <div key={id} className="marker">
            <PlaceSign id={id} city={city} today={today} plan={plans.find(({ place }) => place.id === id)?.chosen.move} hovered={pointed === id} disabled={!canVisit}
              onHover={(on) => onPoint?.(on ? id : null)} onVisit={() => choose(id)} />
            {isWorking(city, id) && city.day > 0 && <b key={city.day} className="point" aria-hidden>+1</b>}
          </div>
        ))}
      </div>
      <div ref={speech} className="marker" aria-hidden>
        {thought && !intro && <q key={city.day} className="thought">{thought.text}</q>}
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

const NOON = { sun: new Color("#fff4dc"), sky: new Color("#ffffff"), ground: new Color("#dfe4c4") };
const GOLDEN = { sun: new Color("#ffca85"), sky: new Color("#ffe9cf"), ground: new Color("#d9c9a4") };
const LAST_LIGHT = { sun: new Color("#dcc0a0"), sky: new Color("#7eaccb"), ground: new Color("#567a86") };
const GOLDEN_FROM = 0.72;

/** The sun sinks over the 30 days, so the final day is the last light. */
function Daylight({ day }: { day: number }) {
  const sun = useRef<DirectionalLight>(null);
  const sky = useRef<HemisphereLight>(null);
  const shown = useRef(day / LAST_DAY);
  useFrame((_, delta) => {
    shown.current = MathUtils.damp(shown.current, day / LAST_DAY, 1.5, Math.min(delta, 0.1));
    if (!sun.current || !sky.current) return;
    const late = shown.current > GOLDEN_FROM;
    const [from, to] = late ? [GOLDEN, LAST_LIGHT] : [NOON, GOLDEN];
    const mix = late ? (shown.current - GOLDEN_FROM) / (1 - GOLDEN_FROM) : (shown.current / GOLDEN_FROM) ** 1.5;
    sun.current.color.lerpColors(from.sun, to.sun, mix);
    sky.current.color.lerpColors(from.sky, to.sky, mix);
    sky.current.groundColor.lerpColors(from.ground, to.ground, mix);
    sun.current.intensity = late ? MathUtils.lerp(1.55, 0.95, mix) : MathUtils.lerp(1.75, 1.55, mix);
    sky.current.intensity = late ? MathUtils.lerp(1.85, 1.15, mix) : MathUtils.lerp(1.95, 1.85, mix);
    sun.current.position.set(-6 - shown.current * 16, 22 - shown.current * 12, 10);
  });
  return (
    <>
      <hemisphereLight ref={sky} />
      <directionalLight ref={sun} castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} shadow-normalBias={0.05}
        shadow-radius={3} shadow-camera-left={-26} shadow-camera-right={26} shadow-camera-top={26} shadow-camera-bottom={-26} shadow-camera-far={80} />
    </>
  );
}

/** Jolts the whole village at the moment the first place bursts. */
function Shaken({ day, children }: { day: number | null; children: ReactNode }) {
  const world = useRef<Group>(null);
  const since = useRef({ day, seconds: 9 });
  useFrame((_, frame) => {
    const jolt = since.current;
    if (jolt.day !== day) Object.assign(jolt, { day, seconds: day === null ? 9 : -SHAKE });
    jolt.seconds += Math.min(frame, 0.1);
    const force = jolt.seconds > 0 ? Math.max(0, 0.5 - jolt.seconds) * 0.4 : 0;
    world.current?.position.set(Math.sin(jolt.seconds * 61) * force, Math.sin(jolt.seconds * 47) * force, 0);
  });
  return <group ref={world}>{children}</group>;
}

const EYE = new Vector3(40, 36, 40);
const FLATTENED = 0.537;
const VILLAGE_CENTRE: [right: number, down: number] = [-0.6, -2.6];

function Camera({ intro, focus, covered, shot, calm }: { intro: boolean; focus: PlaceId | null; covered: number; shot?: Shot; calm: boolean }) {
  const { width, height } = useThree((state) => state.size);
  const camera = useRef<Ortho>(null);
  const aim = useRef<{ right: number; down: number; zoom: number }>(undefined);

  useFrame((_, frame) => {
    if (!camera.current) return;
    const phone = width <= 760;
    const [across, top, bottom] = phone ? [27, 110, covered + 24] : [36, 84, covered + 40];
    const fit = Math.min(width / across, (height - top - bottom) / 17.5);
    let zoom = fit;
    let [right, down] = VILLAGE_CENTRE;
    let shift = (bottom - top) / 2;
    if (shot) {
      zoom = Math.min(width / shot.across, height / shot.tall);
      const spots = (shot.between ?? []).map((id) => POSITIONS[id]);
      const middle = (of: (x: number, z: number) => number) => spots.reduce((sum, [x, z]) => sum + of(x, z) * Math.SQRT1_2, 0) / spots.length;
      if (spots.length > 0) [right, down] = [middle((x, z) => x - z), middle((x, z) => x + z)];
      shift = 0;
    } else if (intro) {
      zoom = phone ? fit * 1.05 : Math.max(fit, width / 38);
      right -= phone ? 0 : (width * 0.235) / zoom;
      shift = phone ? height * 0.17 : 0;
    } else if (focus) {
      const [x, z] = POSITIONS[focus];
      right = MathUtils.lerp(right, (x - z) * Math.SQRT1_2, 0.8);
      down = MathUtils.lerp(down, (x + z) * Math.SQRT1_2, 0.8);
      zoom = fit * 1.4;
      shift = height * (phone ? 0.2 : 0.13);
    }
    down += shift / zoom / FLATTENED;
    const ease = calm || !aim.current ? 1 : 1 - Math.exp(-Math.min(frame, 0.1) * 3.2);
    const now = (aim.current ??= { right, down, zoom });
    now.right += (right - now.right) * ease;
    now.down += (down - now.down) * ease;
    now.zoom += (zoom - now.zoom) * ease;
    const [x, z] = onScreen(now.right, now.down);
    camera.current.position.set(x + EYE.x, EYE.y, z + EYE.z);
    camera.current.lookAt(x, 0, z);
    camera.current.zoom = now.zoom;
    camera.current.updateProjectionMatrix();
    camera.current.updateMatrixWorld();
  });

  return <OrthographicCamera ref={camera} makeDefault near={-60} far={220} />;
}

const projected = new Vector3();

function Speech({ bubble, speaker }: { bubble: RefObject<HTMLDivElement | null>; speaker: PlaceId | null }) {
  useFrame(({ camera, size }) => {
    if (!bubble.current || !speaker) return;
    const [x, z] = POSITIONS[speaker];
    projected.set(x + (REST[0] + WORK[0]) / 2, 3.3, z + (REST[1] + WORK[1]) / 2).project(camera);
    const margin = 12 + (bubble.current.firstElementChild?.clientWidth ?? 0) / 2;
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
      const [x, z] = POSITIONS[id];
      projected.set(x + LABEL_SPOT[0], 0, z + LABEL_SPOT[1]).project(camera);
      const half = (sign.firstElementChild?.clientWidth ?? 0) / 2 + 6;
      const left = MathUtils.clamp(((projected.x + 1) / 2) * size.width, half, size.width - half);
      sign.style.transform = `translate(${left}px, ${((1 - projected.y) / 2) * size.height}px)`;
    });
  });
  return null;
}

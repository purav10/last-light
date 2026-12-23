import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, type RefObject } from "react";
import { Color, MathUtils, type Group, type MeshStandardMaterial, type Object3D, type PointLight } from "three";
import type { Place, PlaceId } from "../sim/city.ts";
import { LAST_DAY } from "../sim/day.ts";
import { timingFor, type Act } from "./acts.ts";
import { Banner } from "./Banner.tsx";
import { Debris } from "./Debris.tsx";
import { Fire } from "./Fire.tsx";
import { POSITIONS } from "./layout.ts";
import { useProp, usePropCopies, useTone, type Part } from "./models.ts";
import { Planks } from "./Planks.tsx";
import type { Vector } from "./shapes.tsx";
import { Burst, Smoke } from "./Smoke.tsx";
import { SHAKE } from "./wreck.ts";

const WORN_FROM = 50;
const BURNING_FROM = 58;
const BLAZING_AT = 90;
const RISE_ORDER: PlaceId[] = ["market", "windmill", "homes", "watermill", "infirmary"];

const FRESH = new Color("#ffffff");
const WORN = new Color("#b39a8c");
const STOPPED = new Color("#8b8d99");
const LAMPLIGHT = new Color("#ffc56b");
const FIRELIGHT = new Color("#ff8a3a");

const PARTS: Record<PlaceId, Part[]> = {
  windmill: [
    { model: "windmill", at: [0, 0, -0.5], scale: 4 },
  ],
  watermill: [
    { model: "watermill", at: [-0.2, 1.1, -0.9], scale: 3.7 },
  ],
  market: [{ model: "market", at: [0, 0, -0.5], scale: 2.7 }],
  infirmary: [
    { model: "infirmary", at: [0, 0, -0.6], scale: 3.5 },
  ],
  homes: [
    { model: "home_b", at: [-1.5, 0, -1.4], scale: 2.7, turn: 0.15 },
    { model: "home_a", at: [1.4, 0, -1.5], scale: 2.9, turn: -0.1 },
    { model: "home_c", at: [-1.6, 0, 1], scale: 2.6 },
    { model: "home_a", at: [1.2, 0, 0.8], scale: 2.4, turn: 0.2 },
  ],
};

const FIRES: Record<PlaceId, Vector[]> = {
  windmill: [[0.9, 1.6, 0.5], [-0.9, 0.5, 0.8]],
  watermill: [[-0.9, 3.4, -0.3], [1.4, 0.6, 0.6]],
  market: [[-1, 1.7, 0.2], [1.4, 0.9, 0.4]],
  infirmary: [[-0.8, 2.3, 0.4], [1.1, 0.5, 1.1]],
  homes: [[-1.4, 2.4, -0.6], [1.3, 1.5, 1.3]],
};

/** What still burns in the ruins. */
const EMBERS: Record<PlaceId, Vector[]> = {
  windmill: [[0.9, 0.15, 0.8], [-1.1, 0.2, 0.3]],
  watermill: [[0.9, 0.15, 0.8], [-1.1, 0.2, 0.3]],
  market: [[0.9, 0.15, 0.8], [-1.1, 0.2, 0.3]],
  infirmary: [[0.9, 0.15, 0.8], [-1.1, 0.2, 0.3]],
  homes: [[-0.8, 0.15, -0.1], [1.7, 0.15, 1.4]],
};
const LONG_AGO = 99;
const NEXT_DOMINO = 0.35;

interface Props {
  place: Place;
  day: number;
  act: Act;
  working: boolean;
  /** How many places broke before this one today, or -1 if it did not break today. */
  failing: number;
  loosened: boolean;
  time: RefObject<number>;
  rate: number;
  calm: boolean;
  /** Already standing when first seen, instead of springing up. */
  settled: boolean;
}

function springUp(t: number): number {
  if (t <= 0) return 0.001;
  return t >= 1 ? 1 : 1 - Math.cos(t * Math.PI * 2.6) * Math.exp(-5.5 * t);
}

export function Building({ place, day, act, working, failing, loosened, time, rate, calm, settled }: Props) {
  const body = useRef<Group>(null);
  const intact = useRef<Group>(null);
  const ruin = useRef<Group>(null);
  const aftermath = useRef<Group>(null);
  const scaffold = useRef<Group>(null);
  const lamp = useRef<PointLight>(null);
  const age = useRef(calm || settled ? 9 : 0);
  const tint = useTone("building");
  const { id } = place;
  const broken = place.darkDays > 0;
  const wasBroken = useRef(broken);
  /** Seconds since it burst, in real time: the news slows the village down, but not this. */
  const burst = useRef(LONG_AGO);
  const rebuilt = useRef(LONG_AGO);
  const heat = broken ? 0 : MathUtils.clamp((place.trueWear - BURNING_FROM) / (BLAZING_AT - BURNING_FROM), 0, 1);

  const embers = broken ? 0.12 + place.darkDays * 0.05 : 0;
  const models = usePropCopies(PARTS[id], tint);

  useFrame((_, frame) => {
    const delta = Math.min(frame, 0.1);
    age.current += delta;
    const wear = MathUtils.clamp((place.trueWear - WORN_FROM) / 40, 0, 1);
    const target = working ? FRESH : STOPPED;
    tint.color.lerp(target.clone().lerp(WORN, working ? wear : 0), 1 - Math.exp(-delta * 5));
    if (lamp.current) {
      const evening = working ? Math.max(0, day / LAST_DAY - 0.55) * 20 : 0;
      lamp.current.intensity = MathUtils.damp(lamp.current.intensity, Math.max(evening, heat * 26, embers * 22), 5, delta);
      lamp.current.color.lerp(heat > 0 || broken ? FIRELIGHT : LAMPLIGHT, 1 - Math.exp(-delta * 5));
    }

    if (wasBroken.current !== broken) {
      wasBroken.current = broken;
      if (broken && failing >= 0) burst.current = -SHAKE - failing * NEXT_DOMINO;
      if (!broken) {
        rebuilt.current = 0;
        burst.current = LONG_AGO;
      }
    }
    if (rate > 0) burst.current += delta;
    rebuilt.current += delta;
    const { work, end } = timingFor(act);
    const t = time.current;
    const repairing = act === "repair" && t > work - 0.3 && t < end;
    const hammering = repairing || ((act === "patch" || act === "sabotage") && t > work && t < end);
    const hit = hammering && !calm ? Math.max(0, 1 - ((t * 1.27) % 1) * 5) : 0;
    const falling = broken && burst.current < 0;
    const strain = falling && !calm ? Math.max(0, 1 + burst.current / SHAKE) : 0;
    const rise = calm ? 1 : springUp((age.current - 0.1 - RISE_ORDER.indexOf(id) * 0.12) / 0.9);

    body.current?.scale.set(rise * (1 + hit * 0.02), rise * (1 - hit * 0.04), rise * (1 + hit * 0.02));
    if (intact.current) {
      const up = calm ? 1 : springUp(rebuilt.current / 0.9);
      intact.current.visible = !broken || (falling && !calm);
      intact.current.scale.set(up * (1 + strain * 0.06), up * (1 - strain * 0.05), up * (1 + strain * 0.06));
      intact.current.position.x = Math.sin(age.current * 75) * strain * 0.13;
      intact.current.rotation.z = Math.sin(age.current * 58) * strain * 0.03;
    }
    if (ruin.current) {
      ruin.current.visible = broken && (calm || !falling);
      if (aftermath.current) aftermath.current.visible = ruin.current.visible;
      ruin.current.scale.setScalar(calm ? 1 : springUp(burst.current / 0.5));
    }
    if (scaffold.current) {
      const size = MathUtils.damp(scaffold.current.scale.y, repairing ? 1 : 0.001, 10, delta);
      scaffold.current.scale.set(1, size, 1);
      scaffold.current.visible = size > 0.03;
    }
  });

  const [x, z] = POSITIONS[id];
  return (
    <group position={[x, 0.02, z]}>
      <group ref={body}>
        <group ref={intact}>
          {PARTS[id].map((part, i) => <Piece key={i} part={part} model={models[i]!} spin={working && !calm ? rate : 0} />)}
        </group>
        <group ref={ruin} visible={false}><Ruin id={id} tint={tint} /></group>
        <group ref={scaffold} visible={false}><Scaffold tint={tint} /></group>
        <Banner hidden={place.trueWear - place.reportedWear} fallen={broken || act === "caught"} />
        <Planks patched={!broken && place.looseOn.length > 0} falling={loosened} time={time} calm={calm} />
      </group>
      {FIRES[id].map((at, i) => (
        <Fire key={i} at={at} strength={i === 0 ? heat : Math.max(0, heat * 1.6 - 0.6)} rate={rate} calm={calm} />
      ))}
      <group ref={aftermath} visible={false}>
        {EMBERS[id].map((at, i) => <Fire key={i} at={at} strength={embers} rate={rate} calm={calm} />)}
        {broken && !calm && <Smoke at={[0, 1.2, -0.4]} rate={rate} thick />}
      </group>
      {/* One light does for both lamp and fire, because every light slows down every pixel. */}
      <pointLight ref={lamp} position={[0.6, 1.7, 2.4]} color="#ffc56b" distance={7} decay={1.6} intensity={0} />
      {heat > 0.35 && !calm && <Smoke at={FIRES[id][0]!} rate={rate} />}
      {!calm && <Debris name={id} models={models} tint={tint} clock={burst} />}
      {!calm && <Burst clock={burst} />}
    </group>
  );
}

function Piece({ part, model, spin }: { part: Part; model: Object3D; spin: number }) {
  const wheel = useMemo(() => model.getObjectByName(
    part.model === "windmill" ? "building_windmill_top_fan_yellow" : "building_watermill_wheel_blue"), [model, part.model]);
  const speed = useRef(spin);
  useFrame((_, delta) => {
    speed.current = MathUtils.damp(speed.current, spin, 1.2, delta);
    if (wheel) wheel.rotation.z += Math.min(delta, 0.1) * speed.current * 1.1;
  });
  return <primitive object={model} />;
}

function Ruin({ id, tint }: { id: PlaceId; tint: MeshStandardMaterial }) {
  const first = useProp("ruin", tint);
  const second = useProp("ruin", tint);
  if (id !== "homes") return <primitive object={first} scale={3.2} position={[0, 0, -0.4]} />;
  return (
    <>
      <primitive object={first} scale={2.2} position={[-1.4, 0, -1.1]} />
      <primitive object={second} scale={2.1} position={[1.3, 0, 0.6]} rotation={[0, 1.4, 0]} />
    </>
  );
}

function Scaffold({ tint }: { tint: MeshStandardMaterial }) {
  return <primitive object={useProp("scaffolding", tint)} scale={2.7} position={[0, 0, -0.3]} />;
}

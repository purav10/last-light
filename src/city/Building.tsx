import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, type RefObject } from "react";
import { Color, MathUtils, type Group, type MeshStandardMaterial, type PointLight } from "three";
import type { Place, PlaceId } from "../sim/city.ts";
import { LAST_DAY } from "../sim/day.ts";
import { timingFor, type Act } from "./acts.ts";
import { Banner } from "./Banner.tsx";
import { Fire } from "./Fire.tsx";
import { POSITIONS } from "./layout.ts";
import { useProp, useTone, type Prop } from "./models.ts";
import { Planks } from "./Planks.tsx";
import type { Vector } from "./shapes.tsx";
import { Burst, Smoke } from "./Smoke.tsx";

const WORN_FROM = 50;
const BURNING_FROM = 58;
const BLAZING_AT = 90;
const RISE_ORDER: PlaceId[] = ["market", "windmill", "homes", "watermill", "infirmary"];

const FRESH = new Color("#ffffff");
const WORN = new Color("#b39a8c");
const STOPPED = new Color("#8b8d99");
const LAMPLIGHT = new Color("#ffc56b");
const FIRELIGHT = new Color("#ff8a3a");

interface Part {
  model: Prop;
  at: Vector;
  scale: number;
  turn?: number;
}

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

interface Props {
  place: Place;
  day: number;
  act: Act;
  working: boolean;
  justFailed: boolean;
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

export function Building({ place, day, act, working, justFailed, loosened, time, rate, calm, settled }: Props) {
  const body = useRef<Group>(null);
  const intact = useRef<Group>(null);
  const ruin = useRef<Group>(null);
  const scaffold = useRef<Group>(null);
  const lamp = useRef<PointLight>(null);
  const age = useRef(calm || settled ? 9 : 0);
  const collapse = useRef(0);
  const tint = useTone("building");
  const { id } = place;
  const broken = place.darkDays > 0;
  const heat = broken ? 0 : MathUtils.clamp((place.trueWear - BURNING_FROM) / (BLAZING_AT - BURNING_FROM), 0, 1);

  useFrame((_, frame) => {
    const delta = Math.min(frame, 0.1);
    age.current += delta;
    const wear = MathUtils.clamp((place.trueWear - WORN_FROM) / 40, 0, 1);
    const target = working ? FRESH : STOPPED;
    tint.color.lerp(target.clone().lerp(WORN, working ? wear : 0), 1 - Math.exp(-delta * 5));
    if (lamp.current) {
      const evening = working ? Math.max(0, day / LAST_DAY - 0.55) * 20 : 0;
      lamp.current.intensity = MathUtils.damp(lamp.current.intensity, Math.max(evening, heat * 26), 5, delta);
      lamp.current.color.lerp(heat > 0 ? FIRELIGHT : LAMPLIGHT, 1 - Math.exp(-delta * 5));
    }

    collapse.current = MathUtils.damp(collapse.current, broken ? 1 : 0, broken ? 11 : 5, delta);
    const { work, end } = timingFor(act);
    const t = time.current;
    const repairing = act === "repair" && t > work - 0.3 && t < end;
    const hammering = repairing || ((act === "patch" || act === "sabotage") && t > work && t < end);
    const hit = hammering && !calm ? Math.max(0, 1 - ((t * 1.27) % 1) * 5) : 0;
    const rumble = justFailed && !calm && t < 0.8 ? (0.8 - t) * Math.sin(t * 60) * 0.14 : 0;
    const rise = calm ? 1 : springUp((age.current - 0.1 - RISE_ORDER.indexOf(id) * 0.12) / 0.9);

    body.current?.scale.set(rise * (1 + hit * 0.02), rise * (1 - hit * 0.04), rise * (1 + hit * 0.02));
    if (body.current) body.current.position.x = rumble;
    if (intact.current) {
      intact.current.visible = collapse.current < 0.85;
      intact.current.scale.y = Math.max(0.05, 1 - collapse.current);
    }
    if (ruin.current) {
      ruin.current.visible = collapse.current > 0.5;
      ruin.current.scale.setScalar(MathUtils.clamp((collapse.current - 0.5) * 2, 0.001, 1));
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
          {PARTS[id].map((part, i) => <Piece key={i} part={part} tint={tint} spin={working && !calm ? rate : 0} />)}
        </group>
        <group ref={ruin} visible={false}><Ruin id={id} tint={tint} /></group>
        <group ref={scaffold} visible={false}><Scaffold tint={tint} /></group>
        <Banner hidden={place.trueWear - place.reportedWear} fallen={broken || act === "caught"} />
        <Planks patched={!broken && place.looseOn.length > 0} falling={loosened} time={time} calm={calm} />
      </group>
      {FIRES[id].map((at, i) => (
        <Fire key={i} at={at} strength={i === 0 ? heat : Math.max(0, heat * 1.6 - 0.6)} rate={rate} calm={calm} />
      ))}
      {/* One light does for both lamp and fire, because every light slows down every pixel. */}
      <pointLight ref={lamp} position={[0.6, 1.7, 2.4]} color="#ffc56b" distance={7} decay={1.6} intensity={0} />
      {heat > 0.35 && !calm && <Smoke at={FIRES[id][0]!} color="#6d6a72" rate={rate} />}
      {broken && !calm && <Smoke at={[0, 1.2, -0.4]} color="#55535c" rate={rate} thick />}
      {justFailed && !calm && <Burst time={time} />}
    </group>
  );
}

function Piece({ part, tint, spin }: { part: Part; tint: MeshStandardMaterial; spin: number }) {
  const model = useProp(part.model, tint);
  const wheel = useMemo(() => model.getObjectByName(
    part.model === "windmill" ? "building_windmill_top_fan_yellow" : "building_watermill_wheel_blue"), [model, part.model]);
  const speed = useRef(spin);
  useFrame((_, delta) => {
    speed.current = MathUtils.damp(speed.current, spin, 1.2, delta);
    if (wheel) wheel.rotation.z += Math.min(delta, 0.1) * speed.current * 1.1;
  });
  return <primitive object={model} position={part.at} scale={part.scale} rotation={[0, part.turn ?? 0, 0]} />;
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

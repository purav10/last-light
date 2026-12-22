import { useFrame } from "@react-three/fiber";
import { useRef, type RefObject } from "react";
import { MathUtils, type Group } from "three";
import type { Place, PlaceId, Temperament } from "../sim/city.ts";
import { timingFor, walkSeconds, type Act } from "./acts.ts";
import { Character, type Performance } from "./Character.tsx";
import { POSITIONS, REST, WORK } from "./layout.ts";
import type { Hero } from "./models.ts";
import { easeInOut } from "./route.ts";
import { Box, Tube } from "./shapes.tsx";

export const HEROES: Record<Temperament, Hero> = { keeper: "barbarian", operator: "mage", survivor: "rogue" };

const FACING_CAMERA = Math.PI / 4;
const FACING_WORK = Math.atan2(-WORK[0] - 0.4, -WORK[1]);
const HAMMERING: Act[] = ["repair", "patch", "sabotage", "help"];
const NEGLECTED_FROM_WEAR = 55;

interface Props {
  place: Place;
  act: Act;
  /** The neighbour they rob or help today. */
  target: PlaceId | null;
  time: RefObject<number>;
  rate: number;
  calm: boolean;
}

export function Manager({ place, act, target, time, rate, calm }: Props) {
  const root = useRef<Group>(null);
  const performance = useRef<Performance>({ clip: "Unarmed_Idle", speed: 1 });
  const alive = useRef(place.id.length * 1.7);
  const hero = HEROES[place.manager];
  const beam = useRef<Group>(null);
  const [x, z] = POSITIONS[place.id];
  const [awayX, awayZ] = target ? POSITIONS[target] : [x, z];
  const spot = [awayX - x + (target ? REST[0] : WORK[0]), awayZ - z + (target ? REST[1] - 0.6 : WORK[1])] as const;

  useFrame((_, frame) => {
    if (!root.current) return;
    const delta = Math.min(frame, 0.1);
    alive.current += calm ? 0 : delta;
    const now = alive.current;
    const t = time.current;

    const timing = timingFor(act, place.id);
    const walk = walkSeconds(act);
    const busy = act !== "idle" && act !== "panic" && act !== "scared";
    const going = busy ? MathUtils.clamp((t - timing.start) / walk, 0, 1) : 0;
    const leaving = busy ? MathUtils.clamp((t - timing.end) / walk, 0, 1) : 0;
    const atWork = easeInOut(going) - easeInOut(leaving);

    let px = MathUtils.lerp(REST[0], spot[0], atWork);
    let pz = MathUtils.lerp(REST[1], spot[1], atWork);
    let facing = FACING_CAMERA + Math.sin(now * 0.5) * 0.3;
    let next: Performance = { clip: "Unarmed_Idle", speed: 1 };

    if ((going > 0 && going < 1) || (leaving > 0 && leaving < 1)) {
      facing = Math.atan2(spot[0] - REST[0], spot[1] - REST[1]) + (leaving > 0 ? Math.PI : 0);
      next = { clip: "Running_A", speed: (target ? 1.7 : 1.2) * rate };
    } else if (going === 1 && leaving === 0) {
      facing = FACING_WORK;
      if (act === "repair" || act === "patch" || act === "help") next = { clip: "1H_Melee_Attack_Chop", speed: 1.35 * rate };
      if (act === "steal") next = { clip: "Use_Item", speed: 1.4 * rate };
      if (act === "sabotage") {
        const checking = t < timing.work + 0.7;
        if (checking) facing = FACING_CAMERA + Math.sin((t - timing.work) * 10) * 1.1;
        next = checking ? { clip: "Unarmed_Idle", speed: rate } : { clip: "1H_Melee_Attack_Chop", speed: 1.7 * rate };
      }
      if (act === "hide") {
        const glancing = t > timing.end - 0.8;
        next = { clip: hero === "mage" ? "Spellcasting" : "Use_Item", speed: rate };
        if (glancing) {
          facing = FACING_CAMERA + Math.sin((timing.end - t) * 12) * 1.1;
          next = { clip: "Unarmed_Idle", speed: rate };
        }
      }
      if (act === "caught") {
        facing = FACING_CAMERA;
        next = { clip: "Hit_A", speed: 0.9 * rate };
      }
    } else if (act === "panic") {
      const run = now * 2.6;
      px = Math.cos(run) * 2.1;
      pz = 2.9 + Math.sin(run) * 0.5;
      facing = Math.atan2(-Math.sin(run) * 2.1, Math.cos(run) * 0.5);
      next = { clip: "Running_A", speed: 1.5 };
      if (calm) [px, pz, facing, next] = [REST[0], REST[1], FACING_CAMERA, { clip: "Hit_A", speed: 0 }];
    } else if (act === "idle" && place.trueWear > NEGLECTED_FROM_WEAR) {
      next = { clip: "Sit_Floor_Idle", speed: 1 };
    }

    if (act === "scared") {
      facing = FACING_WORK;
      pz += 0.5;
      next = { clip: "Hit_A", speed: 0.35 * rate };
    }
    if (beam.current) beam.current.visible = act === "steal" && t > timing.work + 0.5 && leaving < 1;

    performance.current = calm ? { ...next, speed: 0.4 } : next;
    root.current.position.set(x + px, 0.03, z + pz);
    const turn = Math.atan2(Math.sin(facing - root.current.rotation.y), Math.cos(facing - root.current.rotation.y));
    root.current.rotation.y += turn * (1 - Math.exp(-delta * 14));
  });

  return (
    <group ref={root} scale={1.2}>
      <Character hero={hero} performance={performance} holding={HAMMERING.includes(act) ? <Hammer /> : undefined} />
      <group ref={beam} visible={false}><Box at={[0, 2.35, 0]} size={[0.26, 0.26, 2.3]} color="#a8683a" /></group>
    </group>
  );
}

function Hammer() {
  return (
    <group scale={1.25}>
      <Tube at={[0, 0.3, 0]} radius={0.05} height={0.95} color="#9a623c" />
      <Box at={[0, 0.78, 0]} size={[0.3, 0.32, 0.58]} color="#7c8597" />
      <Box at={[0, 0.78, 0]} size={[0.34, 0.12, 0.2]} color="#f2b632" />
    </group>
  );
}

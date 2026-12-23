import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Group, Scene } from "three";
import { OBSTACLES, type Point } from "./layout.ts";
import type { PersonName } from "./models.ts";
import { around, distance, giveWay, lookAt, newBody, walkTo, type Body } from "./motion.ts";
import { Person, type Clip, type Performance } from "./Person.tsx";
import { THINGS, type Thing } from "./Things.tsx";

/** Go somewhere, then do something there. */
export interface Step {
  to?: Point;
  /** Points on the road to pass on the way. */
  via?: Point[];
  pace?: number;
  carry?: Thing;
  clip: Clip;
  speed?: number;
  seconds: number;
  look?: Point;
  hold?: Thing;
  /** Drops everything for this, even a delivery. */
  urgent?: boolean;
}

export const PERSON_SIZE = 1.2;
export const WALK = 1.9;
export const HURRY = 4.6;
export const SPRINT = 7.4;

/** Ground covered per second when each clip plays at normal speed. It keeps feet from sliding. */
const STRIDE = { Walk_Loop: 1.05, Walk_Formal_Loop: 1.05, Walk_Carry_Loop: 0.75, Jog_Fwd_Loop: 4.6, Sprint_Loop: 7.5 };
const JOG_FROM = 2.7;
const SPRINT_FROM = 6.2;
const ARRIVED = 0.06;
const PASSED = 0.7;

/** Everyone in the same scene, so that they can step around each other. */
const crowds = new WeakMap<Scene, Set<Body>>();
function crowdIn(scene: Scene): Set<Body> {
  const crowd = crowds.get(scene) ?? new Set();
  crowds.set(scene, crowd);
  return crowd;
}

function gait(speed: number, carry: Thing | undefined, formal: boolean): Performance {
  const clip = speed > SPRINT_FROM ? "Sprint_Loop" : speed > JOG_FROM ? "Jog_Fwd_Loop" : carry && carry !== "beam" ? "Walk_Carry_Loop" : formal ? "Walk_Formal_Loop" : "Walk_Loop";
  return { clip, speed: Math.max(0.35, speed / (STRIDE[clip] * PERSON_SIZE)) };
}

interface Props {
  name: PersonName;
  /** Done once, from the top whenever it changes. */
  steps: Step[];
  /** Repeated for as long as there is nothing else to do. */
  routine: Step[];
  start: Point;
  rate: number;
  calm: boolean;
  tint?: string;
  children?: (body: Body) => ReactNode;
}

/** A person with things to do. They finish one step before starting the next, and never teleport. */
export function Actor({ name, steps, routine, start, rate, calm, tint, children }: Props) {
  const root = useRef<Group>(null);
  const crowd = crowdIn(useThree((state) => state.scene));
  const [body] = useState(() => newBody(start));
  const performance = useRef<Performance>({ clip: "Idle_Loop", speed: 1 });
  const at = useRef({ steps, routine, index: 0, passed: 0, elapsed: 0 });
  const [thing, setThing] = useState<Thing | null>(null);

  useEffect(() => {
    crowd.add(body);
    return () => { crowd.delete(body); };
  }, [body, crowd]);

  useFrame((_, frame) => {
    const now = at.current;
    const errand = now.steps[now.index];
    const delivering = errand?.carry !== undefined && now.steps !== steps && !steps[0]?.urgent && !calm;
    if (!delivering && (now.steps !== steps || now.routine !== routine)) {
      Object.assign(now, { index: now.steps === steps ? Math.min(now.index, steps.length) : 0, passed: 0, elapsed: 0, steps, routine });
    }
    const step = delivering ? errand : steps[now.index] ?? routine[(now.index - steps.length) % routine.length];
    if (!step || !root.current) return;
    const delta = Math.min(frame, 0.1) * rate;
    const goal = step.to ?? [body.x, body.z];

    let holding: Thing | undefined;
    if (calm) {
      if (now.index === 0 || step.to) [body.x, body.z] = goal;
      if (step.look) body.facing = Math.atan2(step.look[0] - body.x, step.look[1] - body.z);
      performance.current = { clip: step.clip === "PickUp_Table" ? "Idle_Loop" : step.clip, speed: 0.4 };
      holding = step.hold;
    } else if (distance(body, goal) > ARRIVED && now.elapsed === 0) {
      const via = step.via ?? [];
      if (now.passed === 0 && via.length > 0) now.passed = nearest(body, via);
      while (now.passed < via.length && distance(body, via[now.passed]!) < PASSED) now.passed += 1;
      const next = via[now.passed];
      const target = giveWay(body, around(body, next ?? goal, OBSTACLES), crowd);
      walkTo(body, target, step.pace ?? WALK, delta, target === goal);
      performance.current = gait(body.speed, step.carry, name === "mayor");
      performance.current.speed *= rate;
      holding = step.carry;
    } else {
      now.elapsed += delta;
      lookAt(body, step.look ?? [body.x + Math.sin(body.facing), body.z + Math.cos(body.facing)], delta);
      performance.current = { clip: step.clip, speed: (step.speed ?? 1) * rate };
      holding = step.hold;
      if (now.elapsed >= step.seconds) {
        now.elapsed = 0;
        now.passed = 0;
        now.index += 1;
        if (!delivering && now.index >= steps.length + routine.length * 2) now.index -= routine.length;
      }
    }
    if ((holding ?? null) !== thing) setThing(holding ?? null);
    root.current.position.set(body.x, 0.025, body.z);
    root.current.rotation.set(0, body.facing, body.lean, "YXZ");
  }, -0.5);

  const inHand = thing === "hammer" || thing === "brush";
  return (
    <group ref={root} position={[start[0], 0.025, start[1]]} scale={PERSON_SIZE}>
      <Person name={name} performance={performance} tint={tint} tool={inHand && THINGS[thing]}
        cargo={thing && !inHand && thing !== "beam" && THINGS[thing]} shouldered={thing === "beam" && THINGS.beam} />
      {children?.(body)}
    </group>
  );
}

function nearest(body: Body, points: Point[]): number {
  return points.reduce((best, point, i) => (distance(body, point) < distance(body, points[best]!) ? i : best), 0);
}

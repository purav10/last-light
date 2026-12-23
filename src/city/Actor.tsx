import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Group, Scene } from "three";
import type { Point } from "./layout.ts";
import { useLegs, type PersonName } from "./models.ts";
import { newMind, think } from "./mind.ts";
import type { Body } from "./motion.ts";
import { Person, type Performance } from "./Person.tsx";
import type { Step } from "./steps.ts";
import { THINGS, type Thing } from "./Things.tsx";

const PERSON_SIZE = 1.2;

/** Ground covered per second when each clip plays at normal speed. It keeps feet from sliding. */
const STRIDE = { Walk_Loop: 1.05, Walk_Formal_Loop: 1.05, Walk_Carry_Loop: 0.75, Jog_Fwd_Loop: 4.6, Sprint_Loop: 7.5 };
const JOG_FROM = 2.7;
const SPRINT_FROM = 6.2;

/** Everyone in the same scene, so that they can step around each other. */
const crowds = new WeakMap<Scene, Set<Body>>();
function crowdIn(scene: Scene): Set<Body> {
  const crowd = crowds.get(scene) ?? new Set();
  crowds.set(scene, crowd);
  return crowd;
}

/** Short legs take quicker steps, but only partly, or they would be a blur. */
function gait(speed: number, carry: Thing | undefined, formal: boolean, legs: number): Performance {
  const clip = speed > SPRINT_FROM ? "Sprint_Loop" : speed > JOG_FROM ? "Jog_Fwd_Loop" : carry && carry !== "beam" ? "Walk_Carry_Loop" : formal ? "Walk_Formal_Loop" : "Walk_Loop";
  return { clip, speed: Math.max(0.35, speed / (STRIDE[clip] * PERSON_SIZE * Math.sqrt(legs))) };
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
  const legs = useLegs(name);
  const [mind] = useState(() => newMind(start));
  const { body } = mind;
  const performance = useRef<Performance>({ clip: "Idle_Loop", speed: 1 });
  const [thing, setThing] = useState<Thing | null>(null);

  useEffect(() => {
    crowd.add(body);
    return () => { crowd.delete(body); };
  }, [body, crowd]);

  useFrame((_, frame) => {
    if (!root.current) return;
    const { step, walking } = think(mind, { steps, routine, crowd, delta: Math.min(frame, 0.1) * rate, calm });
    if (!step) return;
    if (calm) performance.current = { clip: step.clip === "PickUp_Table" ? "Idle_Loop" : step.clip, speed: 0.4 };
    else if (walking) {
      performance.current = gait(body.speed, step.carry, name === "mayor", legs);
      performance.current.speed *= rate;
    } else performance.current = { clip: step.clip, speed: (step.speed ?? 1) * rate };
    const holding = walking ? step.carry : step.hold;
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

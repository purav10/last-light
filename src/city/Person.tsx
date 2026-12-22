import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type ReactNode, type RefObject } from "react";
import { AnimationMixer, Quaternion, Vector3, type AnimationAction, type Group } from "three";
import { usePerson, type PersonName } from "./models.ts";

export type Clip =
  | "Idle_Loop" | "Idle_Talking_Loop" | "Idle_FoldArms_Loop" | "Idle_No_Loop" | "Idle_Rail_Call" | "Yes" | "Hit_Chest"
  | "Walk_Loop" | "Walk_Formal_Loop" | "Walk_Carry_Loop" | "Jog_Fwd_Loop" | "Sprint_Loop"
  | "PickUp_Table" | "Interact" | "TreeChopping_Loop" | "Fixing_Kneeling" | "Farm_Harvest" | "Farm_PlantSeed" | "Farm_Watering";

export interface Performance {
  clip: Clip;
  speed: number;
}

interface Props {
  name: PersonName;
  performance: RefObject<Performance>;
  tint?: string;
  /** Held in the right hand. */
  tool?: ReactNode;
  /** Carried between both hands. */
  cargo?: ReactNode;
  /** Rests on the right shoulder. */
  shouldered?: ReactNode;
}

const FADE_SECONDS = 0.22;
const SHOULDER = new Vector3(-0.2, 0.2, 0);
const hand = new Vector3();
const turn = new Quaternion();

/** One body. Plays whatever clip `performance` asks for, blending from the previous one. */
export function Person({ name, performance, tint, tool, cargo, shouldered }: Props) {
  const { body, animations } = usePerson(name, tint);
  const root = useRef<Group>(null);
  const [inHand, inArms, onShoulder] = [useRef<Group>(null), useRef<Group>(null), useRef<Group>(null)];
  const mixer = useMemo(() => new AnimationMixer(body), [body]);
  const actions = useMemo(() => new Map(animations.map((clip) => [clip.name, mixer.clipAction(clip)])), [animations, mixer]);
  const bones = useMemo(() => {
    const [left, right, chest] = ["hand_l", "hand_r", "spine_03"].map((bone) => body.getObjectByName(bone));
    if (!left || !right || !chest) throw new Error(`${name}.glb is missing a bone`);
    return { left, right, chest };
  }, [body, name]);
  const current = useRef<AnimationAction>(undefined);

  useEffect(() => () => {
    mixer.stopAllAction();
    current.current = undefined;
  }, [mixer]);

  useFrame((_, delta) => {
    const next = actions.get(performance.current.clip);
    if (next && next !== current.current) {
      next.reset().setEffectiveWeight(1).fadeIn(current.current ? FADE_SECONDS : 0).play();
      current.current?.fadeOut(FADE_SECONDS);
      current.current = next;
    }
    mixer.update(Math.min(delta, 0.1) * performance.current.speed);
    if (!root.current || !(inHand.current || inArms.current || onShoulder.current)) return;
    root.current.updateWorldMatrix(true, true);
    const { left, right, chest } = bones;
    if (inHand.current) {
      root.current.worldToLocal(right.getWorldPosition(inHand.current.position));
      right.getWorldQuaternion(inHand.current.quaternion);
      inHand.current.quaternion.premultiply(root.current.getWorldQuaternion(turn).invert());
    }
    if (inArms.current) {
      left.getWorldPosition(inArms.current.position).add(right.getWorldPosition(hand)).multiplyScalar(0.5);
      root.current.worldToLocal(inArms.current.position);
    }
    if (onShoulder.current) root.current.worldToLocal(chest.localToWorld(onShoulder.current.position.copy(SHOULDER)));
  });

  return (
    <group ref={root}>
      <primitive object={body} />
      {tool && <group ref={inHand}>{tool}</group>}
      {cargo && <group ref={inArms}>{cargo}</group>}
      {shouldered && <group ref={onShoulder}>{shouldered}</group>}
    </group>
  );
}

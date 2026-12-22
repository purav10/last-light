import { createPortal, useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type ReactNode, type RefObject } from "react";
import { AnimationMixer, type AnimationAction } from "three";
import { useHero, type Hero } from "./models.ts";

export type Clip =
  | "Idle" | "Unarmed_Idle" | "Walking_A" | "Running_A" | "1H_Melee_Attack_Chop" | "Use_Item" | "Interact"
  | "Spellcasting" | "Cheer" | "Hit_A" | "Sit_Floor_Idle";

export interface Performance {
  clip: Clip;
  speed: number;
}

const FADE_SECONDS = 0.18;

/** Plays whatever clip `performance` asks for, blending from the previous one. */
export function Character({ hero, performance, holding }: {
  hero: Hero; performance: RefObject<Performance>; holding?: ReactNode;
}) {
  const { body, animations } = useHero(hero);
  const mixer = useMemo(() => new AnimationMixer(body), [body]);
  const actions = useMemo(
    () => new Map(animations.map((clip) => [clip.name, mixer.clipAction(clip)])),
    [animations, mixer],
  );
  const current = useRef<AnimationAction>(undefined);
  const hand = useMemo(() => body.getObjectByName("handslotr"), [body]);

  useEffect(() => () => {
    mixer.stopAllAction();
    current.current = undefined;
  }, [mixer]);

  useFrame((_, delta) => {
    const next = actions.get(performance.current.clip);
    if (next && next !== current.current) {
      next.reset().fadeIn(current.current ? FADE_SECONDS : 0).play();
      current.current?.fadeOut(FADE_SECONDS);
      current.current = next;
    }
    mixer.update(Math.min(delta, 0.1) * performance.current.speed);
  });

  return (
    <>
      <primitive object={body} />
      {hand && holding && createPortal(holding, hand)}
    </>
  );
}

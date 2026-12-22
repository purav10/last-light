import { useFrame } from "@react-three/fiber";
import { useRef, type RefObject } from "react";
import { MathUtils, type Group } from "three";
import type { Place, Temperament } from "../sim/city.ts";
import { timingFor, WALK_SECONDS, type Act } from "./acts.ts";
import { POSITIONS, STAGES } from "./layout.ts";
import { easeInOut } from "./route.ts";
import { Box, paint, Tube } from "./shapes.tsx";

const COATS: Record<Temperament, string> = { keeper: "#e98a3a", operator: "#3f7fc4", survivor: "#7f9f4c" };
const FACING_CAMERA = Math.PI / 4;

interface Props {
  place: Place;
  act: Act;
  time: RefObject<number>;
  calm: boolean;
}

export function Manager({ place, act, time, calm }: Props) {
  const root = useRef<Group>(null);
  const body = useRef<Group>(null);
  const eyes = useRef<Group>(null);
  const pupils = useRef<Group>(null);
  const leftArm = useRef<Group>(null);
  const rightArm = useRef<Group>(null);
  const feet = useRef<Group>(null);
  const hammer = useRef<Group>(null);
  const brush = useRef<Group>(null);
  const alive = useRef(place.id.length * 1.7);

  const { rest, work, floor } = STAGES[place.id];
  const [x, z] = POSITIONS[place.id];

  useFrame((_, frame) => {
    const delta = Math.min(frame, 0.1);
    alive.current += calm ? 0 : delta;
    const now = alive.current;
    const parts = [root, body, eyes, pupils, leftArm, rightArm, feet, hammer, brush].map((ref) => ref.current);
    if (parts.some((part) => !part)) return;

    const timing = timingFor(act, place.id);
    const t = time.current;
    const busy = act === "repair" || act === "hide" || act === "caught";
    const going = busy ? MathUtils.clamp((t - timing.start) / WALK_SECONDS, 0, 1) : 0;
    const leaving = busy ? MathUtils.clamp((t - timing.end) / WALK_SECONDS, 0, 1) : 0;
    const atWork = easeInOut(going) - easeInOut(leaving);
    const walking = (going > 0 && going < 1) || (leaving > 0 && leaving < 1);
    const working = going === 1 && leaving === 0;

    let px = MathUtils.lerp(rest[0], work[0], atWork);
    let pz = MathUtils.lerp(rest[1], work[1], atWork);
    let facing = FACING_CAMERA + Math.sin(now * 0.6) * 0.35;
    let hop = 0;
    let squash = Math.sin(now * 2.6) * 0.025;
    let lean = 0;
    let armLeft = 0.25 + Math.sin(now * 2.6) * 0.05;
    let armRight = 0.25 + Math.sin(now * 2.6) * 0.05;
    let eyeHeight = now % 3.7 < 0.13 ? 0.1 : 1;
    let look = Math.sin(now * 0.9) * 0.035;

    if (walking) {
      hop = Math.abs(Math.sin(t * 13)) * 0.24;
      squash = Math.sin(t * 26) * 0.07;
      facing = Math.atan2(work[0] - rest[0], work[1] - rest[1]) + (leaving > 0 ? Math.PI : 0);
      armLeft = Math.sin(t * 13) * 0.9;
      armRight = -armLeft;
    } else if (working && act === "repair") {
      const swing = (t * 2.7) % 1;
      facing = Math.PI * 0.86;
      armRight = swing < 0.65 ? -2.5 * easeInOut(swing / 0.65) : MathUtils.lerp(-2.5, -0.5, (swing - 0.65) / 0.35);
      squash = swing > 0.9 ? -0.13 : swing < 0.65 ? swing * 0.09 : 0;
      lean = swing > 0.65 ? 0.24 : -0.08;
      eyeHeight = swing > 0.85 ? 0.2 : 1;
    } else if (working && act === "hide") {
      const glance = t > timing.end - 0.75;
      facing = glance ? FACING_CAMERA + Math.sin((timing.end - t) * 17) * 0.75 : Math.PI * 0.86;
      armRight = glance ? 0.3 : -1.75 + Math.sin(t * 12) * 0.65;
      px += glance ? 0 : Math.sin(t * 3) * 0.4;
      squash = glance ? -0.1 : Math.sin(t * 12) * 0.05;
      look = glance ? Math.sin((timing.end - t) * 17) * 0.06 : 0;
    } else if (act === "caught" && going === 1) {
      const shock = MathUtils.clamp((t - timing.work) / 0.5, 0, 1);
      hop = Math.sin(shock * Math.PI) * 1.1;
      squash = shock < 1 ? 0.18 : -0.12;
      armLeft = armRight = shock < 1 ? -2.7 : -2.3 + Math.sin(now * 16) * 0.1;
      facing = FACING_CAMERA;
      eyeHeight = 1.35;
    } else if (act === "panic") {
      const run = now * 3.4;
      px = rest[0] - 1.1 + Math.cos(run) * 1.05;
      pz = rest[1] + Math.sin(run) * 0.5;
      facing = Math.atan2(-Math.sin(run) * 1.05, Math.cos(run) * 0.5);
      hop = Math.abs(Math.sin(now * 12)) * 0.26;
      squash = Math.sin(now * 24) * 0.07;
      armLeft = -2.6 + Math.sin(now * 19) * 0.35;
      armRight = -2.6 - Math.sin(now * 19) * 0.35;
      eyeHeight = 1.3;
    }

    if (calm) hop = squash = lean = 0;
    const ease = 1 - Math.exp(-delta * 16);
    root.current!.position.set(x + px, floor + hop, z + pz);
    const turn = Math.atan2(Math.sin(facing - root.current!.rotation.y), Math.cos(facing - root.current!.rotation.y));
    root.current!.rotation.y += turn * ease;
    body.current!.scale.set(1 - squash * 0.6, 1 + squash, 1 - squash * 0.6);
    body.current!.rotation.x = MathUtils.lerp(body.current!.rotation.x, lean, ease);
    leftArm.current!.rotation.x = MathUtils.lerp(leftArm.current!.rotation.x, armLeft, ease);
    rightArm.current!.rotation.x = MathUtils.lerp(rightArm.current!.rotation.x, armRight, 1 - Math.exp(-delta * 34));
    eyes.current!.scale.y = MathUtils.lerp(eyes.current!.scale.y, eyeHeight, 1 - Math.exp(-delta * 40));
    pupils.current!.position.x = look;
    const stride = walking ? Math.sin(t * 13) * 0.2 : act === "panic" ? Math.sin(now * 12) * 0.2 : 0;
    feet.current!.children[0]!.position.z = stride;
    feet.current!.children[1]!.position.z = -stride;
    hammer.current!.visible = act === "repair" && going > 0 && leaving < 1;
    brush.current!.visible = (act === "hide" || act === "caught") && going > 0 && leaving < 1;
  });

  const coat = COATS[place.manager];
  return (
    <group ref={root} scale={1.28}>
      <group ref={feet}>
        {[-0.15, 0.15].map((side) => (
          <mesh key={side} position={[side, 0.08, 0]} scale={[0.13, 0.09, 0.19]} material={paint("#33293a")} castShadow>
            <sphereGeometry args={[1, 14, 10]} />
          </mesh>
        ))}
      </group>
      <group ref={body}>
        <mesh position={[0, 0.58, 0]} material={paint(coat)} castShadow>
          <capsuleGeometry args={[0.34, 0.34, 8, 20]} />
        </mesh>
        <mesh position={[0, 0.8, 0.06]} scale={[0.3, 0.25, 0.3]} material={paint("#f3cfa6")}>
          <sphereGeometry args={[1, 20, 14]} />
        </mesh>
        <group ref={eyes} position={[0, 0.85, 0.33]}>
          {[-0.11, 0.11].map((side) => (
            <mesh key={side} position={[side, 0, 0]} scale={[0.088, 0.11, 0.05]}>
              <sphereGeometry args={[1, 14, 10]} />
              <meshBasicMaterial color="#fffdf5" />
            </mesh>
          ))}
          <group ref={pupils} position={[0, 0, 0.045]}>
            {[-0.1, 0.1].map((side) => (
              <mesh key={side} position={[side, -0.005, 0]} scale={[0.04, 0.052, 0.02]}>
                <sphereGeometry args={[1, 10, 8]} />
                <meshBasicMaterial color="#241c2c" />
              </mesh>
            ))}
          </group>
        </group>
        <Outfit manager={place.manager} />
        <group ref={leftArm} position={[-0.35, 0.68, 0]}><Arm coat={coat} /></group>
        <group ref={rightArm} position={[0.35, 0.68, 0]}>
          <Arm coat={coat} />
          <group ref={hammer} position={[0, -0.4, 0.05]} rotation={[Math.PI / 2, 0, 0]} visible={false}>
            <Tube at={[0, 0.26, 0]} radius={0.035} height={0.56} color="#a9774a" />
            <Box at={[0, 0.54, 0]} size={[0.16, 0.18, 0.38]} color="#646b7c" />
          </group>
          <group ref={brush} position={[0, -0.4, 0.05]} rotation={[Math.PI / 2, 0, 0]} visible={false}>
            <Tube at={[0, 0.24, 0]} radius={0.03} height={0.5} color="#a9774a" />
            <Tube at={[0, 0.52, 0]} radius={0.1} height={0.46} color="#7ed39a" rotation={[0, 0, Math.PI / 2]} />
          </group>
        </group>
      </group>
    </group>
  );
}

function Arm({ coat }: { coat: string }) {
  return (
    <>
      <mesh position={[0, -0.17, 0]} material={paint(coat)} castShadow>
        <capsuleGeometry args={[0.085, 0.24, 6, 12]} />
      </mesh>
      <mesh position={[0, -0.37, 0]} material={paint("#f3cfa6")}>
        <sphereGeometry args={[0.095, 12, 10]} />
      </mesh>
    </>
  );
}

function Outfit({ manager }: { manager: Temperament }) {
  if (manager === "keeper") {
    return (
      <>
        <mesh position={[0, 1.0, 0]} material={paint("#ffd23f")} castShadow>
          <sphereGeometry args={[0.34, 22, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
        </mesh>
        <Tube at={[0, 1.0, 0.05]} radius={0.41} height={0.05} color="#ffd23f" />
        <Box at={[0, 1.17, 0]} size={[0.1, 0.36, 0.56]} color="#f2b71f" />
      </>
    );
  }
  if (manager === "operator") {
    return (
      <>
        <Tube at={[0, 1.03, 0]} radius={0.43} height={0.05} color="#2c2538" />
        <Tube at={[0, 1.27, 0]} radius={0.28} top={0.3} height={0.46} color="#2c2538" />
        <Tube at={[0, 1.11, 0]} radius={0.295} height={0.09} color="#d9483b" />
        <Box at={[0, 0.5, 0.33]} size={[0.11, 0.3, 0.04]} color="#d9483b" />
      </>
    );
  }
  return (
    <>
      <mesh position={[0, 0.97, -0.02]} scale={[0.36, 0.34, 0.36]} material={paint("#56703a")} castShadow>
        <sphereGeometry args={[1, 20, 14, 0, Math.PI * 2, 0, Math.PI / 1.9]} />
      </mesh>
      <mesh position={[0, 1.33, -0.02]} material={paint("#f3e7cf")} castShadow>
        <sphereGeometry args={[0.1, 12, 10]} />
      </mesh>
      <mesh position={[0, 0.58, 0]} rotation={[Math.PI / 2, 0, 0]} material={paint("#d9a441")} castShadow>
        <torusGeometry args={[0.32, 0.08, 10, 24]} />
      </mesh>
    </>
  );
}

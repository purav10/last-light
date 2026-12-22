import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { MathUtils, Vector3, type CurvePath, type Group } from "three";
import { Character, type Performance } from "./Character.tsx";
import { OUTER_RING, RING } from "./layout.ts";
import { useProp } from "./models.ts";
import { loopRoute } from "./route.ts";

const spot = new Vector3();
const direction = new Vector3();
const WALK_SPEED = 1.5;

function Walker({ route, start, moving, cart = false }: {
  route: CurvePath<Vector3>; start: number; moving: number; cart?: boolean;
}) {
  const root = useRef<Group>(null);
  const performance = useRef<Performance>({ clip: "Walking_A", speed: 1 });
  const share = useRef(start);
  const speed = useRef(moving);
  const length = useMemo(() => route.getLength(), [route]);

  useFrame((_, frame) => {
    const delta = Math.min(frame, 0.1);
    speed.current = MathUtils.damp(speed.current, moving, 4, delta);
    share.current = (share.current + (delta * speed.current * WALK_SPEED) / length) % 1;
    performance.current = speed.current > 0.08
      ? { clip: "Walking_A", speed: speed.current * 1.15 }
      : { clip: "Unarmed_Idle", speed: 0.8 };
    if (!root.current) return;
    route.getPointAt(share.current, spot);
    route.getTangentAt(share.current, direction);
    root.current.position.set(spot.x, 0.06, spot.z);
    root.current.rotation.y = Math.atan2(direction.x, direction.z);
  });

  return (
    <group ref={root} scale={0.72}>
      <Character hero="knight" performance={performance} />
      {cart && <Cart />}
    </group>
  );
}

function Cart() {
  return <primitive object={useProp("wheelbarrow")} scale={4.6} position={[0, 0, 1.35]} />;
}

/** Traders push carts only while the market is open. Everyone else strolls the outer road. */
export function Villagers({ trading, rate }: { trading: boolean; rate: number }) {
  const inner = useMemo(() => loopRoute(RING, 1.2), []);
  const outer = useMemo(() => loopRoute(OUTER_RING, 1.8), []);
  return (
    <>
      <Walker route={inner} start={0.1} moving={trading ? rate : 0} cart />
      <Walker route={inner} start={0.6} moving={trading ? rate : 0} cart />
      <Walker route={outer} start={0.3} moving={rate} />
      <Walker route={outer} start={0.55} moving={rate} />
      <Walker route={outer} start={0.86} moving={rate} />
    </>
  );
}

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { Vector3, type Group } from "three";
import type { PlaceId } from "../sim/city.ts";
import { Character, type Performance } from "./Character.tsx";
import { PLAZA, POSITIONS, VISIT_SPOTS } from "./layout.ts";

const RUN_SPEED = 7;
const FACING_CAMERA = Math.PI / 4;
const plaza = new Vector3(PLAZA[0] + 1.2, 0.03, PLAZA[1] + 0.6);

/** The player. Runs to whichever place was chosen, by way of the plaza so nobody walks through a wall. */
export function Mayor({ place, visiting, calm }: { place: PlaceId | null; visiting: boolean; calm: boolean }) {
  const root = useRef<Group>(null);
  const performance = useRef<Performance>({ clip: "Unarmed_Idle", speed: 1 });
  const { stops, look } = useMemo(() => {
    if (!place) return { stops: [plaza], look: FACING_CAMERA };
    const [x, z] = POSITIONS[place];
    const [dx, dz] = VISIT_SPOTS[place];
    return { stops: [plaza, new Vector3(x + dx, 0.03, z + dz)], look: Math.atan2(1.4 - dx, 2.7 - dz) };
  }, [place]);
  const next = useRef(0);
  const heading = useRef(stops);

  useFrame((_, frame) => {
    if (!root.current) return;
    const delta = Math.min(frame, 0.1);
    const { position, rotation } = root.current;
    if (heading.current !== stops) {
      heading.current = stops;
      next.current = position.distanceTo(stops.at(-1)!) < 4 ? stops.length - 1 : 0;
    }
    const goal = stops[next.current]!;
    let facing = look;
    if (calm) {
      position.copy(stops.at(-1)!);
      performance.current = { clip: "Unarmed_Idle", speed: 0.4 };
    } else if (position.distanceTo(goal) > 0.05) {
      facing = Math.atan2(goal.x - position.x, goal.z - position.z);
      position.lerp(goal, Math.min(1, (delta * RUN_SPEED) / position.distanceTo(goal)));
      performance.current = { clip: "Running_A", speed: 1.3 };
    } else if (next.current < stops.length - 1) {
      next.current++;
    } else {
      performance.current = visiting ? { clip: "Interact", speed: 1 } : { clip: place ? "Unarmed_Idle" : "Idle", speed: 1 };
    }
    const turn = Math.atan2(Math.sin(facing - rotation.y), Math.cos(facing - rotation.y));
    rotation.y += turn * (1 - Math.exp(-delta * 14));
  });

  return (
    <group ref={root} position={plaza} rotation={[0, FACING_CAMERA, 0]} scale={1.35}>
      <Character hero="knight" performance={performance} />
    </group>
  );
}

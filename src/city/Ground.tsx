import { MeshStandardMaterial } from "three";
import { useMemo } from "react";
import { PLACES } from "../sim/city.ts";
import { BOARD, OUTER_RING, POSITIONS, RING, type Point } from "./layout.ts";
import { Box, paint, Tube } from "./shapes.tsx";

const ROAD = "#5d587d";
const LINE = "#b5adc9";

const TREES: Point[] = [
  [-2.1, -9.3], [2.2, -9.1], [2.1, 9.2], [-2.3, 9.3], [9.3, 2.3], [9.2, -2.4], [-9.3, 2.4], [-9.2, -2.2],
  [6.4, 2.2], [6.1, -2.3], [-6.4, -2.3], [-6.2, 2.3], [2.2, 6.4], [-2.2, -6.3], [-2.2, 6.2],
];
const LAMPS: Point[] = [[-1.2, -5.3], [1.2, 5.4], [5.4, -1.2], [-5.4, 1.2], [-1.2, 8.9], [8.8, 1.2], [1.2, -8.8], [-8.8, -1.2]];

export function Ground({ powered }: { powered: boolean }) {
  const bulb = useMemo(() => new MeshStandardMaterial({ color: "#4a4260", emissive: "#ffd071" }), []);
  bulb.emissiveIntensity = powered ? 1.8 : 0;
  const reach = OUTER_RING - RING;
  const middle = (OUTER_RING + RING) / 2;

  return (
    <>
      <Box at={[0, -0.6, 0]} size={[BOARD, 1.2, BOARD]} color="#a39bbb" />
      <RingRoad half={RING} width={1.7} />
      <RingRoad half={OUTER_RING} width={1.5} />
      {[-1, 1].map((side) => (
        <group key={side}>
          <Box at={[0, 0.02, side * middle]} size={[1.6, 0.05, reach]} color={ROAD} />
          <Box at={[side * middle, 0.02, 0]} size={[reach, 0.05, 1.6]} color={ROAD} />
          <Box at={[0, 0.021, side * 7.2]} size={[9, 0.05, 1.3]} color={ROAD} />
          {[5.6, 6.6, 7.6, 8.6].map((at) => (
            <group key={at}>
              <Box at={[0, 0.05, side * at]} size={[0.08, 0.02, 0.45]} color={LINE} castShadow={false} />
              <Box at={[side * at, 0.05, 0]} size={[0.45, 0.02, 0.08]} color={LINE} castShadow={false} />
            </group>
          ))}
          {[-0.5, -0.25, 0, 0.25, 0.5].map((at) => (
            <group key={at}>
              <Box at={[at, 0.05, side * 4.85]} size={[0.13, 0.02, 0.5]} color="#e8e0ec" castShadow={false} />
              <Box at={[side * 4.85, 0.05, at]} size={[0.5, 0.02, 0.13]} color="#e8e0ec" castShadow={false} />
            </group>
          ))}
        </group>
      ))}
      {PLACES.filter(({ id }) => id !== "trams").map(({ id }) => {
        const [x, z] = POSITIONS[id];
        return <Box key={id} at={[x, 0.02, z]} size={[6.6, 0.1, 6.6]} color={id === "homes" ? "#8fb585" : "#c3b9cb"} />;
      })}
      {TREES.map(([x, z], i) => <Tree key={i} at={[x, z]} round={i % 3 !== 0} size={0.85 + (i % 4) * 0.13} />)}
      {LAMPS.map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <Tube at={[0, 0.85, 0]} radius={0.05} height={1.7} color="#4a4260" />
          <mesh position={[0, 1.78, 0]} material={bulb}>
            <sphereGeometry args={[0.17, 14, 10]} />
          </mesh>
        </group>
      ))}
    </>
  );
}

function RingRoad({ half, width }: { half: number; width: number }) {
  const long = half * 2 + width;
  return [-1, 1].map((side) => (
    <group key={side}>
      <Box at={[0, 0.02, side * half]} size={[long, 0.05, width]} color={ROAD} />
      <Box at={[side * half, 0.022, 0]} size={[width, 0.05, long]} color={ROAD} />
    </group>
  ));
}

function Tree({ at: [x, z], round, size }: { at: Point; round: boolean; size: number }) {
  return (
    <group position={[x, 0, z]} scale={size}>
      <Tube at={[0, 0.3, 0]} radius={0.09} height={0.6} color="#8a5a4c" />
      <mesh position={[0, round ? 1.15 : 1.25, 0]} material={paint(round ? "#7fae7c" : "#5f9a86")} castShadow>
        {round ? <icosahedronGeometry args={[0.68, 1]} /> : <coneGeometry args={[0.6, 1.7, 8]} />}
      </mesh>
    </group>
  );
}

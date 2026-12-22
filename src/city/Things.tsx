import type { ReactNode } from "react";
import { Box, Tube } from "./shapes.tsx";

export type Thing = "hammer" | "brush" | "sack" | "bucket" | "crate" | "beam";

const WOOD = "#a8713f";
const IRON = "#7c8597";

/** What people hold. Everything is drawn around the hand, so (0, 0, 0) is the grip. */
export const THINGS: Record<Thing, ReactNode> = {
  hammer: (
    <group rotation={[Math.PI / 2, 0, 0]} position={[0, 0.08, 0]}>
      <Tube at={[0, 0.2, 0]} radius={0.022} height={0.62} color={WOOD} />
      <Box at={[0, 0.49, 0]} size={[0.12, 0.13, 0.3]} color={IRON} />
    </group>
  ),
  brush: (
    <group rotation={[Math.PI / 2, 0, 0]} position={[0, 0.08, 0]}>
      <Tube at={[0, 0.12, 0]} radius={0.02} height={0.4} color={WOOD} />
      <Box at={[0, 0.38, 0]} size={[0.2, 0.18, 0.08]} color="#57b25a" />
    </group>
  ),
  sack: (
    <group position={[0, 0.2, 0.12]} rotation={[0, 0, 0.12]}>
      <mesh castShadow scale={[0.25, 0.29, 0.2]}>
        <sphereGeometry args={[1, 10, 8]} />
        <meshStandardMaterial color="#dcc796" roughness={1} flatShading />
      </mesh>
      <Tube at={[0, 0.27, 0]} radius={0.05} height={0.08} color="#8d6b3d" />
      <Tube at={[0, 0.34, 0]} radius={0.05} top={0.11} height={0.09} color="#dcc796" />
    </group>
  ),
  bucket: (
    <group position={[0, 0.14, 0.12]}>
      <Tube at={[0, 0, 0]} radius={0.16} top={0.21} height={0.34} color={WOOD} />
      <Tube at={[0, 0.06, 0]} radius={0.205} height={0.035} color={IRON} />
      <Tube at={[0, 0.165, 0]} radius={0.185} height={0.02} color="#8ccbe0" />
    </group>
  ),
  crate: (
    <group position={[0, 0.18, 0.14]}>
      <Box at={[0, 0, 0]} size={[0.5, 0.3, 0.36]} color="#c08a50" />
      {[-0.13, 0, 0.13].map((x, i) => <Tube key={x} at={[x, 0.17, i % 2 ? 0.06 : -0.05]} radius={0.075} height={0.1} color={["#c9472f", "#d99a2b", "#7d9c3f"][i]!} />)}
    </group>
  ),
  beam: <Box at={[0, 0.12, 0.1]} size={[0.17, 0.17, 2.1]} color="#b5793f" />,
};
